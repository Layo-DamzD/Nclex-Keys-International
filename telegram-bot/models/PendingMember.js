const mongoose = require('mongoose');

/*
 * Tracks students who joined the Telegram group but haven't linked their
 * Nursing Exam Keys account yet (via /link). Persisted in MongoDB so the 24-hour
 * link deadline SURVIVES bot restarts (the old in-memory Map was wiped on
 * every deploy/restart, so nobody ever got warned or kicked).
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
