const mongoose = require('mongoose');

/*
 * One-time, short-lived tokens for connecting a student's account to the
 * Telegram group WITHOUT typing any email.
 *
 * Flow: Student (logged into the website) taps "Join Telegram Group" in the
 * dashboard → server issues a token → website opens
 * https://t.me/<bot>?start=tk_<token> → the bot receives /start tk_<token>,
 * verifies the token against this same collection (bot shares the DB),
 * and links the account automatically.
 */
const telegramLinkTokenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  token: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  used: {
    type: Boolean,
    default: false,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: '2h', // Mongo TTL — auto-cleanup of stale tokens
  },
});

module.exports = mongoose.model('TelegramLinkToken', telegramLinkTokenSchema, 'telegramlinktokens');
