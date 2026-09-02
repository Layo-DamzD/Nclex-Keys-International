/*
 * Lightweight User model for the Telegram bot.
 * Reads from the same 'users' collection as the main app
 * but omits bcrypt hooks (bot never writes passwords).
 */
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin', 'superadmin', 'pending_verification'] },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
 subscriptionEndDate: { type: Date, default: null },
 subscriptionExpiredAt: { type: Date, default: null },
  program: { type: String, enum: ['NCLEX-RN', 'NCLEX-PN'] },
}, { strict: false }); // strict:false so extra fields don't break queries

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
