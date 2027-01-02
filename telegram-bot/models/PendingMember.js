const mongoose = require('mongoose');

/*
 * Tracks students who joined the Telegram group but haven't linked their
 * Nursing Exam Keys account yet (via the dashboard connect button or /link).
 * Persisted in MongoDB so the tracker SURVIVES bot restarts. Since the
 * owner's no-kick order this list is INFORMATION ONLY — nobody is ever
 * removed for being on it; it exists so the admin can see who hasn't
 * connected (/pending) and so the pinned arrival announcement can auto-unpin
 * once everyone tracked has connected.
 */
const pendingMemberSchema = new mongoose.Schema({
  telegramUserId: {
    type: Number,
    required: true,
    unique: true,
    index: true,
  },
  telegramUsername: {
    type: String,
    default: null,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
  warned: {
    type: Boolean,
    default: false,
  },
  firstName: {
    type: String,
    default: null,
  },
  // ── Persistent connect-reminder bookkeeping ──
  // reminderCount drives the cadence (reminder #N fires at (N+1) ×
  // REMINDER_EVERY_HOURS). groupReminderMessageId remembers the targeted
  // group nudge we posted for this user so the NEXT reminder replaces it
  // (delete + repost) and linking removes it entirely.
  reminderCount: {
    type: Number,
    default: 0,
  },
  lastRemindedAt: {
    type: Date,
    default: null,
  },
  groupReminderMessageId: {
    type: Number,
    default: null,
  },
});

module.exports = mongoose.model('PendingMember', pendingMemberSchema);
