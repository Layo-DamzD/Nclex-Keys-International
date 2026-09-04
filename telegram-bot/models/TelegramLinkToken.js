const mongoose = require('mongoose');

/*
 * Lightweight mirror of the server's TelegramLinkToken model.
 * The bot shares the same MongoDB database as the main app, so it can read
 * one-time tokens created by the website ("Join Telegram Group" button) and
 * link accounts WITHOUT the student typing any email.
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
  },
}, { collection: 'telegramlinktokens' }); // must match the server's collection

module.exports = mongoose.model('TelegramLinkToken', telegramLinkTokenSchema);
