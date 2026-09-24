const mongoose = require('mongoose');

/**
 * Task 31 — durable record of admin-notification emails that failed to send.
 *
 * Why: all fire-and-forget email calls in authController resolved
 * `{ sent: false, reason }` instead of throwing, so the controllers' `.catch()`
 * never fired and failures were 100% invisible (no log, no retry, no trace).
 * This model makes every failed send queryable + resolvable.
 */
const emailFailureLogSchema = new mongoose.Schema(
  {
    kind: { type: String, required: true, index: true }, // e.g. 'new_student_signup', 'student_welcome'
    to: { type: String, default: '' },
    subject: { type: String, default: '' },
    reason: { type: String, default: '' }, // categorizeSmtpError reason / 'not_configured' / 'transporter_unavailable' / 'exception'
    hint: { type: String, default: '' },
    error: { type: String, default: '' },
    payload: { type: Object, default: {} }, // exact args needed to resend (to, studentName, txRef, ...)
    attempts: { type: Number, default: 1 },
    resolved: { type: Boolean, default: false, index: true },
    resolvedAt: { type: Date, default: null },
    lastAttemptAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmailFailureLog', emailFailureLogSchema);
