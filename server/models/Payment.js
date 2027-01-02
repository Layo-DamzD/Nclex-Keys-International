/**
 * Payment model — tracks every Flutterwave payment initiated from the
 * student signup flow.
 *
 * Lifecycle:
 *   pending    → user clicked "Pay with Flutterwave", we created a Payment
 *                record and called Flutterwave's /payments endpoint
 *   captured    → Flutterwave webhook fired + we verified the tx via
 *                /transactions/:id/verify → marked captured + sent OTP email
 *   failed      → user cancelled, card declined, or signature mismatch
 *   cancelled   → user explicitly cancelled on Flutterwave's checkout page
 *   refunded    → admin issued a refund via Flutterwave dashboard
 *
 * One Payment = one signup attempt. Multiple Payment records may exist for
 * the same email (e.g. user failed first, retried) — only the most recent
 * `captured` Payment gates OTP / account creation.
 */

const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  // NCX-XXXXXX — 6-char base32 reference code generated server-side
  txRef: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true
  },

  // User's email at signup time. Must match the email used to verify OTP
  // and create the account.
  email: {
    type: String,
    required: true,
    index: true,
    lowercase: true,
    trim: true
  },

  // Package selected by the user at signup
  package: {
    type: String,
    enum: ['general', 'general_plus_one'],
    required: true
  },

  // Bucket resolved from IP (e.g. "dollar", "nigeria", "other_africa", "europe")
  bucket: {
    type: String,
    enum: ['nigeria', 'other_africa', 'europe', 'dollar'],
    required: true
  },

  // Price charged (driven by bucket + package, NEVER by user-selected country)
  amount:   { type: Number, required: true },
  currency: {
  // GBP is the ACTIVE Europe-tier currency (EUR kept for historical records
  // from a brief EUR switch)
    type: String,
    enum: ['NGN', 'USD', 'GBP', 'EUR'],
    required: true
  },

  // IP geolocation at signup time (audit + fraud detection)
  ipCountry: { type: String, default: null },    // ISO alpha-2 from CF-IPCountry (e.g. "US")
  ipBucket:  { type: String, default: null },    // derived — should always equal `bucket`
  ipAddress: { type: String, default: null },    // raw client IP

  // Flutterwave-side data
  flutterwaveTxId:        { type: String, default: null, index: true },
  flutterwavePaymentLink: { type: String, default: null },

  // Payment gateway used for THIS transaction ("flutterwave" | "paystack" | "stripe").
  // Paystack was added because Flutterwave declines US-issued cards.
  // Stripe was added because BOTH of them failed international cards and
  // native GBP/EUR (owner's test) — Stripe accepts global Visa/Mastercard and
  // charges natively in USD/GBP/EUR with real currency display.
  method: {
    type: String,
    enum: ['flutterwave', 'paystack', 'stripe'],
    default: 'flutterwave',
    index: true
  },

  // Paystack-side data (method === 'paystack')
  paystackAuthUrl: { type: String, default: null },  // hosted-checkout URL
  paystackTxId:    { type: String, default: null, index: true },  // Paystack numeric tx id

  // What Paystack was ACTUALLY asked to charge. Native USD/GBP when the
  // merchant supports it (student sees their own price), otherwise the NGN
  // equivalent. Webhook + status verification compare against these when
  // present; legacy records (null) fall back to amount/currency.
  chargeAmount:   { type: Number, default: null },
  chargeCurrency: { type: String, enum: ['NGN', 'USD', 'GBP', 'EUR'], default: null },

  // Stripe-side data (method === 'stripe'). Stripe always charges the priced
  // currency natively (USD/GBP/EUR), so chargeAmount/chargeCurrency above are
  // set to the priced amount/currency at init.
  stripeSessionId: { type: String, default: null, index: true }, // cs_... checkout session

  // Lifecycle
  status: {
    type: String,
    enum: ['pending', 'captured', 'failed', 'cancelled', 'refunded'],
    default: 'pending',
    index: true
  },

  // User linkage — set when OTP is verified + account is created
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  // Timestamps
  initiatedAt: { type: Date, default: Date.now },
  capturedAt:  { type: Date, default: null },
  failedAt:    { type: Date, default: null },

  // Raw webhook payloads for audit (newest first)
  webhookPayloads: [{
    receivedAt: { type: Date, default: Date.now },
    payload: { type: mongoose.Schema.Types.Mixed }
  }]
}, { timestamps: true });

// Compound indexes for common queries
paymentSchema.index({ email: 1, status: 1 });
paymentSchema.index({ txRef: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
