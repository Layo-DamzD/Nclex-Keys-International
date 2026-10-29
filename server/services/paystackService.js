/**
 * Paystack API wrapper — second payment gateway alongside Flutterwave.
 * ----------------------------------------------------------------
 * WHY: Flutterwave (NG-registered merchant) regularly DECLINES US-issued
 * cards. Paystack accepts international Visa/Mastercard (incl. US) when
 * "International Payments" is enabled on the Paystack dashboard, so US
 * students get a working card route.
 *
 * Docs: https://paystack.com/docs/api/
 *
 * Endpoints used:
 *   POST /transaction/initialize          — hosted checkout (standard flow)
 *   GET  /transaction/verify/:reference   — verify after webhook / poll
 *
 * Webhook signature:
 *   Paystack signs the RAW request body with HMAC-SHA512 using the SECRET
 *   KEY and sends it in the `x-paystack-signature` header. There is no
 *   separate webhook hash env var — the secret key itself is the signing key.
 *
 * Amount semantics:
 *   Paystack works in SUBUNITS (kobo for NGN, cents for USD/EUR, pence for
 *   GBP). We pass amount*100 at initialize and divide by 100 on verify so the
 *   rest of the codebase keeps comparing plain main-unit amounts (₦30000 / $60).
 *
 * Env vars required:
 *   PAYSTACK_SECRET_KEY — sk_test_... / sk_live_... (also signs webhooks)
 *   FRONTEND_URL        — base URL of the client (callback_url target)
 *   USD_TO_NGN_RATE     — exchange rate for USD→NGN conversion (default: 1600)
 *   GBP_TO_NGN_RATE     — exchange rate for GBP→NGN conversion (default: 2000)
 *   EUR_TO_NGN_RATE     — exchange rate for EUR→NGN conversion (default: 1700)
 */

const crypto = require('crypto');
const https = require('https');

const PS_BASE = 'https://api.paystack.co';

// Paystack only supports NGN for this merchant. International cards (US/UK/EU
// Visa/Mastercard) CAN pay — Paystack's "International Payments" setting lets
// foreign cards charge NGN transactions (the card issuer handles forex). But
// Paystack REJECTS non-NGN currencies (USD, GBP, EUR) with "Currency not
// supported by merchant".
//
// So we convert all amounts to NGN before initializing. The student sees the
// NGN charge on Paystack's checkout page, and their bank converts it to their
// local currency on their card statement.
//
// Rates are configurable via env vars — adjust if the exchange rate shifts
// significantly. The default rates include a small buffer above market rate
// to protect against forex fluctuations between payment and settlement.
const NGN_RATES = {
  NGN: 1,
  USD: parseInt(process.env.USD_TO_NGN_RATE, 10) || 1600,   // $1 = ₦1,600
  GBP: parseInt(process.env.GBP_TO_NGN_RATE, 10) || 2000,   // £1 = ₦2,000
  EUR: parseInt(process.env.EUR_TO_NGN_RATE, 10) || 1700,   // €1 = ₦1,700
};

function getSecretKey() {
  const k = process.env.PAYSTACK_SECRET_KEY;
  if (!k) {
    throw new Error(
      'PAYSTACK_SECRET_KEY env var not set. Add your Paystack secret key to the ' +
      'server environment (test: sk_test_..., live: sk_live_...).'
    );
  }
  return k;
}

function getFrontendUrl() {
  return process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
}

/**
 * Raw HTTPS request helper (same style as flutterwaveService — no extra deps).
 */
function psRequest(path, { method = 'GET', body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const timeoutHandle = setTimeout(() => {
      req.destroy(new Error('Paystack API timed out after 15 seconds'));
      reject(new Error('Paystack API call timed out after 15 seconds. Check PAYSTACK_SECRET_KEY on Render.'));
    }, 15000);

    const req = https.request(`${PS_BASE}${path}`, {
      method,
      headers: {
        'Authorization': `Bearer ${getSecretKey()}`,
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        clearTimeout(timeoutHandle);
        let json;
        try {
          json = JSON.parse(data);
        } catch (e) {
          reject(new Error(`Failed to parse Paystack response: ${e.message}. Raw (first 500 chars): ${data.slice(0, 500)}`));
          return;
        }
        if (json.status !== true || !json.data) {
          const psMsg = json.message || '(no message)';
          reject(new Error(`Paystack rejected the request. Message: ${psMsg}. Check PAYSTACK_SECRET_KEY is correctly set on Render.`));
          return;
        }
        resolve(json.data);
      });
    });

    req.on('error', (e) => {
      clearTimeout(timeoutHandle);
      reject(new Error(`Network error calling Paystack: ${e.message}`));
    });
    if (payload) req.write(payload);
    req.end();
  });
}

/**
 * Normalize Paystack transaction status to the vocabulary the payment
 * controller already understands (Flutterwave-style):
 *   success    → successful
 *   failed     → failed
 *   reversed   → failed
 *   abandoned / ongoing / pending etc. → returned as-is (treated as "not paid yet")
 */
function normalizeStatus(psStatus) {
  const s = String(psStatus || '').toLowerCase();
  if (s === 'success') return 'successful';
  if (s === 'failed' || s === 'reversed') return 'failed';
  return s || 'unknown';
}

/**
 * Initialize a Paystack standard (hosted-checkout) transaction.
 *
 * @param {Object} args
 * @param {string} args.reference      — NCX-XXXXXX (same code as txRef; we keep ONE reference across gateways)
 * @param {number} args.amount          — MAIN units (e.g. 60 for $60, 30000 for ₦30000) — converted to subunits here
 * @param {string} args.currency        — NGN | USD | GBP | EUR (availability varies per merchant account — if Paystack rejects the init, the controller auto-falls back to Flutterwave)
 * @param {string} args.email           — student's email
 * @param {string} [args.customerName]  — student's name
 * @param {string} args.packageLabel    — "General Class" / "General Class + One"
 * @param {string} args.bucketLabel     — "Nigeria" / "Other Africa" / "Rest of World"
 *
 * @returns {Promise<{paymentLink: string, reference: string}>}
 */
async function initPayment({ reference, amount, currency, email, customerName, packageLabel, bucketLabel }) {
  // Convert to NGN — Paystack only supports NGN for this merchant.
  // International cards (US/UK/EU Visa/Mastercard) can still pay — their
  // card issuer handles the forex conversion on their statement.
  const origCurrency = String(currency).toUpperCase();
  const rate = NGN_RATES[origCurrency] || 1;
  const ngnAmount = Math.round(Number(amount) * rate);
  const subunits = ngnAmount * 100; // kobo

  const data = await psRequest('/transaction/initialize', {
    method: 'POST',
    body: {
      reference,
      amount: subunits,
      currency: 'NGN', // ALWAYS NGN — Paystack handles international cards
      email,
      metadata: {
        custom_fields: [
          { display_name: 'Package', variable_name: 'package', value: packageLabel },
          { display_name: 'Tier', variable_name: 'tier', value: bucketLabel },
          { display_name: 'Student Name', variable_name: 'student_name', value: customerName || email },
          { display_name: 'Original Price', variable_name: 'original_price', value: `${amount} ${origCurrency}` },
          { display_name: 'NGN Equivalent', variable_name: 'ngn_equivalent', value: `₦${ngnAmount.toLocaleString()}` },
          { display_name: 'Exchange Rate', variable_name: 'rate', value: `${rate} NGN per ${origCurrency}` }
        ]
      },
      callback_url: `${getFrontendUrl()}/signup/verify?ref=${encodeURIComponent(reference)}`
    }
  });

  if (!data.authorization_url) {
    throw new Error('Paystack did not return an authorization_url.');
  }
  return { paymentLink: data.authorization_url, reference: data.reference || reference };
}

/**
 * Verify a transaction by reference (Paystack has ONE verify endpoint —
 * no separate txId-vs-reference lookup like Flutterwave).
 *
 * @param {string} reference — our NCX-XXXXXX code
 * @returns {Promise<{status, amount, currency, txId, txRef, customerEmail, psRef, createdAt}|null>}
 *          null = transaction not found (user hasn't completed payment yet)
 */
async function verifyTransaction(reference) {
  try {
    const data = await psRequest(`/transaction/verify/${encodeURIComponent(reference)}`, { method: 'GET' });
    return {
      status: normalizeStatus(data.status),       // "successful" | "failed" | abandoned/ongoing as-is
      amount: Number(data.amount) / 100,          // subunits → main units
      currency: data.currency,
      txId: data.id,
      txRef: data.reference,
      customerEmail: data.customer?.email,
      psRef: data.authorization?.authorization || null,
      createdAt: data.paid_at || data.createdAt
    };
  } catch (e) {
    // "Transaction not found" — Paystack returns 404-ish with a message.
    // Treat as "no payment yet" (same as Flutterwave getTransactionByRef → null).
    if (/not found/i.test(e.message)) return null;
    throw e;
  }
}

/**
 * Verify the Paystack webhook signature.
 * HMAC-SHA512 over the RAW request body with PAYSTACK_SECRET_KEY, compared
 * (timing-safe) to the `x-paystack-signature` header.
 *
 * @param {Buffer|string|null} rawBody — the untouched request body (req.rawBody)
 * @param {string|null|undefined} signatureHeader — `x-paystack-signature` header
 * @returns {boolean}
 */
function verifyWebhookSignature(rawBody, signatureHeader) {
  if (rawBody === null || rawBody === undefined) return false;
  if (!signatureHeader || typeof signatureHeader !== 'string') return false;

  const raw = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const expected = crypto.createHmac('sha512', getSecretKey()).update(raw).digest('hex');

  const a = Buffer.from(String(signatureHeader), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = {
  initPayment,
  verifyTransaction,
  verifyWebhookSignature,
  getSecretKey,
  getFrontendUrl
};
