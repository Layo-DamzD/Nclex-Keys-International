const mongoose = require('mongoose');

/*
 * READ-ONLY mirror of the Telegram bot's TelegramLink collection
 * ("telegramlinks"). The BOT owns this data (it writes it when students
 * connect); the API server only READS it to tell the student dashboard
 * whether their Telegram account is already connected, so the dashboard
 * button can switch from "Join Our Telegram Group" to
 * "View Our Telegram Group".
 */
const telegramLinkSchema = new mongoose.Schema({
  telegramUserId: { type: Number },
  telegramUsername: { type: String, default: null },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  email: { type: String, lowercase: true },
  name: { type: String, default: '' },
  wasRemoved: { type: Boolean, default: false },
  removedAt: { type: Date, default: null },
  linkedAt: { type: Date, default: null },
  lastSyncAt: { type: Date, default: null },
}, { collection: 'telegramlinks', strict: false });

module.exports = mongoose.model('TelegramLink', telegramLinkSchema);
