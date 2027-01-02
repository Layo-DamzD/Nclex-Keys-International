/**
 * Stripe API wrapper — THIRD payment gateway, built for international cards.
 * ----------------------------------------------------------------
 * WHY: the owner tested the existing two gateways with GBP and EUR and both
 * failed — Paystack (NG merchant) rejects native non-NGN checkouts, and
 * Flutterwave (NG-registered) declines most international-issued cards. US/UK/
 * EU students had no card that worked and never saw their own currency.
 *
 * Stripe fixes BOTH problems in one gateway:
 *   - Accepts international Visa/Mastercard (US, UK, EU, everywhere).
 *   - Charges NATIVELY in the priced currency — a UK student pays £35, a US
 *     student pays $60, and Stripe's hosted checkout shows THEIR currency,
 *     not a ₦-equivalent conversion.
 *
 * Scope: USD / GBP / EUR only. Nigerian students (NGN) keep Flutterwave and
 * Paystack (bank transfer + local cards); Stripe does not support NGN for
 * cross-border checkout and is never offered to them.
 *
 * Docs: https://stripe.com/docs/api/checkout/sessions
 *
 * Endpoints used:
 *   POST /v1/checkout/sessions        — hosted checkout (standard flow)
 *   GET  /v1/checkout/sessions/:id    — verify after webhook / poll
 *
 * Webhook signature:
 *   Stripe signs the RAW request body with HMAC-SHA256 using STRIPE_WEBHOOK_
 *   SECRET and sends `t=<ts>,v1=<hex>` in the `stripe-signature` header.
 *   Signed payload = `${timestamp}.${rawBody}`.
 *
 * Amount semantics:
 *   Stripe works in SUBUNITS (cents for USD, pence for GBP, euro-cents for
 *   EUR). We pass amount*100 at init and divide by 100 on verify, so the rest
 *   of the codebase keeps comparing plain main-unit amounts ($60 / £35).
 *
 * Env vars required:
 *   STRIPE_SECRET_KEY     — sk_test_... / sk_live_...
 *   STRIPE_WEBHOOK_SECRET — whsec_... (Stripe dashboard → Webhooks → signing secret)
 *   FRONTEND_URL          — base URL of the client (success/cancel targets)
 */

const crypto = require('crypto');
const https = require('https');

const STRIPE_BASE = 'https://api.stripe.com';

// Currencies this gateway is allowed to charge. NGN is deliberately absent —
// Nigerian students stay on the local gateways (bank transfer, USSD, local
// cards) where Stripe adds nothing.
const STRIPE_CURRENCIES = ['USD', 'GBP', 'EUR'];

function getSecretKey() {
  const k = process.env.STRIPE_SECRET_KEY;
  if (!k) {
    throw new Error(
      'STRIPE_SECRET_KEY env var not set. Add your Stripe secret key to the ' +
      'server environment (test: sk_test_..., live: sk_live_...).'
    );
  }
  return k;
}

function getFrontendUrl() {
  return process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
}

/**
 * True when this currency can be charged through Stripe.
 */
function supportsCurrency(currency) {
  return STRIPE_CURRENCIES.includes(String(currency || '').toUpperCase());
}

/**
 * Raw HTTPS request helper (same style as the other gateway services —
 * no extra dependencies). Stripe's API is form-encoded, not JSON.
 */
function stripeRequest(path, { method = 'GET', form = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = form
      ? Object.entries(form)
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&')
      : null;

    const timeoutHandle = setTimeout(() => {
      req.destroy(new Error('Stripe API timed out after 15 seconds'));
      reject(new Error('Stripe API call timed out after 15 seconds. Check STRIPE_SECRET_KEY on Render.'));
    }, 15000);

    const req = https.request(`${STRIPE_BASE}${path}`, {
      method,
      headers: {
        'Authorization': `Bearer ${getSecretKey()}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        // Stripe requires a versioned API version header only when pinning;
        // omitting it uses the account default, which is fine for the
        // endpoints we touch.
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
          reject(new Error(`Failed to parse Stripe response: ${e.message}. Raw (first 500 chars): ${data.slice(0, 500)}`));
          return;
        }
        if (json.error) {
          reject(new Error(`Stripe rejected the request (${json.error.type || 'api_error'}). Message: ${json.error.message || '(no message)'}. Check STRIPE_SECRET_KEY is correctly set on Render.`));
          return;
        }
        resolve(json);
      });
    });

    req.on('error', (e) => {
      clearTimeout(timeoutHandle);
      reject(new Error(`Network error calling Stripe: ${e.message}`));
    });
    if (payload) req.write(payload);
    req.end();
  });
}

/**
 * Initialize a Stripe Hosted Checkout session.
 *
 * @param {Object} args
 * @param {string} args.txRef          — NCX-XXXXXX (our ONE reference across gateways)
 * @param {number} args.amount          — MAIN units (e.g. 60 for $60, 35 for £35)
 * @param {string} args.currency        — USD | GBP | EUR (NGN students are never routed here)
 * @param {string} args.email           — student's email
 * @param {string} [args.customerName]  — student's name
 * @param {string} args.packageLabel    — "General Class" / "General Class + One"
 * @param {string} args.bucketLabel     — "Nigeria" / "Other Africa" / "Europe" / "Rest of World"
 * @param {string} [args.redirectPath]  — client page that receives the redirect
 *
 * @returns {Promise<{paymentLink: string, sessionId: string, reference: string}>}
 */
async function initCheckoutSession({ txRef, amount, currency, email, customerName, packageLabel, bucketLabel, redirectPath }) {
  const cur = String(currency).toUpperCase();
  if (!supportsCurrency(cur)) {
    throw new Error(`Stripe gateway cannot charge ${cur} — it is configured for ${STRIPE_CURRENCIES.join('/')} only.`);
  }

  const base = getFrontendUrl().replace(/\/+$/, '');
  const back = `${base}${redirectPath || '/signup/verify'}?ref=${encodeURIComponent(txRef)}`;

  const form = {
    mode: 'payment',
    client_reference_id: txRef,
    customer_email: email,
    // {CHECKOUT_SESSION_ID} is a Stripe placeholder — it is substituted with
    // the real session id before the browser is redirected.
    success_url: `${back}&stripe=1&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
    'payment_method_types[0]': 'card',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': cur.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(Math.round(Number(amount) * 100)),
    'line_items[0][price_data][product_data][name]': `Nursing Exam Keys — ${packageLabel || 'Subscription'}`,
    'line_items[0][price_data][product_data][description]': `${packageLabel || 'Class'} (${bucketLabel || 'Student'} tier) — 30-day access`,
    'metadata[txRef]': txRef,
    'metadata[email]': email
  };
  if (customerName) form['metadata[customerName]'] = customerName;

  const session = await stripeRequest('/v1/checkout/sessions', { method: 'POST', form });

  if (!session.url) {
    throw new Error('Stripe did not return a checkout URL.');
  }

  return {
    paymentLink: session.url,
    sessionId: session.id,
    reference: session.client_reference_id || txRef
  };
}

/**
 * Retrieve + normalize a Checkout Session (anti-spoof verification step —
 * we ALWAYS re-read the session from Stripe's API before trusting a webhook
 * or a status poll).
 *
 * @param {string} sessionId — cs_... from initCheckoutSession
 * @returns {Promise<{status, paid, amount, currency, txRef, sessionId, paymentIntent}|null>}
 *          null = session not found
 */
async function retrieveSession(sessionId) {
  try {
    const s = await stripeRequest(`/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, { method: 'GET' });
    return {
      status: s.status,                     // "complete" | "open" | "expired"
      paid: s.payment_status === 'paid',    // "paid" | "unpaid" | "no_payment_required"
      amount: Number(s.amount_total) / 100, // subunits → main units
      currency: String(s.currency || '').toUpperCase(),
      txRef: s.client_reference_id || (s.metadata && s.metadata.txRef) || null,
      sessionId: s.id,
      paymentIntent: s.payment_intent || null
    };
  } catch (e) {
    if (/No such checkout/i.test(e.message)) return null;
    throw e;
  }
}

/**
 * Verify the Stripe webhook signature against the RAW request body.
 *
 * Header format: `t=<unix_ts>,v1=<hex>,v1=<hex>` (multiple v1 values are
 * possible during secret rotation — any match counts). Signed payload is
 * `${t}.${rawBody}`, HMAC-SHA256 keyed with STRIPE_WEBHOOK_SECRET.
 *
 * @param {Buffer|string|null} rawBody     — the untouched request body (req.rawBody)
 * @param {string|null|undefined} sigHeader — `stripe-signature` header
 * @param {number} [toleranceSeconds]       — replay window (default 15 min)
 * @returns {boolean}
 */
function verifyWebhookSignature(rawBody, sigHeader, toleranceSeconds = 15 * 60) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error('STRIPE_WEBHOOK_SECRET env var not set — cannot verify Stripe webhooks.');
  }
  if (rawBody === null || rawBody === undefined) return false;
  if (!sigHeader || typeof sigHeader !== 'string') return false;

  const parts = {};
  for (const piece of sigHeader.split(',')) {
    const idx = piece.indexOf('=');
    if (idx === -1) continue;
    parts[piece.slice(0, idx).trim()] = piece.slice(idx + 1).trim();
  }
  const timestamp = parts.t;
  if (!timestamp || !parts.v1) return false;

  // Replay protection — reject signatures older than the tolerance window
  const age = Math.floor(Date.now() / 1000) - Number(timestamp);
  if (!Number.isFinite(age) || age > toleranceSeconds) return false;

  const raw = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${raw.toString('utf8')}`)
    .digest('hex');

  // Any one of the presented v1 signatures matching = valid (secret rotation)
  return String(parts.v1)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .some((presented) => {
      const a = Buffer.from(presented, 'utf8');
      const b = Buffer.from(expected, 'utf8');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    });
}

module.exports = {
  initCheckoutSession,
  retrieveSession,
  verifyWebhookSignature,
  supportsCurrency,
  getSecretKey,
  getFrontendUrl,
  STRIPE_CURRENCIES
};
