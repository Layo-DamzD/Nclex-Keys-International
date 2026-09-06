const mongoose = require('mongoose');

const telegramLinkSchema = new mongoose.Schema({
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
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
  },
  name: {
    type: String,
    default: '',
  },
  wasRemoved: {
    type: Boolean,
    default: false,
  },
  removedAt: {
    type: Date,
    default: null,
  },
  linkedAt: {
    type: Date,
    default: Date.now,
  },
  lastSyncAt: {
    type: Date,
    default: null,
  },
  // Last time we DM'd a "your subscription expires soon, renew" nudge —
  // throttles renewal reminders to at most one per student per day.
  lastRenewNudgeAt: {
    type: Date,
    default: null,
  },
});

module.exports = mongoose.model('TelegramLink', telegramLinkSchema);