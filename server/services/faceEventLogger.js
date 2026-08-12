/**
 * Face event logger — emits semantic SystemLog entries for the face verification flow.
 *
 * TEMPORARY DEBUG TOOL (added 2026-08-13):
 * The user wants a "logcat" view to confirm face verification works end-to-end.
 * These events are surfaced in the admin Face Verify Logcat panel
 * (client/src/components/admin/FaceVerifyLogcat.jsx).
 *
 * Once the user confirms the flow works, this file + the logcat panel +
 * the emit calls in authController/faceDescriptorRoutes can be removed.
 *
 * Event types:
 *   'face_signup_captured'        — emitted in authController.verifyOtpAndRegisterStudent
 *   'face_login_challenge'        — emitted in authController.loginStudent
 *   'face_verify_success'         — emitted in faceDescriptorRoutes POST /trust-device
 *   'face_verify_failed'          — emitted in faceDescriptorRoutes POST /log-verify-failure (client-driven)
 *   'face_lockout_email_sent'     — emitted in faceDescriptorRoutes POST /notify-face-verify-lockout
 */

const SystemLog = require('../models/SystemLog');

const getRequestIp = (req) => {
  const raw = (req.headers['x-forwarded-for']
    || req.headers['x-real-ip']
    || req.headers['cf-connecting-ip']
    || req.connection?.remoteAddress
    || req.socket?.remoteAddress
    || req.ip
    || '').toString();
  return raw.split(',')[0].trim() || 'Unknown';
};

const getRequestUserAgent = (req) => {
  const ua = req.headers['user-agent'] || '';
  return ua.slice(0, 200) || 'Unknown';
};

/**
 * Emit a face verification event.
 * Fire-and-forget — never throws, never blocks the caller.
 *
 * @param {object} opts
 * @param {object} opts.req - Express request (for IP + UA)
 * @param {string} opts.userId - User ObjectId string (may be null for unauth events)
 * @param {string} opts.eventType - One of the face_* event types above
 * @param {object} opts.details - Arbitrary JSON-serializable details
 * @param {string} [opts.level='info'] - 'info' | 'warning' | 'error'
 */
async function logFaceEvent({ req, userId, eventType, details = {}, level = 'info' }) {
  try {
    await SystemLog.create({
      user: userId || undefined,
      action: `face_verify:${eventType}`,
      details: JSON.stringify(details || {}),
      ip: getRequestIp(req),
      userAgent: getRequestUserAgent(req),
      level,
      category: 'face_verify',
      eventType
    });
  } catch (err) {
    // Never let logging break the actual request flow.
    console.error('[faceEventLogger] failed to log event:', eventType, err?.message);
  }
}

module.exports = { logFaceEvent };
