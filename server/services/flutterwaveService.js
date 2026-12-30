/**
 * Flutterwave v3 API wrapper — used for IP-locked student signup payment.
 * ----------------------------------------------------------------
 * Docs: https://developer.flutterwave.com/reference/endpoints/payments
 *
 * Endpoints used:
 *   POST /v3/payments                  — initialize standard payment
 *   GET  /v3/transactions/:id/verify   — verify transaction after webhook
 *   GET  /v3/transactions?tx_ref=X     — look up transaction by our reference
 *
 * Webhook signature:
 *   Flutterwave sends the secret hash (set in your dashboard) in the
 *   `verif-hash` HTTP header. Verify by comparing with FLW_WEBHOOK_HASH env var.
 *
 * Env vars required:
 *   FLW_SECRET_KEY    — server-to-Flutterwave Bearer token (test: FLWSESS_TEST-..., live: FLWSESS-...)
 *   FLW_PUBLIC_KEY     — frontend (optional for v3 standard flow, kept for completeness)
 *   FLW_WEBHOOK_HASH   — secret hash you set on Flutterwave webhook settings
 *   FRONTEND_URL       — base URL of the client (e.g. https://nclexkeysintl.com)
 */

const crypto = require('crypto');
const https = require('https');

const FLW_BASE = 'https://api.flutterwave.com/v3';

function getSecretKey() {
  const k = process.env.FLW_SECRET_KEY;
  if (!k) {
    throw new Error(
      'FLW_SECRET_KEY env var not set. Add your Flutterwave secret key to /server/.env ' +
      '(test key first: FLWSESS_TEST-XXXXXXXXXXXXXXXXXXXX).'
    );
  }
  return k;
}

function getFrontendUrl() {
  return process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
}

/**
 * Initialize a standard payment via Flutterwave v3 /payments endpoint.
 *
 * @param {Object} args
 * @param {string} args.txRef          — NCX-XXXXXX reference code (we generate)
 * @param {number} args.amount          — amount to charge
 * @param {string} args.currency        — NGN, USD, GBP, EUR (Europe tier bills in GBP; EUR kept for historical records)
 * @param {string} args.email           — student's email
 * @param {string} [args.customerName]  — student's name (optional)
 * @param {string} args.packageLabel    — "General Class" / "General Class + One"
 * @param {string} args.bucketLabel      — "Nigeria" / "Other Africa" / "Europe" / "Rest of World"
 *
 * @returns {Promise<{paymentLink: string, txRef: string}>}
 */
async function initPayment({ txRef, amount, currency, email, customerName, packageLabel, bucketLabel, paymentOptions, redirectPath }) {
  const payload = {
    tx_ref: txRef,
    amount: String(amount),
    currency: currency,
    customer: {
      email,
      phonenumber: '',
      name: customerName || email
    },
    // Payment methods the hosted checkout may show. Flutterwave automatically
    // filters this list down to the methods VALID for the currency + country,
    // so listing more here never breaks anything — it just lets Flutterwave
    // offer whatever actually works for that buyer (e.g. bank transfer worked
    // for a student whose card route failed; US-issued cards often get
    // declined on NG-registered Flutterwave accounts, so card-only is too
    // restrictive there).
    payment_options: paymentOptions || 'card,banktransfer,account',
    redirect_url: `${getFrontendUrl()}${redirectPath || '/signup/verify'}?ref=${encodeURIComponent(txRef)}`,
    customizations: {
      title: 'Nursing Exam Keys International Institute',
      description: `${packageLabel} — ${bucketLabel} tier`,
      logo: 'https://nclexkeysintl.com/logo.png'
    }
  };

  const body = JSON.stringify(payload);

  return new Promise((resolve, reject) => {
    // ── 15-second timeout — if Flutterwave doesn't respond, fail fast
    // (prevents Vercel's 60s proxy timeout from masking the real error) ──
    const timeoutHandle = setTimeout(() => {
      req.destroy(new Error('Flutterwave API timed out after 15 seconds'));
      reject(new Error('Flutterwave API call timed out after 15 seconds. Check if FLW_SECRET_KEY is set correctly on Render.'));
    }, 15000);

    const req = https.request(`${FLW_BASE}/payments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getSecretKey()}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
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
          reject(new Error(`Failed to parse Flutterwave response: ${e.message}. Raw response (first 500 chars): ${data.slice(0, 500)}`));
          return;
        }
        if (json.status !== 'success' || !json.data?.link) {
          // Surface the actual Flutterwave error message so we can debug
          const flwMsg = json.message || '(no message)';
          reject(new Error(`Flutterwave rejected the payment request. Status: ${json.status || 'unknown'}. Message: ${flwMsg}. Check FLW_SECRET_KEY is correctly set on Render.`));
          return;
        }
        resolve({
          paymentLink: json.data.link,
          txRef
        });
      });
    });

    req.on('error', (e) => {
      clearTimeout(timeoutHandle);
      reject(new Error(`Network error calling Flutterwave: ${e.message}`));
    });
    req.write(body);
    req.end();
  });
}

/**
 * Verify a transaction by txId (called after webhook fires).
 * Recommended by Flutterwave to prevent webhook spoofing even with signature verification.
 *
 * @param {string|number} txId — Flutterwave transaction ID (from webhook payload `data.id`)
 * @returns {Promise<{status, amount, currency, txId, txRef, customerEmail, flwRef, createdAt}>}
 */
async function verifyTransaction(txId) {
  return new Promise((resolve, reject) => {
    // ── 15-second timeout — same as initPayment ──
    // Prevents a hung Flutterwave API call from blocking the webhook
    // processing pipeline (which delays the user seeing "Payment received!").
    const timeoutHandle = setTimeout(() => {
      req.destroy(new Error('Flutterwave verify API timed out after 15 seconds'));
    }, 15000);

    const req = https.request(`${FLW_BASE}/transactions/${encodeURIComponent(txId)}/verify`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${getSecretKey()}`,
        'Content-Type': 'application/json'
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
          reject(new Error(`Failed to parse Flutterwave verify response: ${e.message}`));
          return;
        }
        if (json.status !== 'success' || !json.data) {
          reject(new Error(`Flutterwave verify failed: ${json.message || data}`));
          return;
        }
        resolve({
          status: json.data.status,         // "successful" | "cancelled" | "failed"
          amount: json.data.amount,
          currency: json.data.currency,
          txId: json.data.id,
          txRef: json.data.tx_ref,
          customerEmail: json.data.customer?.email,
          flwRef: json.data.flw_ref,
          createdAt: json.data.created_at
        });
      });
    });

    req.on('error', (e) => {
      clearTimeout(timeoutHandle);
      reject(new Error(`Network error verifying Flutterwave: ${e.message}`));
    });
    req.end();
  });
}

/**
 * Look up a transaction by our tx_ref (used for proactive verification
 * in the status endpoint, so we don't depend on the webhook having fired).
 *
 * Flutterwave API: GET /v3/transactions?tx_ref=NCX-XXXXXX
 * Returns the first matching transaction.
 *
 * @param {string} txRef — our reference code (NCX-XXXXXX)
 * @returns {Promise<{status, amount, currency, txId, txRef, customerEmail, flwRef, createdAt}|null>}
 */
async function getTransactionByRef(txRef) {
  return new Promise((resolve, reject) => {
    const timeoutHandle = setTimeout(() => {
      req.destroy(new Error('Flutterwave transaction lookup timed out after 15 seconds'));
    }, 15000);

    const url = `${FLW_BASE}/transactions?tx_ref=${encodeURIComponent(txRef)}`;
    const req = https.request(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${getSecretKey()}`,
        'Content-Type': 'application/json'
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
          reject(new Error(`Failed to parse Flutterwave lookup response: ${e.message}`));
          return;
        }
        if (json.status !== 'success' || !json.data || !json.data.length) {
          // No transaction found yet (user hasn't paid)
          resolve(null);
          return;
        }
        // Take the first (most recent) transaction for this ref
        const tx = json.data[0];
        resolve({
          status: tx.status,             // "successful" | "cancelled" | "failed"
          amount: tx.amount,
          currency: tx.currency,
          txId: tx.id,
          txRef: tx.tx_ref,
          customerEmail: tx.customer?.email,
          flwRef: tx.flw_ref,
          createdAt: tx.created_at
        });
      });
    });

    req.on('error', (e) => {
      clearTimeout(timeoutHandle);
      reject(new Error(`Network error looking up Flutterwave transaction: ${e.message}`));
    });
    req.end();
  });
}

/**
 * Verify the Flutterwave webhook signature.
 * Flutterwave sends the secret hash (set in your dashboard) in the
 * `verif-hash` HTTP header. Compare with FLW_WEBHOOK_HASH env var using
 * a constant-time comparison to prevent timing attacks.
 *
 * @param {string|null|undefined} signatureHeader — value of `verif-hash` HTTP header
 * @returns {boolean} true if signature matches
 */
function verifyWebhookSignature(signatureHeader) {
  const secret = process.env.FLW_WEBHOOK_HASH;
  if (!secret) {
    throw new Error('FLW_WEBHOOK_HASH env var not set');
  }
  if (!signatureHeader || typeof signatureHeader !== 'string') return false;

  // Constant-time string comparison
  const a = Buffer.from(String(signatureHeader), 'utf8');
  const b = Buffer.from(String(secret), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = {
  initPayment,
  verifyTransaction,
  getTransactionByRef,
  verifyWebhookSignature,
  getSecretKey,
  getFrontendUrl
};
