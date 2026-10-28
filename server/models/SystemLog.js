const mongoose = require('mongoose');

const systemLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: String,
  details: String,
  ip: String,
  userAgent: String,
  level: { type: String, enum: ['info', 'warning', 'error'], default: 'info' },
  // ── Face verification logging (added 2026-08-13) ──
  // category='face_verify' marks entries emitted by the face verification flow.
  // eventType is one of:
  //   'face_signup_captured'         — student enrolled descriptor at signup
  //   'face_login_challenge'         — login endpoint returned requiresFaceVerification=true
  //   'face_verify_success'          — new-device face verify matched, device trusted
  //   'face_verify_failed'           — new-device face verify mismatch (per attempt)
  //   'face_lockout_email_sent'      — 3 failed attempts → lockout email sent
  // category='general' (default) is used by the generic Logger middleware for all other requests.
  category: { type: String, default: 'general' },
  eventType: { type: String, default: null },
  createdAt: { type: Date, default: Date.now, expires: '7d' }
});

module.exports = mongoose.model('SystemLog', systemLogSchema);
