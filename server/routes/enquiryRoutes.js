const express = require('express');
const router = express.Router();
const { createEnquiry } = require('../controllers/enquiryController');

// ── No-cache for all /api/enquiries/* responses (same as /api/payment) ──
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  next();
});

// Create a WhatsApp enquiry — locks the SERVER-verified country/bucket/price
// into a unique Enquiry ID (NK-YYYYMMDD-NNN) before the prefilled WhatsApp
// message opens. Public endpoint (pre-signup), rate-limited in the controller.
router.post('/', createEnquiry);

module.exports = router;
