/**
 * Face descriptor routes — stores student face descriptors for browser-based
 * face verification (face-api.js). Replaces Luxand server-side verification.
 *
 * A face descriptor is a 128-dim Float32Array computed by face-api.js from
 * a webcam selfie. It's stored as a JSON array on the user document.
 *
 * Student routes (mounted at /api/student/face-descriptor):
 *   GET  /              — get current user's descriptor
 *   POST /              — save current user's descriptor (self-enroll)
 *
 * Admin routes (mounted at /api/admin/face-descriptor):
 *   GET    /:uid        — admin fetches a student's descriptor
 *   POST   /:uid        — admin enrolls a student's descriptor
 *   DELETE /:uid        — admin clears a student's descriptor
 */

const express = require('express');
const { protect, adminOnly, superAdminOnly } = require('../middleware/authMiddleware');
const User = require('../models/user');
const { sendNewDeviceFaceVerifyFailedEmail } = require('../services/emailService');
const { logFaceEvent } = require('../services/faceEventLogger');

function validateDescriptor(arr) {
  if (!Array.isArray(arr)) return false;
  if (arr.length !== 128) return false;
  return arr.every(v => typeof v === 'number' && Number.isFinite(v));
}

// ── Helpers for the lockout-notification endpoint ──
// In-memory rate limiter: at most 1 lockout email per user per 5 minutes.
// We deliberately keep this in-memory (not in MongoDB) because:
//   1. It only needs to survive across requests within the same server process.
//   2. Even if a second email slips through on a multi-instance deploy, that is
//      acceptable — the goal is just to avoid spamming the student on every page
//      refresh while the lockout modal is showing.
const LOCKOUT_NOTIFY_COOLDOWN_MS = 5 * 60 * 1000;
const lastLockoutNotifyByUser = new Map(); // userId -> timestamp(ms)

const getRequestIp = (req) => {
  const raw = (req.headers['x-forwarded-for']
    || req.headers['x-real-ip']
    || req.connection?.remoteAddress
    || req.socket?.remoteAddress
    || req.ip
    || '').toString();
  // x-forwarded-for can be "client, proxy1, proxy2" — take the first
  return raw.split(',')[0].trim() || 'Unknown';
};

const getRequestUserAgent = (req) => {
  const ua = req.headers['user-agent'] || '';
  // Truncate to keep storage reasonable + readable in the email
  return ua.slice(0, 200) || 'Unknown';
};

// ── Student router (mounted at /api/student/face-descriptor) ──
const studentRouter = express.Router();

// GET / — get own descriptor
studentRouter.get('/', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('faceDescriptor faceEnrolledAt');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({
      hasDescriptor: Boolean(user.faceDescriptor && user.faceDescriptor.length === 128),
      descriptor: user.faceDescriptor || null,
      enrolledAt: user.faceEnrolledAt || null
    });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// POST /trust-device — mark the current device as trusted (called after successful face verification)
// Body: { deviceId, deviceLabel }
studentRouter.post('/trust-device', protect, async (req, res) => {
  try {
    const { deviceId, deviceLabel } = req.body || {};
    if (!deviceId || typeof deviceId !== 'string') {
      return res.status(400).json({ message: 'deviceId is required' });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!Array.isArray(user.trustedDevices)) user.trustedDevices = [];
    const existing = user.trustedDevices.find(d => d.deviceId === deviceId);
    if (existing) {
      existing.lastUsedAt = new Date();
      existing.label = deviceLabel || existing.label;
    } else {
      user.trustedDevices.push({
        deviceId,
        label: deviceLabel || 'Verified Device',
        verifiedAt: new Date(),
        lastUsedAt: new Date()
      });
      // Cap at 25 trusted devices
      if (user.trustedDevices.length > 25) {
        user.trustedDevices = user.trustedDevices
          .sort((a, b) => new Date(b.lastUsedAt || 0).getTime() - new Date(a.lastUsedAt || 0).getTime())
          .slice(0, 25);
      }
    }
    await user.save();
    res.json({ success: true, message: 'Device trusted' });

    // ── Face event logcat: verify success ──
    // Fire-and-forget; logging must never block the response.
    logFaceEvent({
      req,
      userId: String(user._id),
      eventType: 'face_verify_success',
      details: {
        email: user.email,
        deviceId,
        deviceLabel: deviceLabel || null,
        trustedDeviceCount: user.trustedDevices.length
      }
    });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// POST /notify-face-verify-lockout — called by the client when a student
// fails new-device face verification 3 times (i.e. when the lockout modal
// is shown). Fires a security notification email to the student so they
// know someone tried to log in to their account from a new device and
// that the attempt was blocked.
//
// Auth: requires the temporary `faceVerifyToken` (or `token`) returned by
// /api/auth/student/login when face verification is required. The token
// identifies the student whose account the attempt was made against.
//
// Body: { deviceLabel } (optional — extra context for the email)
//
// Rate-limited to 1 email per user per 5 minutes (in-memory) to avoid
// spamming the student on every page refresh while the modal is showing.
studentRouter.post('/notify-face-verify-lockout', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('name email');
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Rate-limit: at most 1 lockout email per user per 5 minutes
    const now = Date.now();
    const lastSent = lastLockoutNotifyByUser.get(String(user._id)) || 0;
    if (now - lastSent < LOCKOUT_NOTIFY_COOLDOWN_MS) {
      // Cooldown active — return success silently so the client doesn't
      // think the call failed. We just don't send a duplicate email.
      return res.json({
        success: true,
        notified: false,
        reason: 'cooldown_active',
        retryAfterMs: LOCKOUT_NOTIFY_COOLDOWN_MS - (now - lastSent)
      });
    }

    const ip = getRequestIp(req);
    const userAgent = getRequestUserAgent(req);
    const attemptedAt = new Date();

    // Mark the timestamp BEFORE sending so concurrent calls don't both
    // slip through. If the email send fails we'll clear it so a retry
    // can fire a real email.
    lastLockoutNotifyByUser.set(String(user._id), now);

    // ── Face event logcat: lockout email sent (emitted even if send fails — see below) ──
    // We log the lockout ATTEMPT here, before sending. If the send fails we
    // additionally log an error variant via logFaceEvent (level='error').
    logFaceEvent({
      req,
      userId: String(user._id),
      eventType: 'face_lockout_email_sent',
      details: {
        email: user.email,
        ip,
        userAgent
      },
      level: 'error'
    });

    const result = await sendNewDeviceFaceVerifyFailedEmail({
      to: user.email,
      name: user.name,
      ip,
      userAgent,
      attemptedAt
    });

    if (!result?.sent) {
      // Send failed — clear the cooldown so the next attempt can actually
      // try again instead of being silently dropped.
      lastLockoutNotifyByUser.delete(String(user._id));
      console.warn(
        `[face-descriptor] lockout email failed for ${user.email}:`,
        result?.reason || result?.error || 'unknown'
      );
      return res.status(500).json({
        success: false,
        notified: false,
        reason: result?.reason || 'send_failed'
      });
    }

    return res.json({
      success: true,
      notified: true,
      attemptedAt
    });
  } catch (err) {
    // Clear cooldown on unexpected error too
    if (req.user?.id) lastLockoutNotifyByUser.delete(String(req.user.id));
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// POST /log-verify-failure — called by NewDeviceFaceVerify.jsx after each
// failed face match. Lets us see failed attempts in the admin logcat panel.
// (Server doesn't see the comparison result directly — it's done client-side
// via face-api.js — so the client must report it.)
//
// Body: { attemptNumber, distance, deviceId, deviceLabel }
studentRouter.post('/log-verify-failure', protect, async (req, res) => {
  try {
    const { attemptNumber, distance, deviceId, deviceLabel } = req.body || {};
    const user = await User.findById(req.user.id).select('name email');
    if (!user) return res.status(404).json({ message: 'User not found' });

    await logFaceEvent({
      req,
      userId: String(user._id),
      eventType: 'face_verify_failed',
      details: {
        email: user.email,
        attemptNumber: Number(attemptNumber) || 0,
        distance: Number.isFinite(Number(distance)) ? Number(distance) : null,
        deviceId: deviceId || null,
        deviceLabel: deviceLabel || null
      },
      level: 'warning'
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// POST / — save own descriptor (self-enrollment)
studentRouter.post('/', protect, async (req, res) => {
  try {
    const { descriptor } = req.body || {};
    if (!validateDescriptor(descriptor)) {
      return res.status(400).json({ message: 'Invalid descriptor — must be array of 128 finite numbers' });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.faceDescriptor = descriptor;
    user.faceEnrolledAt = new Date();
    user.faceVerificationProvider = 'face-api.js';
    await user.save();
    res.json({
      success: true,
      message: 'Face descriptor saved',
      enrolledAt: user.faceEnrolledAt
    });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// ── Superadmin router (mounted at /api/admin/face-descriptor) ──
// All routes here require admin auth. The "reset all" route additionally
// requires superadmin — enforced via superAdminOnly middleware.
const superAdminRouter = express.Router();

// GET /stats — face enrollment stats (admin can view, superadmin only by convention)
superAdminRouter.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const total = await User.countDocuments({ role: 'student' });
    const enrolled = await User.countDocuments({
      role: 'student',
      faceDescriptor: { $exists: true, $ne: [], $not: { $size: 0 } }
    });
    res.json({
      totalStudents: total,
      enrolledStudents: enrolled,
      notEnrolled: total - enrolled,
      enrollmentRate: total > 0 ? Math.round((enrolled / total) * 100) : 0
    });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// POST /reset-all — re-enroll all students (clears existing descriptors so
// students must re-enroll on next proctored test or next login attempt).
// SUPERADMIN ONLY.
superAdminRouter.post('/reset-all', protect, superAdminOnly, async (req, res) => {
  try {
    const result = await User.updateMany(
      { role: 'student', faceDescriptor: { $exists: true } },
      {
        $unset: { faceDescriptor: '', faceEnrolledAt: '' },
        $set: { faceVerificationProvider: 'none' }
      }
    );
    res.json({
      success: true,
      message: `Face descriptors cleared for ${result.modifiedCount} students. They will need to re-enroll on next login or proctored test.`,
      modifiedCount: result.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// DELETE /:uid — admin clears student descriptor (existing route, kept for individual clears)
superAdminRouter.delete('/:uid', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.uid);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.faceDescriptor = undefined;
    user.faceEnrolledAt = undefined;
    user.faceVerificationProvider = 'none';
    await user.save();
    res.json({ success: true, message: `Face descriptor cleared for ${user.name}` });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// GET /:uid — admin fetches student descriptor (existing route, moved here)
superAdminRouter.get('/:uid', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.uid).select('name email faceDescriptor faceEnrolledAt faceVerificationProvider');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({
      name: user.name,
      email: user.email,
      hasDescriptor: Boolean(user.faceDescriptor && user.faceDescriptor.length === 128),
      descriptor: user.faceDescriptor || null,
      enrolledAt: user.faceEnrolledAt || null,
      provider: user.faceVerificationProvider
    });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// POST /:uid — admin enrolls student descriptor (existing route, moved here)
superAdminRouter.post('/:uid', protect, adminOnly, async (req, res) => {
  try {
    const { descriptor } = req.body || {};
    if (!validateDescriptor(descriptor)) {
      return res.status(400).json({ message: 'Invalid descriptor — must be array of 128 finite numbers' });
    }
    const user = await User.findById(req.params.uid);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.faceDescriptor = descriptor;
    user.faceEnrolledAt = new Date();
    user.faceVerificationProvider = 'face-api.js';
    await user.save();
    res.json({
      success: true,
      message: `Face descriptor saved for ${user.name}`,
      enrolledAt: user.faceEnrolledAt
    });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

module.exports = { studentRouter, adminRouter: superAdminRouter };
