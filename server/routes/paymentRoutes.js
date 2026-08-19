const express = require('express');
const router = express.Router();
const {
  initPayment,
  flutterwaveWebhook,
  getPaymentStatus,
  getQuote
} = require('../controllers/paymentController');

// Init payment — called by signup form when user clicks "Pay with Flutterwave"
router.post('/init', initPayment);

// Flutterwave webhook — called by Flutterwave after payment completes
// NOTE: this endpoint is registered BEFORE express.json() in server.js so
// we get the raw body. However, since we use simple string comparison
// (not HMAC), express.json() is fine. Just make sure the verif-hash header
// is preserved.
router.post('/flutterwave-webhook', flutterwaveWebhook);

// Get payment status — polled by /signup/verify page after Flutterwave redirect
router.get('/status/:txRef', getPaymentStatus);

// Get IP-detected quote — called by signup form on page load + when package changes
router.get('/quote', getQuote);

module.exports = router;
