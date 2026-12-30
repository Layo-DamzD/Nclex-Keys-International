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
// EXCHANGE RATES: fetched LIVE from open.er-api.com (free, no API key, ECB
// rates updated hourly). Cached for 1 hour so we don't hit the API on every
// payment. Falls back to env-var overrides or hardcoded defaults if the API
// is unreachable.
//
// Env overrides (optional — if set, these take priority over the live API):
//   USD_TO_NGN_RATE — fixed rate (e.g. 1600) to use instead of live rate
//   GBP_TO_NGN_RATE
//   EUR_TO_NGN_RATE

// Hardcoded fallback rates (used only if the live API fails AND no env override)
const FALLBACK_RATES = {
  NGN: 1,
  USD: 1600,
  GBP: 2000,
  EUR: 1700,
};

// In-memory cache for live rates { rates, fetchedAt }
let _cachedRates = null;
const RATE_CACHE_MS = 60 * 60 * 1000; // 1 hour

/**
 * Fetch live exchange rates from open.er-api.com (free, no API key).
 * Returns { USD: rate, GBP: rate, EUR: rate, NGN: 1 } — all relative to NGN.
 * Falls back to env vars / hardcoded defaults on failure.
 */
async function getNgRates() {
  // 1. Check env-var overrides first — if set, ALWAYS use them (manual override)
  const envUsd = parseInt(process.env.USD_TO_NGN_RATE, 10);
  const envGbp = parseInt(process.env.GBP_TO_NGN_RATE, 10);
  const envEur = parseInt(process.env.EUR_TO_NGN_RATE, 10);
  if (envUsd && envGbp) {
    return {
      NGN: 1,
      USD: envUsd,
      GBP: envGbp,
      EUR: envEur || Math.round(envUsd * 1.06), // EUR ≈ USD × 1.06 fallback
    };
  }

  // 2. Check cache — refresh every 1 hour
  if (_cachedRates && (Date.now() - _cachedRates.fetchedAt) < RATE_CACHE_MS) {
    return _cachedRates.rates;
  }

  // 3. Fetch live rates from the free API
  try {
    const https = require('https');
    const data = await new Promise((resolve, reject) => {
      const req = https.get('https://open.er-api.com/v6/latest/USD', { timeout: 5000 }, (res) => {
        let body = '';
        res.on('data', (c) => body += c);
        res.on('end', () => {
          try { resolve(JSON.parse(body)); }
          catch (e) { reject(e); }
        });
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    });

    if (data && data.rates && data.rates.NGN) {
      const usdToNgn = data.rates.NGN;
      const gbpToUsd = data.rates.GBP ? (1 / data.rates.GBP) : 1.25; // GBP→USD
      const eurToUsd = data.rates.EUR ? (1 / data.rates.EUR) : 1.06; // EUR→USD

      const rates = {
        NGN: 1,
        USD: Math.round(usdToNgn),
        GBP: Math.round(usdToNgn * gbpToUsd),
        EUR: Math.round(usdToNgn * eurToUsd),
      };

      _cachedRates = { rates, fetchedAt: Date.now() };
      console.log(`[Paystack] Live exchange rates fetched: $1=₦${rates.USD}, £1=₦${rates.GBP}, €1=₦${rates.EUR}`);
      return rates;
    }
  } catch (e) {
    console.error('[Paystack] Live rate fetch failed, using fallback:', e.message);
  }

  // 4. Fall back to hardcoded defaults
  return FALLBACK_RATES;
}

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
async function initPayment({ reference, amount, currency, email, customerName, packageLabel, bucketLabel, redirectPath }) {
  const origCurrency = String(currency).toUpperCase();
  const baseAmount = Number(amount);
  const callbackUrl = `${getFrontendUrl()}${redirectPath || '/signup/verify'}?ref=${encodeURIComponent(reference)}`;

  // ── 1) Native-currency attempt (USD/GBP) — the student sees THEIR OWN
  //       price on Paystack's checkout. A ₦-equivalent page scares
  //       international students away (100% of Paystack checkouts so far
  //       were abandoned). If the merchant account cannot charge the
  //       currency, Paystack rejects the init and we silently fall back to
  //       the NGN conversion below — behavior can only improve.
  if (origCurrency !== 'NGN') {
    try {
      const native = await psRequest('/transaction/initialize', {
        method: 'POST',
        body: {
          reference,
          amount: Math.round(baseAmount * 100),
          currency: origCurrency,
          email,
          metadata: {
            custom_fields: [
              { display_name: 'Package', variable_name: 'package', value: packageLabel },
              { display_name: 'Tier', variable_name: 'tier', value: bucketLabel },
              { display_name: 'Student Name', variable_name: 'student_name', value: customerName || email },
              { display_name: 'Original Price', variable_name: 'original_price', value: `${amount} ${origCurrency}` },
              { display_name: 'Charged In', variable_name: 'charged_in', value: origCurrency }
            ]
          },
          callback_url: callbackUrl
        }
      });
      if (native.authorization_url) {
        console.log(`[Paystack] Native ${origCurrency} checkout OK for ${reference} (${baseAmount} ${origCurrency})`);
        return {
          paymentLink: native.authorization_url,
          reference: native.reference || reference,
          chargeCurrency: origCurrency,
          chargeAmount: baseAmount
        };
      }
    } catch (e) {
      console.warn(`[Paystack] Native ${origCurrency} init rejected (${e.message}) — falling back to NGN conversion`);
    }
  }

  // ── 2) NGN conversion path (original behavior). Exchange rate is fetched
  //       LIVE from open.er-api.com (cached 1 hour) so the NGN amount
  //       auto-adjusts as the rate changes daily.
  const rates = await getNgRates();
  const rate = rates[origCurrency] || 1;
  const ngnAmount = Math.round(baseAmount * rate);
  const subunits = ngnAmount * 100; // kobo

  const data = await psRequest('/transaction/initialize', {
    method: 'POST',
    body: {
      reference,
      amount: subunits,
      currency: 'NGN', // ALWAYS NGN here — Paystack handles international cards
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
      callback_url: callbackUrl
    }
  });

  if (!data.authorization_url) {
    throw new Error('Paystack did not return an authorization_url.');
  }
  return {
    paymentLink: data.authorization_url,
    reference: data.reference || reference,
    chargeCurrency: 'NGN',
    chargeAmount: ngnAmount
  };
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

/**
 * Initialize a Paystack transaction WITHOUT currency conversion — used by
 * the admin Paystack diagnostic to probe whether this merchant account can
 * charge a native currency directly (USD/GBP). Nigerian merchant accounts
 * without multi-currency enabled get "Currency not supported by merchant".
 */
async function initPaymentNative({ reference, amount, currency, email }) {
  const subunits = Math.round(Number(amount) * 100);
  const data = await psRequest('/transaction/initialize', {
    method: 'POST',
    body: { reference, amount: subunits, currency, email }
  });
  if (!data.authorization_url) {
    throw new Error('Paystack did not return an authorization_url.');
  }
  return { paymentLink: data.authorization_url, reference: data.reference || reference };
}

module.exports = {
  initPayment,
  initPaymentNative,
  verifyTransaction,
  verifyWebhookSignature,
  getSecretKey,
  getFrontendUrl
};
