/**
 * server/models/TelegramLink.js
 *
 * MINIMAL server-side schema for the telegramlinks collection.
 *
 * Why this exists: the telegram-bot has its OWN TelegramLink model bound to
 * its own mongoose v7 instance. The server can't use that model because the
 * bot's mongoose isn't connected from the server process.
 *
 * Previously the server queried the telegramlinks collection via the native
 * MongoDB driver (mongoose.connection.db.collection(...)). But on Vercel
 * serverless cold starts, mongoose.connection.db can be null until the
 * connection is established — the native driver doesn't buffer, so the query
 * throws TypeError "Cannot read properties of null (reading 'collection')".
 *
 * Using a proper Mongoose model gives us automatic buffering — the query
 * waits for the connection to be ready before executing. This is the same
 * pattern used by every other model in the server (User, Test, etc.).
 *
 * The schema only declares the fields the server needs to query by. The full
 * document in MongoDB has more fields (set by the telegram-bot) — those are
 * simply ignored by this schema (strictQuery is off by default in mongoose 7+).
 */
const mongoose = require('mongoose');

const telegramLinkSchema = new mongoose.Schema({
  telegramUserId: { type: Number, required: true, unique: true, index: true },
  telegramUsername: { type: String, default: null },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  email: { type: String, lowercase: true },
  name: { type: String, default: '' },
  wasRemoved: { type: Boolean, default: false },
  removedAt: { type: Date, default: null },
  linkedAt: { type: Date, default: Date.now },
  lastSyncAt: { type: Date, default: null },
  lastRenewNudgeAt: { type: Date, default: null },
}, {
  collection: 'telegramlinks',
  // Don't enforce strict schema — the telegram-bot writes additional fields
  // we don't declare here. Mongoose should ignore unknown fields on read.
  strict: false,
});

module.exports = mongoose.model('TelegramLink', telegramLinkSchema);
