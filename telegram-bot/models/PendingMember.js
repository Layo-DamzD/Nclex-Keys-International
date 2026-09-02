const mongoose = require('mongoose');

/*
 * Tracks students who joined the Telegram group but haven't linked their
 * NCLEX Keys account yet (via /link). Persisted in MongoDB so the 24-hour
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
});

module.exports = mongoose.model('PendingMember', pendingMemberSchema);
