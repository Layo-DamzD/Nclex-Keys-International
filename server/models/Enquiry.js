/**
 * Enquiry — pre-signup WhatsApp enquiry verification records.
 * ----------------------------------------------------------------
 * When a prospective student clicks "Ask on WhatsApp" on the pricing
 * step (signup or renewal), the server generates a unique Enquiry ID
 * (NK-YYYYMMDD-NNN), locks in the SERVER-verified details (IP-detected
 * country, bucket, package, price) and returns them for the prefilled
 * WhatsApp message.
 *
 * Anti-fraud purpose: WhatsApp prefilled messages can be edited by the
 * sender. If a student changes the country or price in the message, the
 * admin can look up the original locked details via the Enquiry ID in
 * the admin dashboard (Enquiries section).
 *
 * Privacy: the raw IP is NEVER stored — only a salted SHA-256 hash
 * (ipHash) for rate-limiting and anomaly checks. No name/email is
 * collected at this stage (the student hasn't signed up yet).
 */

const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema({
  // NK-YYYYMMDD-NNN — generated server-side, unique
  enquiryId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  // Where the CTA was clicked: 'signup' | 'renewal'
  channel: {
    type: String,
    enum: ['signup', 'renewal'],
    default: 'signup'
  },
  // Package the student was viewing (server-validated key + label)
  package: { type: String, required: true },
  packageLabel: { type: String, required: true },
  // Server-resolved pricing bucket + human label
  bucket: { type: String, required: true },
  bucketLabel: { type: String, required: true },
  // IP-detected country (ISO 3166-1 alpha-2, e.g. "GB") — server-resolved,
  // never taken from the client dropdown. null = detection failed.
  country: { type: String, default: null },
  // How the country was detected: 'vercel-edge-cf' | 'client-ipinfo' |
  // 'cf-ipcountry' | 'ipinfo' | 'cache' | 'none'/'all_failed'
  countrySource: { type: String, default: 'none' },
  // Locked price at enquiry time
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  formattedPrice: { type: String, required: true },
  // Admin workflow: open → contacted → converted / expired
  status: {
    type: String,
    enum: ['open', 'contacted', 'converted', 'expired'],
    default: 'open',
    index: true
  },
  notes: { type: String, default: '' },
  // Salted SHA-256 hash of the IP (first 16 hex chars) — raw IP never stored
  ipHash: { type: String, default: '' }
}, { timestamps: true });

enquirySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
