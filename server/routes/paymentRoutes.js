const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  initPayment,
  initRenewalPayment,
  flutterwaveWebhook,
  paystackWebhook,
  stripeWebhook,
  getPaymentStatus,
  getQuote,
  debugIp,
  health,
  paystackDiagnose
} = require('../controllers/paymentController');

// ── Aggressive no-cache headers for ALL /api/payment/* responses ──
// Prevents Vercel edge + browser from caching stale pricing/payment-status
// responses (which would cause the user to see an old price after we deploy fixes).
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Health check — visit /api/payment/health to verify all env vars are set
router.get('/health', health);

// Init payment — called by signup form when user clicks "Pay with Flutterwave"
router.post('/init', initPayment);

// Init renewal payment — called by /renew page for existing students
router.post('/renew', initRenewalPayment);

// Flutterwave webhook — called by Flutterwave after payment completes
router.post('/flutterwave-webhook', flutterwaveWebhook);

// Paystack webhook — called by Paystack after payment completes.
// Signature = HMAC-SHA512 of the RAW body with PAYSTACK_SECRET_KEY
// (server.js keeps the raw body on req.rawBody via the json verify callback).
// Set this URL in the Paystack dashboard: https://<server>/api/payment/paystack-webhook
router.post('/paystack-webhook', paystackWebhook);

// Stripe webhook — called by Stripe after a checkout session completes.
// Signature = HMAC-SHA256 of "<ts>.<raw body>" with STRIPE_WEBHOOK_SECRET
// (server.js keeps the raw body on req.rawBody via the json verify callback).
// Set this URL in the Stripe dashboard → Developers → Webhooks:
//   https://<server>/api/payment/stripe-webhook
// Events: checkout.session.completed (+ async_payment_succeeded / expired /
// async_payment_failed).
router.post('/stripe-webhook', stripeWebhook);

// Get payment status — polled by /signup/verify page after Flutterwave redirect
router.get('/status/:txRef', getPaymentStatus);

// Get IP-detected quote — called by signup form on page load + when package changes
router.get('/quote', getQuote);

// DEBUG endpoint — visit /api/payment/debug-ip in browser to see all IP headers + resolved country
router.get('/debug-ip', debugIp);

// Admin diagnostic — live probe of what the gateways accept
// (Paystack NGN student path + native USD/GBP/EUR, and Stripe USD/GBP/EUR).
// Creates tiny unpaid checkouts.
router.get('/diagnose', protect, adminOnly, paystackDiagnose);

module.exports = router;
