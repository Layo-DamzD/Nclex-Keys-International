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
const { protect, adminOnly } = require('../middleware/authMiddleware');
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

// ── Admin router (mounted at /api/admin/face-descriptor) ──
const adminRouter = express.Router();

// GET /:uid — admin fetches student descriptor
adminRouter.get('/:uid', protect, adminOnly, async (req, res) => {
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

// POST /:uid — admin enrolls student descriptor
adminRouter.post('/:uid', protect, adminOnly, async (req, res) => {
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

// DELETE /:uid — admin clears student descriptor
adminRouter.delete('/:uid', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.uid);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.faceDescriptor = undefined;
    user.faceEnrolledAt = undefined;
    await user.save();
    res.json({ success: true, message: `Face descriptor cleared for ${user.name}` });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

module.exports = { studentRouter, adminRouter };
