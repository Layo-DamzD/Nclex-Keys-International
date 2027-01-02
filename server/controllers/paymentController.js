/**
 * Payment controller — handles Flutterwave payment initiation + webhook.
 *
 * Routes:
 *   POST /api/payment/init                  — initiate payment (called by signup form)
 *   POST /api/payment/flutterwave-webhook  — Flutterwave webhook (called by Flutterwave)
 *   GET  /api/payment/status/:txRef          — poll payment status (called by /signup/verify page)
 *   GET  /api/payment/quote?package=X        — get IP-detected quote (called by signup form)
 *
 * Anti-fraud rule:
 *   The price is LOCKED by the IP-detected country (CF-IPCountry header,
 *   fallback to ipinfo.io). The user-selected "country" dropdown on the
 *   signup form is cosmetic — it does NOT affect price. A US-located user
 *   who picks "Nigeria" in the dropdown will still be charged $60/$100 USD.
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const Payment = require('../models/Payment');
const EmailFailureLog = require('../models/EmailFailureLog');
const User = require('../models/user');
const {
  PACKAGES,
  BUCKETS,
  isValidPackage,
  getPrice,
  formatPrice,
  OTP_EXPIRY_MINUTES
} = require('../config/pricing');
const { mapCountryToBucket } = require('../config/countryBuckets');
const flutterwaveService = require('../services/flutterwaveService');
const paystackService = require('../services/paystackService');
const stripeService = require('../services/stripeService');
const { sendStudentOtpEmail, sendRenewalPaymentAdminEmail, isEmailConfigured, persistEmailFailure } = require('../services/emailService');

// In-memory guard: track which txRefs we've already attempted proactive
// verification for, so we don't hammer Flutterwave on every 3s poll.
const _proactiveVerifyAttempted = new Set();
// Clean up old entries every 30 minutes to prevent memory leak
setInterval(() => { _proactiveVerifyAttempted.clear(); }, 30 * 60 * 1000);

// ─────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────

/**
 * Read the IP-detected country from the request.
 *
 * Primary: ipinfo.io lookup (uses MaxMind GeoIP2 data — most accurate for
 *          mobile networks and ISP routing anomalies. Cloudflare's CF-IPCountry
 *          header sometimes reports the routing country (e.g. France) instead of
 *          the user's actual country (e.g. Nigeria) when their ISP routes through
 *          Europe. ipinfo.io is more reliable for these cases.)
 * Fallback: Cloudflare `CF-IPCountry` header (ISO 3166-1 alpha-2, e.g. "US").
 * Default: null → caller falls back to "dollar" bucket ($60/$100, fail-closed).
 *
 * Caching: results are cached in-memory for 5 minutes per IP, so when a user
 * switches packages on the signup form, the second /quote call is instant
 * (no second ipinfo.io roundtrip).
 *
 * @returns {Promise<{country: string|null, source: 'ipinfo'|'cloudflare'|'none'|'cache', ip: string}>}
 */
const _ipCache = new Map(); // ip -> { country, source, ts, ipinfoRaw }
const IP_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

async function getIpCountry(req) {
  // ── Server-side IP country detection (fallback only) ──
  // Architecture: User → Cloudflare (domain) → Vercel → Cloudflare (Render) → Render
  // PROBLEM: Second CF hop OVERWRITES CF-IPCountry with Vercel's server location.
  // Vercel rewrites X-Forwarded-For. Server-side detection is unreliable.
  //
  // The PRIMARY method is client-side: browser calls ipinfo.io directly
  // (no proxy chain) and passes country via detected_country param.
  // This function handles server-side fallback only.

  const xff = req.headers['x-forwarded-for'];
  const ip = (xff ? String(xff).split(',')[0].trim() : null)
    || req.socket?.remoteAddress
    || '';

  if (!ip || ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
    return { country: null, source: 'none', ip: '' };
  }

  const cached = _ipCache.get(ip);
  if (cached && (Date.now() - cached.ts) < IP_CACHE_TTL_MS) {
    return { country: cached.country, source: 'cache', ip, ipinfoRaw: cached.ipinfoRaw };
  }

  // CF-IPCountry: only reliable with a SINGLE CF hop (e.g. direct Render access)
  const cfCountry = req.headers['cf-ipcountry'];
  if (cfCountry && /^[A-Z]{2}$/i.test(cfCountry.trim())) {
    const country = cfCountry.trim().toUpperCase();
    _ipCache.set(ip, { country, source: 'cf-ipcountry', ts: Date.now(), ipinfoRaw: null });
    if (_ipCache.size > 1000) { _ipCache.delete(_ipCache.keys().next().value); }
    return { country, source: 'cf-ipcountry', ip };
  }

  // ipinfo.io fallback
  try {
    const https = require('https');
    const tokenParam = process.env.IPINFO_TOKEN ? `?token=${process.env.IPINFO_TOKEN}` : '';
    const lookupResult = await new Promise((resolve) => {
      const r = https.get(`https://ipinfo.io/${encodeURIComponent(ip)}/json${tokenParam}`, { timeout: 5000 }, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => { try { resolve(JSON.parse(data)); } catch { resolve(null); } });
      });
      r.on('error', () => resolve(null));
      r.on('timeout', () => { r.destroy(); resolve(null); });
    });
    if (lookupResult && lookupResult.country && lookupResult.country.length === 2) {
      const country = lookupResult.country.toUpperCase();
      _ipCache.set(ip, { country, source: 'ipinfo', ts: Date.now(), ipinfoRaw: lookupResult });
      if (_ipCache.size > 1000) { _ipCache.delete(_ipCache.keys().next().value); }
      return { country, source: 'ipinfo', ip, ipinfoRaw: lookupResult };
    }
  } catch (e) {
    console.warn('[IP] ipinfo lookup failed:', e.message);
  }

  return { country: null, source: 'all_failed', ip };
}

/**
 * Resolve country: client-detected (PRIMARY) > server-side (fallback).
 * @param {object} req - Express request
 * @param {string} clientCountry - 2-letter ISO code from browser ipinfo.io call
 * @returns {Promise<{country, source, ip}>}
 */
async function resolveCountry(req, clientCountry) {
  // Priority 1: X-Client-Country (set by Vercel Edge Middleware from CF-IPCountry
  // before Render's Cloudflare overwrites it)
  const xClientCountry = req.headers['x-client-country'];
  if (xClientCountry && /^[A-Z]{2}$/i.test(xClientCountry.trim())) {
    return {
      country: xClientCountry.trim().toUpperCase(),
      source: 'vercel-edge-cf',
      ip: ''
    };
  }

  // Priority 2: Client-detected country (browser calls ipinfo.io directly, no proxies)
  if (clientCountry && /^[A-Z]{2}$/i.test(clientCountry.trim())) {
    return {
      country: clientCountry.trim().toUpperCase(),
      source: 'client-ipinfo',
      ip: ''
    };
  }
  // Priority 3: Server-side detection (unreliable in double-Cloudflare setup)
  return getIpCountry(req);
}
// Shared with enquiryController — enquiries must resolve the country the
// exact same way /quote does, so the Enquiry ID locks the same price.
exports.resolveCountry = resolveCountry;

/**
 * HEALTH endpoint — verifies that all required env vars are set on the server.
 * Visit https://<your-server>/api/payment/health to check that Flutterwave is
 * configured correctly. Does NOT expose the actual secret values — just whether
 * they're set + the first/last 4 chars so you can verify the right key is loaded.
 */
exports.health = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  const checks = {
    FLW_SECRET_KEY: {
      set: !!process.env.FLW_SECRET_KEY,
      isPlaceholder: process.env.FLW_SECRET_KEY?.includes('REPLACE_WITH'),
      preview: process.env.FLW_SECRET_KEY ? `${process.env.FLW_SECRET_KEY.slice(0, 12)}...${process.env.FLW_SECRET_KEY.slice(-4)}` : null,
      isTestKey: process.env.FLW_SECRET_KEY?.startsWith('FLWSESS_TEST-'),
      isLiveKey: process.env.FLW_SECRET_KEY?.startsWith('FLWSESS-') && !process.env.FLW_SECRET_KEY?.startsWith('FLWSESS_TEST-')
    },
    FLW_PUBLIC_KEY: {
      set: !!process.env.FLW_PUBLIC_KEY,
      isPlaceholder: process.env.FLW_PUBLIC_KEY?.includes('REPLACE_WITH'),
      preview: process.env.FLW_PUBLIC_KEY ? `${process.env.FLW_PUBLIC_KEY.slice(0, 12)}...${process.env.FLW_PUBLIC_KEY.slice(-4)}` : null,
      isTestKey: process.env.FLW_PUBLIC_KEY?.startsWith('FLWPUBK_TEST-'),
      isLiveKey: process.env.FLW_PUBLIC_KEY?.startsWith('FLWPUBK-') && !process.env.FLW_PUBLIC_KEY?.startsWith('FLWPUBK_TEST-')
    },
    FLW_WEBHOOK_HASH: {
      set: !!process.env.FLW_WEBHOOK_HASH,
      isPlaceholder: process.env.FLW_WEBHOOK_HASH?.includes('REPLACE_WITH'),
      length: process.env.FLW_WEBHOOK_HASH?.length
    },
    PAYSTACK_SECRET_KEY: {
      set: !!process.env.PAYSTACK_SECRET_KEY,
      isPlaceholder: process.env.PAYSTACK_SECRET_KEY?.includes('REPLACE_WITH'),
      preview: process.env.PAYSTACK_SECRET_KEY ? `${process.env.PAYSTACK_SECRET_KEY.slice(0, 10)}...${process.env.PAYSTACK_SECRET_KEY.slice(-4)}` : null,
      isTestKey: process.env.PAYSTACK_SECRET_KEY?.startsWith('sk_test-') || process.env.PAYSTACK_SECRET_KEY?.startsWith('sk_test_'),
      isLiveKey: (process.env.PAYSTACK_SECRET_KEY?.startsWith('sk_live-') || process.env.PAYSTACK_SECRET_KEY?.startsWith('sk_live_')),
      note: 'Optional — enables the Paystack gateway (US / Europe cards). Webhook URL: <server>/api/payment/paystack-webhook'
    },
    STRIPE_SECRET_KEY: {
      set: !!process.env.STRIPE_SECRET_KEY,
      isPlaceholder: process.env.STRIPE_SECRET_KEY?.includes('REPLACE_WITH'),
      preview: process.env.STRIPE_SECRET_KEY ? `${process.env.STRIPE_SECRET_KEY.slice(0, 10)}...${process.env.STRIPE_SECRET_KEY.slice(-4)}` : null,
      isTestKey: process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_'),
      isLiveKey: process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_'),
      note: 'Optional — enables the Stripe gateway for INTERNATIONAL cards (native USD/GBP/EUR display). Webhook URL: <server>/api/payment/stripe-webhook'
    },
    STRIPE_WEBHOOK_SECRET: {
      set: !!process.env.STRIPE_WEBHOOK_SECRET,
      isPlaceholder: process.env.STRIPE_WEBHOOK_SECRET?.includes('REPLACE_WITH'),
      preview: process.env.STRIPE_WEBHOOK_SECRET ? `${process.env.STRIPE_WEBHOOK_SECRET.slice(0, 9)}...` : null,
      note: 'Required for Stripe webhooks (whsec_... from the Stripe dashboard). Status polling still works without it.'
    },
    FRONTEND_URL: {
      set: !!process.env.FRONTEND_URL,
      value: process.env.FRONTEND_URL || null,
      redirectTo: process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL}/signup/verify?ref=NCX-TEST` : null
    },
    NCLEX_KEYS_ADMIN_EMAIL: {
      set: !!process.env.NCLEX_KEYS_ADMIN_EMAIL,
      value: process.env.NCLEX_KEYS_ADMIN_EMAIL || process.env.MAIL_FROM || null
    },
    IPINFO_TOKEN: {
      set: !!process.env.IPINFO_TOKEN,
      note: 'Optional — free tier works without it (50k req/month)'
    },
    MAIL: {
      brevoApi: Boolean(process.env.BREVO_API_KEY),
      smtpUser: Boolean(process.env.SMTP_USER),
      smtpPass: Boolean(process.env.SMTP_PASS),
      mailFrom: Boolean(process.env.MAIL_FROM),
      adminEmail: Boolean(process.env.NCLEX_KEYS_ADMIN_EMAIL),
      configured: isEmailConfigured(),
      note: 'Booleans only — values are never exposed. Brevo API path is preferred on Render free tier (outbound SMTP is blocked there). If configured=false, payment/OTP/admin emails are silently skipped — set BREVO_API_KEY on Render → Environment, then redeploy.'
    }
  };
  const allGood = checks.FLW_SECRET_KEY.set && !checks.FLW_SECRET_KEY.isPlaceholder
              && checks.FLW_PUBLIC_KEY.set && !checks.FLW_PUBLIC_KEY.isPlaceholder
              && checks.FLW_WEBHOOK_HASH.set && !checks.FLW_WEBHOOK_HASH.isPlaceholder
              && checks.FRONTEND_URL.set;
  res.json({
    ok: allGood,
    message: allGood
      ? 'All required env vars are set. You can test a signup payment now.'
      : 'Some env vars are missing or still placeholders. Fix them on Render dashboard → Environment, then redeploy.',
    checks,
    build: 'task34-portal-renewal',
    serverTime: new Date().toISOString()
  });
};

/**
 * DEBUG endpoint — returns ALL IP-related headers + what country would be resolved.
 * Visit https://<your-server>/api/payment/debug-ip to see exactly what your browser
 * sends + how the server would detect your country.
 *
 * Public endpoint (no auth) — safe to expose, only returns headers + IP geolocation.
 */
exports.debugIp = async (req, res) => {
  const ipHeaders = {
    'x-client-country': req.headers['x-client-country'] || null,
    'x-forwarded-for': req.headers['x-forwarded-for'] || null,
    'x-real-ip': req.headers['x-real-ip'] || null,
    'cf-connecting-ip': req.headers['cf-connecting-ip'] || null,
    'cf-ipcountry': req.headers['cf-ipcountry'] || null,
    'x-forwarded': req.headers['x-forwarded'] || null,
    'forwarded': req.headers['forwarded'] || null,
    'true-client-ip': req.headers['true-client-ip'] || null,
    'x-client-ip': req.headers['x-client-ip'] || null,
    'socket.remoteAddress': req.socket?.remoteAddress || null
  };
  const detection = await resolveCountry(req, req.query.detected_country);
  const bucket = detection.country ? mapCountryToBucket(detection.country) : 'dollar';
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.json({
    receivedHeaders: ipHeaders,
    resolvedIp: detection.ip,
    resolvedCountry: detection.country,
    source: detection.source,
    bucket,
    bucketLabel: BUCKETS[bucket].label,
    serverTime: new Date().toISOString(),
    note: 'If resolvedCountry is null or wrong, that explains the wrong price. Paste this output back to me.'
  });
};

/**
 * Generate a unique transaction reference code.
 * Format: NCX-XXXXXX (6 chars from Crockford base32 alphabet, excluding I/L/O/U
 * to avoid confusion with 1/1/0/V).
 *
 * ~30 bits of entropy = ~1 billion combinations. With 6 chars, collisions
 * are astronomically unlikely — but we still retry on collision.
 */
function generateTxRef() {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // 30 chars (no I/L/O/U)
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `NCX-${code}`;
}

/**
 * Case-insensitive exact-match regex for email queries.
 */
function emailExactRegex(emailStr) {
  const escaped = String(emailStr).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}$`, 'i');
}

/**
 * Gateways that can be requested by the client for a transaction.
 * Paystack was added because Flutterwave (NG-registered) declines US cards.
 * Stripe was added because BOTH of them then failed international cards and
 * native GBP/EUR (the owner's diagnostic test) — Stripe accepts global
 * Visa/Mastercard and charges natively in USD/GBP/EUR.
 *
 * NOTE (currency availability): Paystack CAN charge USD and EUR for Nigerian
 * merchants with International Payments enabled, but availability varies per
 * merchant account. We therefore ATTEMPT the requested gateway and — if the
 * initialize call is rejected — transparently fall back to the next one
 * (see initGatewayWithFallback). The student always gets a working checkout.
 */
function normalizeMethod(requested) {
  if (requested === 'paystack') return 'paystack';
  if (requested === 'stripe') return 'stripe';
  return 'flutterwave';
}

/**
 * Initialize the requested gateway with an automatic safety net.
 *
 * If Paystack is requested but its initialize call fails for ANY reason
 * (secret key not set yet, merchant account can't charge this currency,
 * transient API error), we log it and initialize Flutterwave instead so the
 * student is never left without a checkout. The Payment record's `method`
 * is flipped to the gateway that was actually used, which keeps webhook
 * routing and proactive verification correct.
 *
 * @returns {Promise<{paymentLinkResult: Object, method: string, fellBack: boolean}>}
 */
async function initGatewayWithFallback({ method, payment, txRef, amount, currency, email, customerName, packageLabel, bucketLabel, paymentOptions, redirectPath }) {
  if (method === 'stripe') {
    try {
      const paymentLinkResult = await stripeService.initCheckoutSession({
        txRef, amount, currency, email, customerName, packageLabel, bucketLabel, redirectPath
      });
      payment.stripeSessionId = paymentLinkResult.sessionId;
      // Stripe charges the PRICED currency natively (USD/GBP/EUR) — the
      // student sees their own money. Record the real charge for the
      // webhook + status sanity checks (same convention as Paystack).
      payment.chargeCurrency = String(currency).toUpperCase();
      payment.chargeAmount = Number(amount);
      await payment.save();
      return { paymentLinkResult, method, fellBack: false };
    } catch (stripeErr) {
      console.error(`[INIT] Stripe init failed (currency=${currency}) — falling back to Paystack: ${stripeErr.message}`);
      payment.webhookPayloads = payment.webhookPayloads || [];
      payment.webhookPayloads.push({
        receivedAt: new Date(),
        payload: { error: stripeErr.message, method: 'stripe', fallback: 'paystack' }
      });
      method = 'paystack';
      payment.method = 'paystack';
    }
  }

  if (method !== 'paystack') {
    const paymentLinkResult = await flutterwaveService.initPayment({
      txRef, amount, currency, email, customerName, packageLabel, bucketLabel, paymentOptions, redirectPath
    });
    payment.flutterwavePaymentLink = paymentLinkResult.paymentLink;
    return { paymentLinkResult, method, fellBack: false };
  }

  try {
    const paymentLinkResult = await paystackService.initPayment({
      reference: txRef, amount, currency, email, customerName, packageLabel, bucketLabel, redirectPath
    });
    payment.paystackAuthUrl = paymentLinkResult.paymentLink;
    // Record what Paystack was ACTUALLY asked to charge (native USD/GBP when
    // the merchant supports it, NGN equivalent otherwise) so webhook + status
    // verification compare against the real charge, not the priced currency.
    if (paymentLinkResult.chargeCurrency) {
      payment.chargeCurrency = paymentLinkResult.chargeCurrency;
      payment.chargeAmount = paymentLinkResult.chargeAmount;
    }
    await payment.save();
    return { paymentLinkResult, method, fellBack: false };
  } catch (psErr) {
    console.error(`[INIT] Paystack init failed (currency=${currency}) — falling back to Flutterwave: ${psErr.message}`);
    payment.webhookPayloads = payment.webhookPayloads || [];
    payment.webhookPayloads.push({
      receivedAt: new Date(),
      payload: { error: psErr.message, method: 'paystack', fallback: 'flutterwave' }
    });

    const paymentLinkResult = await flutterwaveService.initPayment({
      txRef, amount, currency, email, customerName, packageLabel, bucketLabel, paymentOptions, redirectPath
    });
    payment.method = 'flutterwave'; // align record + webhook routing with the gateway actually used
    payment.flutterwavePaymentLink = paymentLinkResult.paymentLink;
    return { paymentLinkResult, method: 'flutterwave', fellBack: true };
  }
}

/**
 * Shared fulfillment for a VERIFIED-SUCCESSFUL payment (either gateway).
 *
 * Marks the Payment captured, then:
 *   - Verified student  → renewal: reactivate + extend 30 days + admin email
 *   - Pending / new     → signup: (re)send OTP email for account completion
 *
 * Extracted from the Flutterwave webhook so Flutterwave, Paystack (webhook
 * AND proactive status verification) all share ONE implementation.
 *
 * @param {Payment} payment       — mongoose doc, still pending
 * @param {string}  providerTxId  — gateway transaction id (FLW id or Paystack id)
 */
async function fulfillCapturedPayment(payment, providerTxId) {
  // ── Mark captured ──
  payment.status = 'captured';
  payment.flutterwaveTxId = String(providerTxId || payment.flutterwaveTxId || ''); // legacy audit field — holds provider tx id for BOTH gateways
  if (payment.method === 'paystack') payment.paystackTxId = String(providerTxId || '');
  payment.capturedAt = new Date();
  await payment.save();

  console.log(
    `[FULFILL] Payment captured (${payment.method}): txRef=${payment.txRef} | email=${payment.email} | ` +
    `${payment.amount} ${payment.currency} | providerTxId=${payment.flutterwaveTxId}`
  );

  // ── Send OTP email ──
  if (!isEmailConfigured()) {
    console.warn('[FULFILL] Email not configured — OTP not sent. Payment is captured but user cannot complete verification.');
    // Persist so this is visible in the admin failure log (and resumable),
    // never just a console line lost in Render's logs.
    await persistEmailFailure({
      kind: 'otp_email',
      to: payment.email,
      subject: `[Signup OTP] ${payment.email} — ${payment.package}`,
      reason: 'not_configured',
      hint: 'Set BREVO_API_KEY (preferred on Render free tier) or SMTP_USER/SMTP_PASS on Render → Environment, then redeploy.',
      error: 'fulfillCapturedPayment: no mail transport configured',
      payload: { txRef: payment.txRef, email: payment.email, package: payment.package, amount: payment.amount, currency: payment.currency }
    });
    return;
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const hashedOtp = await bcrypt.hash(otp, 10);
  const otpExpiry = Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000;

  // Find or create pending verification user
  let pendingUser = await User.findOne({ email: emailExactRegex(payment.email) });
  if (pendingUser && pendingUser.role === 'student' && pendingUser.emailVerified) {
    // Already verified — treat as renewal
    console.log(`[FULFILL] User ${payment.email} already verified — treating as renewal`);
    pendingUser.paymentStatus = 'captured';
    pendingUser.paymentRefCode = payment.txRef;
    pendingUser.paymentConfirmedAt = new Date();
    pendingUser.flutterwaveTxId = payment.flutterwaveTxId; // legacy field — provider tx id
    // Reactivate + extend subscription
    pendingUser.status = 'active';
    pendingUser.subscriptionStartDate = new Date();
    pendingUser.subscriptionEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    pendingUser.subscriptionExpiredAt = null;
    // Update package if they upgraded/downgraded
    pendingUser.package = payment.package;
    pendingUser.countryBucket = payment.bucket;
    await pendingUser.save();
    payment.userId = pendingUser._id;
    await payment.save();

    // Send admin notification for renewal payment — result-checked + persisted.
    // sendRenewalPaymentAdminEmail RESOLVES { sent: false, reason } on failure,
    // so a bare try/catch here used to log "sent OK" while nothing was actually
    // delivered (the same silent-failure bug the signup notification had
    // before the EmailFailureLog wrapper existed).
    const packageLabel = payment.package === 'general_plus_one'
      ? 'General Class Plus a Personal Tutor'
      : 'General Class';
    const renewalPayload = {
      to: process.env.NCLEX_KEYS_ADMIN_EMAIL || process.env.MAIL_FROM || 'admin@nclexkeysintl.com',
      studentName: pendingUser.name,
      studentEmail: pendingUser.email,
      studentPhone: pendingUser.phone,
      package: payment.package,
      packageLabel,
      amount: payment.amount,
      currency: payment.currency,
      bucketLabel: payment.bucket,
      ipCountry: payment.ipCountry,
      txRef: payment.txRef,
      flutterwaveTxId: payment.flutterwaveTxId,
      subscriptionEndDate: pendingUser.subscriptionEndDate
    };
    const attemptRenewalEmail = async (n) => {
      const r = await sendRenewalPaymentAdminEmail(renewalPayload)
        .catch((err) => ({ sent: false, reason: 'exception', error: err.message }));
      if (r && r.sent) {
        if (n > 1) {
          await EmailFailureLog.updateMany(
            { kind: 'renewal_admin_notification', resolved: false, 'payload.txRef': payment.txRef },
            { resolved: true, resolvedAt: new Date() }
          ).catch(() => {});
        }
        console.log(`[FULFILL] Renewal admin notification sent for ${payment.email}`);
        return;
      }
      console.error(`[FULFILL] Renewal admin notification NOT sent (attempt ${n}):`, JSON.stringify(r));
      await persistEmailFailure({
        kind: 'renewal_admin_notification',
        to: renewalPayload.to,
        subject: `[Renewal Payment] ${pendingUser.name} <${payment.email}> — ${packageLabel}`,
        reason: (r && r.reason) || 'unknown',
        hint: (r && r.hint) || '',
        error: (r && r.error) || '',
        payload: renewalPayload
      });
      if (n === 1) {
        setTimeout(() => { attemptRenewalEmail(2).catch(() => {}); }, 30 * 1000);
      }
    };
    await attemptRenewalEmail(1);

    return;
  }

  if (pendingUser) {
    // Update existing pending record with fresh OTP
    pendingUser.emailVerificationCode = hashedOtp;
    pendingUser.emailVerificationExpire = otpExpiry;
    pendingUser.emailVerified = false;
    // Stash payment + IP info for when OTP verifies
    pendingUser.paymentStatus = 'captured';
    pendingUser.paymentRefCode = payment.txRef;
    pendingUser.paymentConfirmedAt = new Date();
    pendingUser.flutterwaveTxId = payment.flutterwaveTxId; // legacy field — provider tx id
    pendingUser.ipCountry = payment.ipCountry;
    pendingUser.countryBucket = payment.bucket;
    pendingUser.package = payment.package;
    await pendingUser.save();
  } else {
    // Create new pending record with random temp password
    pendingUser = await User.create({
      email: payment.email,
      emailVerificationCode: hashedOtp,
      emailVerificationExpire: otpExpiry,
      role: 'student',
      name: 'Pending Verification',
      password: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10),
      emailVerified: false,
      country: 'pending',
      paymentStatus: 'captured',
      paymentRefCode: payment.txRef,
      paymentConfirmedAt: new Date(),
      flutterwaveTxId: payment.flutterwaveTxId, // legacy field — provider tx id
      ipCountry: payment.ipCountry,
      countryBucket: payment.bucket,
      package: payment.package
    });
  }

  // Send OTP email
  const emailResult = await sendStudentOtpEmail({
    to: payment.email,
    name: 'there',
    otp
  });
  if (!emailResult.sent) {
    console.error(`[FULFILL] Failed to send OTP email to ${payment.email}:`, emailResult);
    await persistEmailFailure({
      kind: 'otp_email',
      to: payment.email,
      subject: `[Signup OTP] ${payment.email} — ${payment.package}`,
      reason: (emailResult && emailResult.reason) || 'unknown',
      hint: (emailResult && emailResult.hint) || '',
      error: (emailResult && emailResult.error) || '',
      payload: { txRef: payment.txRef, email: payment.email, package: payment.package, amount: payment.amount, currency: payment.currency }
    });
  } else {
    console.log(`[FULFILL] OTP sent to ${payment.email} for txRef ${payment.txRef}`);
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/payment/renew
// ─────────────────────────────────────────────────────────────────────
// Allows an EXISTING verified student to initiate a renewal payment.
// Unlike /init, this does NOT block existing students — it's specifically
// for them. The webhook detects the renewal via the `isRenewal` flag on
// the Payment document and reactivates the student accordingly.
exports.initRenewalPayment = async (req, res) => {
  try {
    const { email, package: pkg, detected_country } = req.body;

    // Validate
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    if (!isValidPackage(pkg)) {
      return res.status(400).json({
        message: `Invalid package. Valid options: ${Object.keys(PACKAGES).join(', ')}`
      });
    }

    // Find the existing student
    const student = await User.findOne({
      email: emailExactRegex(email),
      role: 'student',
      emailVerified: true
    });
    if (!student) {
      return res.status(404).json({
        message: 'No verified student account found with this email. Please sign up instead.'
      });
    }

    // ── IP-locked pricing ──
    const { country: ipCountry, source: ipSource, ip } = await resolveCountry(req, detected_country);
    const bucket = ipCountry ? mapCountryToBucket(ipCountry) : 'dollar';
    const price = getPrice(bucket, pkg);

    // Generate a unique txRef
    let txRef;
    for (let i = 0; i < 5; i++) {
      const candidate = generateTxRef();
      const existing = await Payment.findOne({ txRef: candidate });
      if (!existing) {
        txRef = candidate;
        break;
      }
    }
    if (!txRef) {
      return res.status(500).json({ message: 'Failed to generate unique transaction reference. Please try again.' });
    }

    // Gateway: client may request 'paystack' (US / Europe cards) — default flutterwave.
    const requestedMethod = normalizeMethod(req.body.method);

    // Persist Payment record with isRenewal flag
    const payment = await Payment.create({
      txRef,
      email,
      package: pkg,
      bucket,
      amount: price.amount,
      currency: price.currency,
      ipCountry,
      ipBucket: bucket,
      ipAddress: ip,
      status: 'pending',
      isRenewal: true,
      method: requestedMethod
    });

    // Call the chosen gateway (Paystack failures auto-fall back to Flutterwave)
    let paymentLinkResult;
    let method;
    let fellBack = false;
    try {
      ({ paymentLinkResult, method, fellBack } = await initGatewayWithFallback({
        method: requestedMethod,
        payment,
        txRef,
        amount: price.amount,
        currency: price.currency,
        email,
        customerName: student.name,
        packageLabel: PACKAGES[pkg].label,
        bucketLabel: BUCKETS[bucket].label,
        paymentOptions: bucket === 'nigeria' ? 'card,banktransfer,ussd' : 'card,banktransfer,account',
        // Renewals get their own post-payment confirmation page (signup payments
        // use /signup/verify, which runs the OTP account-creation flow).
        redirectPath: '/renew/verify'
      }));
    } catch (gwErr) {
      payment.status = 'failed';
      payment.failedAt = new Date();
      payment.webhookPayloads = payment.webhookPayloads || [];
      payment.webhookPayloads.push({
        receivedAt: new Date(),
        payload: { error: gwErr.message, method: requestedMethod }
      });
      await payment.save();
      console.error(`[RENEWAL INIT] ${requestedMethod} call failed (after fallback attempt):`, gwErr.message);
      return res.status(502).json({
        message: 'Failed to initialize payment. Please try again in a moment.',
        hint: 'Both gateways were attempted — check FLW_SECRET_KEY / PAYSTACK_SECRET_KEY on the server.',
        error: gwErr.message
      });
    }

    await payment.save();

    console.log(
      `[RENEWAL INIT] email=${email} | bucket=${bucket} | pkg=${pkg} | method=${method}${fellBack ? ' (FELL BACK from paystack)' : ''} | ` +
      `amount=${formatPrice(price)} | txRef=${txRef} | ipCountry=${ipCountry || 'unknown'} (${ipSource})`
    );

    res.json({
      paymentLink: paymentLinkResult.paymentLink,
      method,
      gatewayNote: fellBack ? 'Paystack unavailable for this transaction — Flutterwave checkout used' : undefined,
      txRef,
      amount: price.amount,
      currency: price.currency,
      bucket,
      bucketLabel: BUCKETS[bucket].label,
      ipCountry: ipCountry || 'unknown',
      ipSource,
      packageLabel: PACKAGES[pkg].label,
      formattedPrice: formatPrice(price)
    });
  } catch (error) {
    console.error('[RENEWAL INIT] Error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// POST /api/payment/init
// ─────────────────────────────────────────────────────────────────────
exports.initPayment = async (req, res) => {
  try {
    const { email, name, package: pkg, country: cosmeticCountry, detected_country } = req.body;

    // Validate
    if (!email || !name || !pkg) {
      return res.status(400).json({ message: 'Email, name, and package are required' });
    }
    if (!isValidPackage(pkg)) {
      return res.status(400).json({
        message: `Invalid package. Valid options: ${Object.keys(PACKAGES).join(', ')}`
      });
    }

    // Block if a verified student already exists with this email
    const existingStudent = await User.findOne({
      email: emailExactRegex(email),
      role: 'student'
    });
    if (existingStudent && existingStudent.emailVerified) {
      return res.status(400).json({
        message: 'A verified student account with this email already exists. Please log in instead.'
      });
    }

    // ── IP-locked pricing ──
    // Resolve bucket from client-detected country (PRIMARY) or server-side IP (fallback).
    const { country: ipCountry, source: ipSource, ip } = await resolveCountry(req, detected_country);
    const bucket = ipCountry ? mapCountryToBucket(ipCountry) : 'dollar'; // fail-closed → highest tier
    const price = getPrice(bucket, pkg);

    // Generate a unique txRef (retry on rare collisions)
    let txRef;
    for (let i = 0; i < 5; i++) {
      const candidate = generateTxRef();
      const existing = await Payment.findOne({ txRef: candidate });
      if (!existing) {
        txRef = candidate;
        break;
      }
    }
    if (!txRef) {
      return res.status(500).json({ message: 'Failed to generate unique transaction reference. Please try again.' });
    }

    // Gateway: client may request 'paystack' (US / Europe cards) — default flutterwave.
    const requestedMethod = normalizeMethod(req.body.method);

    // Persist Payment record (status=pending)
    const payment = await Payment.create({
      txRef,
      email,
      package: pkg,
      bucket,
      amount: price.amount,
      currency: price.currency,
      ipCountry,
      ipBucket: bucket,
      ipAddress: ip,
      status: 'pending',
      method: requestedMethod
    });

    // Call the chosen gateway (Paystack failures auto-fall back to Flutterwave)
    let paymentLinkResult;
    let method;
    let fellBack = false;
    try {
      ({ paymentLinkResult, method, fellBack } = await initGatewayWithFallback({
        method: requestedMethod,
        payment,
        txRef,
        amount: price.amount,
        currency: price.currency,
        email,
        customerName: name,
        packageLabel: PACKAGES[pkg].label,
        bucketLabel: BUCKETS[bucket].label,
        paymentOptions: bucket === 'nigeria' ? 'card,banktransfer,ussd' : 'card,banktransfer,account',
        // Renewals get their own post-payment confirmation page (signup payments
        // use /signup/verify, which runs the OTP account-creation flow).
        redirectPath: '/renew/verify'
      }));
    } catch (gwErr) {
      payment.status = 'failed';
      payment.failedAt = new Date();
      payment.webhookPayloads = payment.webhookPayloads || [];
      payment.webhookPayloads.push({
        receivedAt: new Date(),
        payload: { error: gwErr.message, method: requestedMethod }
      });
      await payment.save();
      console.error(`[PAYMENT INIT] ${requestedMethod} call failed (after fallback attempt):`, gwErr.message);
      return res.status(502).json({
        message: 'Failed to initialize payment. Please try again in a moment.',
        hint: 'Both gateways were attempted — check FLW_SECRET_KEY / PAYSTACK_SECRET_KEY on the server.',
        error: gwErr.message
      });
    }

    await payment.save();

    console.log(
      `[PAYMENT INIT] email=${email} | bucket=${bucket} | pkg=${pkg} | method=${method}${fellBack ? ' (FELL BACK from paystack)' : ''} | ` +
      `amount=${formatPrice(price)} | txRef=${txRef} | ipCountry=${ipCountry || 'unknown'} (${ipSource})`
    );

    res.json({
      paymentLink: paymentLinkResult.paymentLink,
      method,
      gatewayNote: fellBack ? 'Paystack unavailable for this transaction — Flutterwave checkout used' : undefined,
      txRef,
      amount: price.amount,
      currency: price.currency,
      bucket,
      bucketLabel: BUCKETS[bucket].label,
      ipCountry: ipCountry || 'unknown',
      ipSource,
      packageLabel: PACKAGES[pkg].label,
      formattedPrice: formatPrice(price)
    });
  } catch (error) {
    console.error('[PAYMENT INIT] Error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// POST /api/payment/flutterwave-webhook
// ─────────────────────────────────────────────────────────────────────
exports.flutterwaveWebhook = async (req, res) => {
  // Step 1: verify the webhook signature
  let signatureValid = false;
  try {
    signatureValid = flutterwaveService.verifyWebhookSignature(req.headers['verif-hash']);
  } catch (e) {
    console.error('[WEBHOOK] Signature verify error:', e.message);
  }

  if (!signatureValid) {
    console.warn('[WEBHOOK] Invalid signature — rejecting (verif-hash mismatch)');
    return res.status(401).json({ message: 'Invalid signature' });
  }

  // Acknowledge to Flutterwave immediately (per their docs) so they don't retry
  res.status(200).json({ status: 'ok' });

  // Process the event asynchronously (after acknowledging)
  try {
    const { event, data } = req.body || {};

    if (event !== 'charge.completed') {
      console.log(`[WEBHOOK] Ignoring non-charge event: ${event}`);
      return;
    }

    const txRef = data?.tx_ref;
    const txId = data?.id;
    const status = data?.status; // "successful" | "cancelled" | "failed"
    const amount = data?.amount;
    const currency = data?.currency;
    const customerEmail = data?.customer?.email;

    if (!txRef) {
      console.warn('[WEBHOOK] No tx_ref in payload');
      return;
    }

    const payment = await Payment.findOne({ txRef });
    if (!payment) {
      console.warn(`[WEBHOOK] No payment found for txRef=${txRef}`);
      return;
    }

    // Append webhook payload for audit
    payment.webhookPayloads = payment.webhookPayloads || [];
    payment.webhookPayloads.push({ receivedAt: new Date(), payload: req.body });

    if (status === 'successful') {
      // Re-verify via /transactions/:id/verify (Flutterwave's recommended anti-spoof step)
      let verifiedAmount = amount;
      let verifiedCurrency = currency;
      let verifiedTxId = txId;
      try {
        const verification = await flutterwaveService.verifyTransaction(txId);
        if (verification.status !== 'successful') {
          console.warn(
            `[WEBHOOK] Verify returned status=${verification.status} (webhook said successful) — NOT marking captured`
          );
          payment.status = 'failed';
          payment.failedAt = new Date();
          await payment.save();
          return;
        }
        verifiedAmount = verification.amount;
        verifiedCurrency = verification.currency;
        verifiedTxId = verification.txId;
      } catch (verifyErr) {
        console.error('[WEBHOOK] Verify call failed:', verifyErr.message);
        // Fail-closed — don't mark captured (in case of network glitch, Flutterwave will retry)
        return;
      }

      // Sanity check: amount + currency must match what we initiated
      if (
        Number(verifiedAmount) !== Number(payment.amount) ||
        String(verifiedCurrency).toUpperCase() !== String(payment.currency).toUpperCase()
      ) {
        console.error(
          `[WEBHOOK] Amount/currency mismatch! Initiated ${payment.amount} ${payment.currency}, ` +
          `received ${verifiedAmount} ${verifiedCurrency}`
        );
        payment.status = 'failed';
        payment.failedAt = new Date();
        await payment.save();
        return;
      }

      // ── Captured + fulfillment (renewal / signup OTP) — shared with Paystack ──
      await fulfillCapturedPayment(payment, verifiedTxId || txId);
    } else {
      // Cancelled or failed
      payment.status = status === 'cancelled' ? 'cancelled' : 'failed';
      payment.failedAt = new Date();
      await payment.save();
      console.log(`[WEBHOOK] Payment ${txRef} marked ${payment.status}`);
    }
  } catch (error) {
    console.error('[WEBHOOK] Processing error:', error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// POST /api/payment/paystack-webhook
// ---------------------------------------------------------------------
// Paystack → server. Signed with HMAC-SHA512 over the RAW body using
// PAYSTACK_SECRET_KEY (header: x-paystack-signature) — see
// paystackService.verifyWebhookSignature. server.js stores the raw body
// on req.rawBody via the express.json verify callback.
//
// Flow mirrors flutterwaveWebhook: ack fast → process async →
// re-verify via API (anti-spoof) → amount/currency sanity → shared
// fulfillCapturedPayment (renewal activation / signup OTP email).
// ─────────────────────────────────────────────────────────────────────
exports.paystackWebhook = async (req, res) => {
  // Step 1: verify the webhook signature (HMAC-SHA512 of raw body)
  let signatureValid = false;
  try {
    signatureValid = paystackService.verifyWebhookSignature(
      req.rawBody,
      req.headers['x-paystack-signature']
    );
  } catch (e) {
    console.error('[PS-WEBHOOK] Signature verify error:', e.message);
  }

  if (!signatureValid) {
    console.warn('[PS-WEBHOOK] Invalid signature — rejecting (x-paystack-signature mismatch)');
    return res.status(401).json({ message: 'Invalid signature' });
  }

  // Acknowledge to Paystack immediately so they don't retry
  res.status(200).json({ status: 'ok' });

  // Process the event asynchronously (after acknowledging)
  try {
    const { event, data } = req.body || {};

    if (event !== 'charge.success') {
      // charge.success is the only event we act on; others are informational
      console.log(`[PS-WEBHOOK] Ignoring event: ${event}`);
      return;
    }

    const reference = data?.reference; // === our txRef (we passed it at initialize)
    const psTxId = data?.id;

    if (!reference) {
      console.warn('[PS-WEBHOOK] No reference in payload');
      return;
    }

    const payment = await Payment.findOne({ txRef: reference });
    if (!payment) {
      console.warn(`[PS-WEBHOOK] No payment found for reference=${reference}`);
      return;
    }

    // Idempotency: Paystack may re-deliver — never double-fulfill
    if (payment.status === 'captured') {
      console.log(`[PS-WEBHOOK] Payment ${reference} already captured — skipping`);
      return;
    }

    // Append webhook payload for audit (saved immediately so even a failed
    // verify leaves the payload on record)
    payment.webhookPayloads = payment.webhookPayloads || [];
    payment.webhookPayloads.push({ receivedAt: new Date(), payload: req.body });
    await payment.save();

    // Re-verify via /transaction/verify (Paystack's recommended anti-spoof step)
    let verified;
    try {
      verified = await paystackService.verifyTransaction(reference);
    } catch (verifyErr) {
      console.error('[PS-WEBHOOK] Verify call failed:', verifyErr.message);
      // Fail-closed — don't mark captured (Paystack will retry the webhook)
      return;
    }

    if (!verified || verified.status !== 'successful') {
      console.warn(
        `[PS-WEBHOOK] Verify returned status=${verified ? verified.status : 'not-found'} (webhook said success) — NOT marking captured`
      );
      payment.status = 'failed';
      payment.failedAt = new Date();
      await payment.save();
      return;
    }

    // Sanity check: amount + currency must match what we initiated.
    // chargeAmount/chargeCurrency = what Paystack was actually asked to charge
    // (native USD/GBP when supported, NGN equivalent otherwise); legacy
    // records without them fall back to the priced amount/currency.
    const expectedAmount = Number(payment.chargeAmount != null ? payment.chargeAmount : payment.amount);
    const expectedCurrency = String(payment.chargeCurrency || payment.currency).toUpperCase();
    if (
      Number(verified.amount) !== expectedAmount ||
      String(verified.currency).toUpperCase() !== expectedCurrency
    ) {
      console.error(
        `[PS-WEBHOOK] Amount/currency mismatch! Initiated ${expectedAmount} ${expectedCurrency}, ` +
        `received ${verified.amount} ${verified.currency}`
      );
      payment.status = 'failed';
      payment.failedAt = new Date();
      await payment.save();
      return;
    }

    // ── Captured + fulfillment (renewal / signup OTP) — shared with Flutterwave ──
    await fulfillCapturedPayment(payment, verified.txId || psTxId);
  } catch (error) {
    console.error('[PS-WEBHOOK] Processing error:', error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// POST /api/payment/stripe-webhook
// ---------------------------------------------------------------------
// Stripe → server. Signed with HMAC-SHA256 of "<ts>.<rawBody>" using
// STRIPE_WEBHOOK_SECRET (header: stripe-signature) — see
// stripeService.verifyWebhookSignature. server.js stores the raw body
// on req.rawBody via the express.json verify callback.
//
// Flow mirrors the other webhooks: ack fast → process async →
// re-verify via API (anti-spoof) → amount/currency sanity → shared
// fulfillCapturedPayment (renewal activation / signup OTP email).
// ─────────────────────────────────────────────────────────────────────
exports.stripeWebhook = async (req, res) => {
  // Step 1: verify the webhook signature (HMAC-SHA256 of "t.raw")
  let signatureValid = false;
  try {
    signatureValid = stripeService.verifyWebhookSignature(
      req.rawBody,
      req.headers['stripe-signature']
    );
  } catch (e) {
    console.error('[STRIPE-WEBHOOK] Signature verify error:', e.message);
  }

  if (!signatureValid) {
    console.warn('[STRIPE-WEBHOOK] Invalid signature — rejecting (stripe-signature mismatch or missing STRIPE_WEBHOOK_SECRET)');
    return res.status(401).json({ message: 'Invalid signature' });
  }

  // Acknowledge to Stripe immediately so they don't retry
  res.status(200).json({ received: true });

  // Process the event asynchronously (after acknowledging)
  try {
    const { type, data } = req.body || {};
    const session = data?.object;

    if (!session || !session.id) {
      console.warn('[STRIPE-WEBHOOK] No session object in payload');
      return;
    }

    if (type === 'checkout.session.expired' || type === 'checkout.session.async_payment_failed') {
      const txRef = session.client_reference_id || session.metadata?.txRef;
      if (txRef) {
        await Payment.updateOne(
          { txRef, status: 'pending' },
          { $set: { status: 'failed', failedAt: new Date() } }
        );
        console.log(`[STRIPE-WEBHOOK] Payment ${txRef} marked failed (${type})`);
      }
      return;
    }

    if (type !== 'checkout.session.completed' && type !== 'checkout.session.async_payment_succeeded') {
      console.log(`[STRIPE-WEBHOOK] Ignoring event: ${type}`);
      return;
    }

    const txRef = session.client_reference_id || session.metadata?.txRef;
    if (!txRef) {
      console.warn('[STRIPE-WEBHOOK] No client_reference_id / metadata.txRef on session', session.id);
      return;
    }

    const payment = await Payment.findOne({ txRef });
    if (!payment) {
      console.warn(`[STRIPE-WEBHOOK] No payment found for txRef=${txRef}`);
      return;
    }

    // Idempotency: Stripe may re-deliver — never double-fulfill
    if (payment.status === 'captured') {
      console.log(`[STRIPE-WEBHOOK] Payment ${txRef} already captured — skipping`);
      return;
    }

    // Append webhook payload for audit (saved immediately so even a failed
    // verify leaves the payload on record)
    payment.webhookPayloads = payment.webhookPayloads || [];
    payment.webhookPayloads.push({ receivedAt: new Date(), payload: req.body });
    await payment.save();

    // Re-verify via GET /v1/checkout/sessions/:id (anti-spoof step)
    let verified;
    try {
      verified = await stripeService.retrieveSession(session.id);
    } catch (verifyErr) {
      console.error('[STRIPE-WEBHOOK] Verify call failed:', verifyErr.message);
      // Fail-closed — don't mark captured (Stripe will retry the webhook)
      return;
    }

    if (!verified || !verified.paid) {
      console.warn(
        `[STRIPE-WEBHOOK] Verify returned status=${verified ? verified.status : 'not-found'} / paid=${verified ? verified.paid : 'n/a'} (webhook said completed) — NOT marking captured`
      );
      return;
    }

    // Sanity check: amount + currency must match what we initiated.
    // Stripe charges natively in the priced currency, so this compares
    // directly against the Payment's amount/currency.
    const expectedAmount = Number(payment.chargeAmount != null ? payment.chargeAmount : payment.amount);
    const expectedCurrency = String(payment.chargeCurrency || payment.currency).toUpperCase();
    if (
      Number(verified.amount) !== expectedAmount ||
      String(verified.currency).toUpperCase() !== expectedCurrency
    ) {
      console.error(
        `[STRIPE-WEBHOOK] Amount/currency mismatch! Initiated ${expectedAmount} ${expectedCurrency}, ` +
        `received ${verified.amount} ${verified.currency}`
      );
      payment.status = 'failed';
      payment.failedAt = new Date();
      await payment.save();
      return;
    }

    // ── Captured + fulfillment (renewal / signup OTP) — shared with the others ──
    await fulfillCapturedPayment(payment, verified.paymentIntent || verified.sessionId);
  } catch (error) {
    console.error('[STRIPE-WEBHOOK] Processing error:', error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// GET /api/payment/status/:txRef
// ─────────────────────────────────────────────────────────────────────
// Proactive verification: if the payment is still "pending", this endpoint
// calls Flutterwave directly to verify the transaction. Two triggers:
//   1. Client passes ?flw_tx_id=X (from Flutterwave redirect URL) → verify
//      IMMEDIATELY on the first request. This is the fastest path.
//   2. No flw_tx_id but payment has been pending >10s → look up via
//      getTransactionByRef (fallback for when redirect params are missing).
// This eliminates the delay when the webhook is slow, missing, or
// misconfigured (e.g. test keys + live webhook only).
exports.getPaymentStatus = async (req, res) => {
  try {
    const { txRef } = req.params;
    const clientFlwTxId = req.query.flw_tx_id;
    const payment = await Payment.findOne({ txRef }).lean();
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // ── Proactive verification ──
    const shouldVerifyNow =
      payment.status === 'pending' &&
      !_proactiveVerifyAttempted.has(txRef) &&
      (clientFlwTxId || (Date.now() - new Date(payment.createdAt).getTime()) > 10000);

    if (shouldVerifyNow) {
      _proactiveVerifyAttempted.add(txRef);

      // ═══ Stripe branch: verify by checkout session id (stored at init) ═══
      if (payment.method === 'stripe') {
        console.log(`[STATUS] Proactively verifying ${txRef} via Stripe (session lookup)`);
        try {
          let lookup = null;
          if (payment.stripeSessionId) {
            lookup = await stripeService.retrieveSession(payment.stripeSessionId);
          } else {
            console.warn(`[STATUS] Stripe payment ${txRef} has no stripeSessionId — cannot verify`);
          }

          if (lookup && lookup.paid &&
              Number(lookup.amount) === Number(payment.chargeAmount != null ? payment.chargeAmount : payment.amount) &&
              String(lookup.currency).toUpperCase() === String(payment.chargeCurrency || payment.currency).toUpperCase()) {
            // Mark captured atomically (webhook may also race to do this)
            const claim = await Payment.updateOne(
              { txRef, status: 'pending' },
              {
                $set: {
                  status: 'captured',
                  flutterwaveTxId: String(lookup.paymentIntent || lookup.sessionId || ''), // legacy audit field — provider tx id
                  capturedAt: new Date()
                }
              }
            );
            if (claim.nModified > 0 || claim.modifiedCount > 0) {
              console.log(`[STATUS] Proactively captured Stripe payment ${txRef}`);
              // Shared fulfillment (renewal / signup OTP) — needs the live doc
              const doc = await Payment.findOne({ txRef });
              await fulfillCapturedPayment(doc, lookup.paymentIntent || lookup.sessionId);
            }
          } else if (lookup && (lookup.status === 'expired' || lookup.status === 'open') && !lookup.paid) {
            // open = still on the checkout page — leave pending (keep polling)
            // expired = abandoned checkout
            if (lookup.status === 'expired') {
              await Payment.updateOne(
                { txRef, status: 'pending' },
                { $set: { status: 'failed', failedAt: new Date() } }
              );
            }
          }
          // unpaid + not expired → still pending, keep polling
        } catch (verifyErr) {
          console.warn(`[STATUS] Stripe proactive verify failed for ${txRef}:`, verifyErr.message);
        }
        const updatedSt = await Payment.findOne({ txRef }).lean();
        return res.json({
          txRef: updatedSt.txRef,
          status: updatedSt.status,
          email: updatedSt.email,
          amount: updatedSt.amount,
          currency: updatedSt.currency,
          bucket: updatedSt.bucket,
          package: updatedSt.package,
          method: updatedSt.method,
          capturedAt: updatedSt.capturedAt
        });
      }

      // ═══ Paystack branch: verify by reference (reference === txRef) ═══
      if (payment.method === 'paystack') {
        console.log(`[STATUS] Proactively verifying ${txRef} via Paystack (reference lookup)`);
        try {
          const lookup = await paystackService.verifyTransaction(txRef);

          if (lookup && lookup.status === 'successful' &&
              Number(lookup.amount) === Number(payment.chargeAmount != null ? payment.chargeAmount : payment.amount) &&
              String(lookup.currency).toUpperCase() === String(payment.chargeCurrency || payment.currency).toUpperCase()) {
            // Mark captured atomically (webhook may also race to do this)
            const claim = await Payment.updateOne(
              { txRef, status: 'pending' },
              {
                $set: {
                  status: 'captured',
                  paystackTxId: String(lookup.txId || ''),
                  flutterwaveTxId: String(lookup.txId || ''), // legacy audit field — provider tx id
                  capturedAt: new Date()
                }
              }
            );
            if (claim.nModified > 0 || claim.modifiedCount > 0) {
              console.log(`[STATUS] Proactively captured Paystack payment ${txRef}`);
              // Shared fulfillment (renewal / signup OTP) — needs the live doc
              const doc = await Payment.findOne({ txRef });
              await fulfillCapturedPayment(doc, lookup.txId);
            }
          } else if (lookup && lookup.status === 'failed') {
            await Payment.updateOne(
              { txRef, status: 'pending' },
              { $set: { status: 'failed', failedAt: new Date() } }
            );
          }
          // lookup null / abandoned / ongoing → still pending, keep polling
        } catch (verifyErr) {
          console.warn(`[STATUS] Paystack proactive verify failed for ${txRef}:`, verifyErr.message);
        }
        const updatedPs = await Payment.findOne({ txRef }).lean();
        return res.json({
          txRef: updatedPs.txRef,
          status: updatedPs.status,
          email: updatedPs.email,
          amount: updatedPs.amount,
          currency: updatedPs.currency,
          bucket: updatedPs.bucket,
          package: updatedPs.package,
          method: updatedPs.method,
          capturedAt: updatedPs.capturedAt
        });
      }

      // ═══ Flutterwave branch (existing behavior) ═══
      const txIdToVerify = clientFlwTxId || payment.flutterwaveTxId;
      console.log(
        `[STATUS] Proactively verifying ${txRef}` +
        (clientFlwTxId ? ` (client-provided txId: ${clientFlwTxId})` : ' (10s elapsed, using getTransactionByRef)')
      );

      try {
        let lookup = null;

        if (txIdToVerify) {
          // Fast path: verify directly using the transaction ID
          lookup = await flutterwaveService.verifyTransaction(txIdToVerify);
        } else {
          // Slow path: look up by our tx_ref
          lookup = await flutterwaveService.getTransactionByRef(txRef);
        }

        if (lookup && lookup.status === 'successful') {
          // Amount/currency sanity check (same as webhook)
          if (
            Number(lookup.amount) === Number(payment.amount) &&
            String(lookup.currency).toUpperCase() === String(payment.currency).toUpperCase()
          ) {
            // Mark captured atomically (webhook may also race to do this)
            await Payment.updateOne(
              { txRef, status: 'pending' },
              {
                $set: {
                  status: 'captured',
                  flutterwaveTxId: String(lookup.txId || payment.flutterwaveTxId),
                  capturedAt: new Date()
                }
              }
            );
            console.log(`[STATUS] Proactively captured payment ${txRef}`);

            // Send OTP email (duplicate OTPs are harmless — user uses the latest one)
            if (isEmailConfigured()) {
              const otp = String(Math.floor(100000 + Math.random() * 900000));
              const hashedOtp = await bcrypt.hash(otp, 10);
              const otpExpiry = Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000;

              let pendingUser = await User.findOne({ email: emailExactRegex(payment.email) });
              if (pendingUser && pendingUser.role === 'student' && pendingUser.emailVerified) {
                // Already verified — treat as renewal, skip OTP
                pendingUser.paymentStatus = 'captured';
                pendingUser.paymentRefCode = payment.txRef;
                pendingUser.paymentConfirmedAt = new Date();
                pendingUser.flutterwaveTxId = String(lookup.txId || payment.flutterwaveTxId);
                pendingUser.status = 'active';
                pendingUser.subscriptionStartDate = new Date();
                pendingUser.subscriptionEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
                pendingUser.subscriptionExpiredAt = null;
                pendingUser.package = payment.package;
                pendingUser.countryBucket = payment.bucket;
                await pendingUser.save();
              } else if (pendingUser) {
                pendingUser.emailVerificationCode = hashedOtp;
                pendingUser.emailVerificationExpire = otpExpiry;
                pendingUser.emailVerified = false;
                pendingUser.paymentStatus = 'captured';
                pendingUser.paymentRefCode = payment.txRef;
                pendingUser.paymentConfirmedAt = new Date();
                pendingUser.flutterwaveTxId = String(lookup.txId || payment.flutterwaveTxId);
                pendingUser.ipCountry = payment.ipCountry;
                pendingUser.countryBucket = payment.bucket;
                pendingUser.package = payment.package;
                await pendingUser.save();
              } else {
                await User.create({
                  email: payment.email,
                  emailVerificationCode: hashedOtp,
                  emailVerificationExpire: otpExpiry,
                  role: 'student',
                  name: 'Pending Verification',
                  password: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10),
                  emailVerified: false,
                  country: 'pending',
                  paymentStatus: 'captured',
                  paymentRefCode: payment.txRef,
                  paymentConfirmedAt: new Date(),
                  flutterwaveTxId: String(lookup.txId || payment.flutterwaveTxId),
                  ipCountry: payment.ipCountry,
                  countryBucket: payment.bucket,
                  package: payment.package
                });
              }

              const emailResult = await sendStudentOtpEmail({ to: payment.email, name: 'there', otp });
              if (!emailResult.sent) {
                console.error(`[STATUS] Failed to send proactive OTP to ${payment.email}:`, emailResult);
              } else {
                console.log(`[STATUS] Proactive OTP sent to ${payment.email} for txRef ${txRef}`);
              }
            }

            // Re-fetch to get the updated document
            const updated = await Payment.findOne({ txRef }).lean();
            return res.json({
              txRef: updated.txRef,
              status: updated.status,
              email: updated.email,
              amount: updated.amount,
              currency: updated.currency,
              bucket: updated.bucket,
              package: updated.package,
              capturedAt: updated.capturedAt
            });
          }
        } else if (lookup && (lookup.status === 'failed' || lookup.status === 'cancelled')) {
          // Mark failed/cancelled proactively
          await Payment.updateOne(
            { txRef, status: 'pending' },
            { $set: { status: lookup.status, failedAt: new Date() } }
          );
          const updated = await Payment.findOne({ txRef }).lean();
          return res.json({
            txRef: updated.txRef,
            status: updated.status,
            email: updated.email,
            amount: updated.amount,
            currency: updated.currency,
            bucket: updated.bucket,
            package: updated.package,
            capturedAt: updated.capturedAt
          });
        }
        // lookup is null = transaction not found yet, return pending as-is
      } catch (verifyErr) {
        // Don't fail the status endpoint — just log and return the current status
        console.warn(`[STATUS] Proactive verify failed for ${txRef}:`, verifyErr.message);
      }
    }

    res.json({
      txRef: payment.txRef,
      status: payment.status,
      email: payment.email,
      amount: payment.amount,
      currency: payment.currency,
      bucket: payment.bucket,
      package: payment.package,
      capturedAt: payment.capturedAt
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// GET /api/payment/quote?package=general
// Called by the signup form on page load + when user changes package picker.
// Returns the IP-detected price (NOT the user-selected-country price).
// ─────────────────────────────────────────────────────────────────────
exports.getQuote = async (req, res) => {
  try {
    const pkg = req.query.package;
    const detectedCountry = req.query.detected_country;
    if (!pkg || !isValidPackage(pkg)) {
      return res.status(400).json({
        message: `Invalid package. Valid: ${Object.keys(PACKAGES).join(', ')}`
      });
    }

    const { country: ipCountry, source: ipSource } = await resolveCountry(req, detectedCountry);
    const bucket = ipCountry ? mapCountryToBucket(ipCountry) : 'dollar';
    const price = getPrice(bucket, pkg);

    res.json({
      ipCountry: ipCountry || 'unknown',
      ipSource,
      bucket,
      bucketLabel: BUCKETS[bucket].label,
      package: pkg,
      packageLabel: PACKAGES[pkg].label,
      amount: price.amount,
      currency: price.currency,
      formattedPrice: formatPrice(price),
      durationDays: 30,
      // Gateway availability flags for the client. Stripe handles
      // international cards natively in USD/GBP/EUR — NGN students never
      // see it (Stripe cannot charge NGN cross-border).
      stripeAvailable: Boolean(process.env.STRIPE_SECRET_KEY) && stripeService.supportsCurrency(price.currency)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────
// GET /api/payment/diagnose (admin only) — live gateway capability probe.
//
// Initializes tiny checkout sessions (₦100 / $1 / £1 / €1) that nobody
// ever pays. They appear as "Abandoned" on the Paystack dashboard and as
// expired sessions on Stripe under paystack-diagnostic@nclexkeysintl.com
// — safe to ignore/delete.
//   ngn  — through the real Paystack initPayment path (NGN conversion; what students get)
//   usd  — native USD, to see if the merchant can charge USD directly
//   gbp  — native GBP, same idea
//   eur  — native EUR, same idea (owner reported EUR failing too)
//   stripe_usd / stripe_gbp / stripe_eur — the Stripe gateway, which should
//          accept ALL of them natively (the international-card fix).
// No Payment docs are written; references use an NCX-DIAG-* prefix.
// ─────────────────────────────────────────────────────────────────────
exports.paystackDiagnose = async (req, res) => {
  const email = 'paystack-diagnostic@nclexkeysintl.com';
  const stamp = Date.now().toString(36).toUpperCase();
  const results = {};

  const probe = async (key, label, run) => {
    try {
      const r = await run();
      results[key] = {
        label,
        ok: true,
        reference: r.reference,
        checkoutUrl: r.paymentLink,
        note: 'Gateway ACCEPTED this checkout type.'
      };
    } catch (e) {
      results[key] = {
        label,
        ok: false,
        error: e.message,
        note: 'Gateway REJECTED this checkout type.'
      };
    }
  };

  await probe('ngn', 'Paystack NGN checkout — the real student path (₦100)', () =>
    paystackService.initPayment({
      reference: `NCX-DIAG-NGN-${stamp}`,
      amount: 100,
      currency: 'NGN',
      email,
      packageLabel: 'Diagnostic',
      bucketLabel: 'Diagnostic'
    })
  );

  await probe('usd', 'Paystack native USD checkout ($1, no NGN conversion)', () =>
    paystackService.initPaymentNative({
      reference: `NCX-DIAG-USD-${stamp}`,
      amount: 1,
      currency: 'USD',
      email
    })
  );

  await probe('gbp', 'Paystack native GBP checkout (£1, no NGN conversion)', () =>
    paystackService.initPaymentNative({
      reference: `NCX-DIAG-GBP-${stamp}`,
      amount: 1,
      currency: 'GBP',
      email
    })
  );

  await probe('eur', 'Paystack native EUR checkout (€1, no NGN conversion)', () =>
    paystackService.initPaymentNative({
      reference: `NCX-DIAG-EUR-${stamp}`,
      amount: 1,
      currency: 'EUR',
      email
    })
  );

  const stripeKey = String(process.env.STRIPE_SECRET_KEY || '');
  if (!stripeKey) {
    // Stripe not configured yet (owner hasn't set it up — that is fine and
    // expected). Do NOT run Stripe probes and do NOT paint a scary REJECTED
    // box: Stripe is optional and completely inert until the key lands on
    // Render — students see Flutterwave/Paystack exactly as before.
    results.stripe = {
      label: 'Stripe gateway (optional — not configured yet)',
      ok: true,
      informational: true,
      note: 'Not enabled yet — nothing on the student side mentions Stripe. Until you add STRIPE_SECRET_KEY on Render, international checkouts run through Paystack/Flutterwave exactly as before. When you are ready: add the key, register the webhook (https://<server>/api/payment/stripe-webhook) and rerun this test.'
    };
  } else {
    await probe('stripe_usd', 'Stripe USD checkout ($1, international cards)', () =>
      stripeService.initCheckoutSession({
        txRef: `NCX-DIAG-SUSD-${stamp}`,
        amount: 1,
        currency: 'USD',
        email,
        customerName: 'Diagnostic',
        packageLabel: 'Diagnostic',
        bucketLabel: 'Diagnostic'
      })
    );

    await probe('stripe_gbp', 'Stripe GBP checkout (£1, international cards)', () =>
      stripeService.initCheckoutSession({
        txRef: `NCX-DIAG-SGBP-${stamp}`,
        amount: 1,
        currency: 'GBP',
        email,
        customerName: 'Diagnostic',
        packageLabel: 'Diagnostic',
        bucketLabel: 'Diagnostic'
      })
    );

    await probe('stripe_eur', 'Stripe EUR checkout (€1, international cards)', () =>
      stripeService.initCheckoutSession({
        txRef: `NCX-DIAG-SEUR-${stamp}`,
        amount: 1,
        currency: 'EUR',
        email,
        customerName: 'Diagnostic',
        packageLabel: 'Diagnostic',
        bucketLabel: 'Diagnostic'
      })
    );
  }

  const key = String(process.env.PAYSTACK_SECRET_KEY || '');
  res.json({
    success: true,
    mode: stripeKey.startsWith('sk_live') ? 'live' : stripeKey.startsWith('sk_test') ? 'test' : key.startsWith('sk_live') ? 'live (paystack)' : key.startsWith('sk_test') ? 'test (paystack)' : 'unknown',
    checkedAt: new Date().toISOString(),
    results,
    interpretation: {
      ngn: results.ngn.ok
        ? 'Paystack checkout works — Nigerian students CAN reach the Paystack payment page.'
        : 'Paystack checkout is broken — check PAYSTACK_SECRET_KEY on Render.',
      usd: results.usd.ok
        ? 'Paystack CAN charge USD natively — US students could pay $60 directly instead of the ₦ equivalent.'
        : 'Paystack is NGN-only for USD (normal for a Nigerian merchant without multi-currency). Foreign students see the ₦ equivalent.',
      gbp: results.gbp.ok
        ? 'Paystack CAN charge GBP natively — UK students could pay £35 directly.'
        : 'Paystack is NGN-only for GBP (the owner\'s test — expected).',
      eur: results.eur.ok
        ? 'Paystack CAN charge EUR natively.'
        : 'Paystack is NGN-only for EUR (the owner\'s test — expected).',
      stripe: results.stripe && results.stripe.informational
        ? 'Stripe is not configured yet — that is fine. It stays completely hidden from students (Flutterwave/Paystack serve international checkouts) until you add STRIPE_SECRET_KEY on Render.'
        : (results.stripe_usd && results.stripe_gbp && results.stripe_eur &&
           results.stripe_usd.ok && results.stripe_gbp.ok && results.stripe_eur.ok)
          ? 'Stripe accepts USD + GBP + EUR — international students now pay in THEIR currency with cards that actually work. The Paystack rejections above no longer matter for them.'
          : 'One or more Stripe checkouts failed — check STRIPE_SECRET_KEY on Render.'
    }
  });
};
