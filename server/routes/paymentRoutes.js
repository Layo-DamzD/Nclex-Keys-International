const express = require('express');
const router = express.Router();
const {
  initPayment,
  initRenewalPayment,
  flutterwaveWebhook,
  getPaymentStatus,
  getQuote,
  debugIp,
  health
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

// Get payment status — polled by /signup/verify page after Flutterwave redirect
router.get('/status/:txRef', getPaymentStatus);

// Get IP-detected quote — called by signup form on page load + when package changes
router.get('/quote', getQuote);

// DEBUG endpoint — visit /api/payment/debug-ip in browser to see all IP headers + resolved country
router.get('/debug-ip', debugIp);

module.exports = router;
