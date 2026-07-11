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

function validateDescriptor(arr) {
  if (!Array.isArray(arr)) return false;
  if (arr.length !== 128) return false;
  return arr.every(v => typeof v === 'number' && Number.isFinite(v));
}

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
