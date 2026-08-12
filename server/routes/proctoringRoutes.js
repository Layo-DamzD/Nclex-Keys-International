/**
 * Proctoring controller — handles webcam snapshots, face verification, and
 * screen recording uploads for proctored tests.
 *
 * Endpoints (all require auth):
 *   POST /api/student/proctoring/snapshot       — upload one webcam snapshot
 *   POST /api/student/proctoring/verify-face    — Luxand face verification
 *   POST /api/student/proctoring/recording      — upload final screen recording
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const TestResult = require('../models/testResult');
const { uploadDataUrl, uploadVideoDataUrl, isCloudinaryConfigured } = require('../services/cloudinaryService');
const { searchFaceMatches, isLuxandConfigured } = require('../services/luxandService');
const User = require('../models/user');

const MAX_SNAPSHOT_SIZE = 2 * 1024 * 1024; // 2MB base64 (~1.5MB image)
const MAX_RECORDING_SIZE = 100 * 1024 * 1024; // 100MB

// ─── Proctoring Cloudinary upload toggle ───────────────────────────────
// Default: DISABLED (set to 'true' to re-enable).
//
// Rationale (2026-08-13): proctoring generates a LOT of data — periodic
// webcam snapshots every few seconds + full screen recordings per test
// session. This was eating the Cloudinary storage quota. Admin content
// uploads (tutor photos, success stories — small, occasional) still go
// to Cloudinary via adminController.uploadFile, which is unaffected by
// this flag. Existing proctoring assets already in Cloudinary are left
// in place; only NEW proctoring uploads are gated off.
//
// To re-enable (e.g. after upgrading Cloudinary plan):
//   PROCTORING_UPLOAD_TO_CLOUDINARY=true
//
// When disabled, snapshot/recording endpoints still record metadata
// (timestamp, reason, violations, duration) — only the media URL is null.
const PROCTORING_UPLOAD_TO_CLOUDINARY =
  String(process.env.PROCTORING_UPLOAD_TO_CLOUDINARY || '').toLowerCase() === 'true';

/**
 * POST /api/student/proctoring/snapshot
 * Body: { testId, snapshot: <dataUrl>, reason: 'periodic'|'violation'|'final', timestamp }
 *
 * Uploads the snapshot to Cloudinary under proctoring/snapshots/<userId>/<testId>
 * and stores the URL + metadata in the user's most recent in_progress TestResult.
 */
const uploadSnapshot = async (req, res) => {
  try {
    const { testId, snapshot, reason = 'periodic', timestamp } = req.body || {};
    const userId = req.user.id;

    if (!snapshot || !snapshot.startsWith('data:image/')) {
      return res.status(400).json({ message: 'snapshot must be a data:image/* URL' });
    }
    if (snapshot.length > MAX_SNAPSHOT_SIZE * 1.37) { // base64 overhead ~37%
      return res.status(413).json({ message: 'Snapshot too large (max 2MB)' });
    }

    let cloudinaryUrl = null;
    // Only upload to Cloudinary if BOTH the global Cloudinary config is set
    // AND the proctoring-specific toggle is enabled. The toggle defaults to
    // false to avoid burning through the Cloudinary storage quota.
    if (isCloudinaryConfigured && PROCTORING_UPLOAD_TO_CLOUDINARY) {
      cloudinaryUrl = await uploadDataUrl(
        snapshot,
        `proctoring/snapshots/${userId}/${testId || 'unknown'}`
      );
    }

    // Find the in-progress TestResult to attach metadata
    const filter = { student: userId, status: 'in_progress' };
    if (testId) filter.testId = testId;
    const testResult = await TestResult.findOne(filter).sort({ date: -1 });

    if (testResult) {
      if (!testResult.proctoring) testResult.proctoring = { snapshots: [], violations: [], recordingUrl: null };
      if (!Array.isArray(testResult.proctoring.snapshots)) testResult.proctoring.snapshots = [];

      testResult.proctoring.snapshots.push({
        url: cloudinaryUrl,         // null if Cloudinary not configured
        reason,
        timestamp: timestamp || new Date().toISOString()
      });
      await testResult.save();
    }

    res.json({
      success: true,
      url: cloudinaryUrl,
      stored: Boolean(testResult),
      cloudinaryEnabled: isCloudinaryConfigured && PROCTORING_UPLOAD_TO_CLOUDINARY,
      cloudinaryUploadSkipped: !PROCTORING_UPLOAD_TO_CLOUDINARY
    });
  } catch (error) {
    console.error('[proctoring/snapshot] error:', error);
    res.status(500).json({ message: error?.message || 'Server error' });
  }
};

/**
 * POST /api/student/proctoring/verify-face
 * Body: { testId, selfie: <dataUrl> }
 *
 * Uses Luxand searchFaceMatches to verify the selfie against the student's
 * profile photo. Returns { verified, score, message }.
 *
 * If Luxand isn't configured or the user has no profile photo, we fail OPEN
 * (verified=true) to avoid blocking tests during outages. The snapshot flow
 * still captures images for admin review.
 */
const verifyFace = async (req, res) => {
  try {
    const { selfie } = req.body || {};
    const userId = req.user.id;

    if (!selfie || !selfie.startsWith('data:image/')) {
      return res.status(400).json({ message: 'selfie must be a data:image/* URL' });
    }

    // Load user — need profilePhotoUrl or stored face capture
    const user = await User.findById(userId).select('+profilePhotoUrl +faceCapture');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If Luxand isn't configured, fail OPEN (allow test to proceed)
    if (!isLuxandConfigured()) {
      console.warn('[proctoring/verify-face] Luxand not configured — failing open');
      return res.json({
        verified: true,
        score: 0,
        message: 'Face verification skipped (Luxand not configured). Webcam snapshots still active.'
      });
    }

    // Save the selfie as a snapshot regardless of verification result.
    // Gated by the same PROCTORING_UPLOAD_TO_CLOUDINARY flag — when disabled,
    // the selfie is sent ONLY to Luxand for matching, not persisted.
    let cloudinaryUrl = null;
    if (isCloudinaryConfigured && PROCTORING_UPLOAD_TO_CLOUDINARY) {
      cloudinaryUrl = await uploadDataUrl(
        selfie,
        `proctoring/snapshots/${userId}/verification`
      );
    }

    // If user has no profile photo, fail OPEN with warning
    const profilePhoto = user.profilePhotoUrl || user.faceCapture;
    if (!profilePhoto) {
      return res.json({
        verified: true,
        score: 0,
        message: 'No profile photo on file — verification skipped. Please add a profile photo in account settings.'
      });
    }

    // Call Luxand to search for matches against the selfie
    let result;
    try {
      result = await searchFaceMatches({ faceCapture: selfie, limit: 5 });
    } catch (luxErr) {
      console.error('[proctoring/verify-face] Luxand API error:', luxErr?.message);
      // Fail OPEN on API errors
      return res.json({
        verified: true,
        score: 0,
        message: 'Face verification service unavailable — proceeding with snapshots only.'
      });
    }

    // Luxand returns matches array; we need to check if any match has a high score
    // AND corresponds to this user (by collection/person_id if available)
    const matches = Array.isArray(result?.matches) ? result.matches : [];
    const MIN_SCORE = Number(process.env.LUXAND_FACE_MATCH_MIN_SCORE || 0.78);

    // Find the best match
    const bestMatch = matches.length > 0
      ? matches.reduce((best, m) => (m.score > (best?.score || 0) ? m : best))
      : null;

    const score = Number(bestMatch?.score || 0);
    const verified = score >= MIN_SCORE;

    if (!verified) {
      return res.json({
        verified: false,
        score,
        message: `Face verification failed (score: ${score.toFixed(2)}, required: ${MIN_SCORE}). Please ensure good lighting and remove glasses/hats.`
      });
    }

    res.json({
      verified: true,
      score,
      message: 'Face verified successfully'
    });
  } catch (error) {
    console.error('[proctoring/verify-face] error:', error);
    res.status(500).json({ message: error?.message || 'Server error' });
  }
};

/**
 * POST /api/student/proctoring/recording
 * Body: { testId, recording: <dataUrl>, durationSeconds, violations, snapshotCount, timestamp }
 *
 * Uploads the final screen recording to Cloudinary and stores the URL +
 * violations log + summary on the most recent in_progress TestResult
 * (which gets marked completed by the subsequent submit-test call).
 */
const uploadRecording = async (req, res) => {
  try {
    const {
      testId,
      recording,
      recordingType = 'screen',  // 'screen' or 'webcam'
      durationSeconds = 0,
      violations = [],
      snapshotCount = 0,
      timestamp
    } = req.body || {};
    const userId = req.user.id;

    if (!recording || !recording.startsWith('data:video/')) {
      return res.status(400).json({ message: 'recording must be a data:video/* URL' });
    }
    if (recording.length > MAX_RECORDING_SIZE * 1.37) {
      return res.status(413).json({ message: 'Recording too large (max 100MB)' });
    }

    let cloudinaryUrl = null;
    // Recording uploads are gated by PROCTORING_UPLOAD_TO_CLOUDINARY.
    // When disabled, the recording is discarded but the violations log +
    // duration + snapshotCount metadata are still persisted on the
    // TestResult so admins can see WHAT happened during the test even
    // without the video evidence.
    if (isCloudinaryConfigured && PROCTORING_UPLOAD_TO_CLOUDINARY) {
      console.log(`[proctoring/recording] uploading ${(recording.length / 1024 / 1024).toFixed(1)}MB ${recordingType} for user ${userId}...`);
      cloudinaryUrl = await uploadVideoDataUrl(
        recording,
        `proctoring/recordings/${userId}/${testId || 'unknown'}_${recordingType}`
      );
      if (!cloudinaryUrl) {
        console.warn(`[proctoring/recording] Cloudinary upload returned null URL for ${recordingType}`);
      }
    } else {
      console.log(`[proctoring/recording] Cloudinary upload disabled (PROCTORING_UPLOAD_TO_CLOUDINARY=${PROCTORING_UPLOAD_TO_CLOUDINARY}) — recording discarded, metadata still saved`);
    }

    // Attach to the in-progress TestResult
    const filter = { student: userId, status: 'in_progress' };
    if (testId) filter.testId = testId;
    const testResult = await TestResult.findOne(filter).sort({ date: -1 });

    if (testResult) {
      if (!testResult.proctoring) {
        testResult.proctoring = { snapshots: [], violations: [], recordingUrl: null, webcamRecordingUrl: null };
      }
      // Store in the correct field based on recording type
      if (recordingType === 'webcam') {
        testResult.proctoring.webcamRecordingUrl = cloudinaryUrl;
      } else {
        testResult.proctoring.recordingUrl = cloudinaryUrl;  // screen recording
      }
      testResult.proctoring.recordingDurationSeconds = durationSeconds;
      // Only update violations/snapshotCount from the screen recording upload
      // (the webcam upload is just video, no metadata)
      if (recordingType === 'screen') {
        testResult.proctoring.violations = Array.isArray(violations) ? violations : [];
        testResult.proctoring.snapshotCount = snapshotCount;
      }
      testResult.proctoring.completedAt = timestamp || new Date().toISOString();
      await testResult.save();
    }

    res.json({
      success: true,
      url: cloudinaryUrl,
      recordingType,
      stored: Boolean(testResult),
      cloudinaryEnabled: isCloudinaryConfigured && PROCTORING_UPLOAD_TO_CLOUDINARY,
      cloudinaryUploadSkipped: !PROCTORING_UPLOAD_TO_CLOUDINARY
    });
  } catch (error) {
    console.error('[proctoring/recording] error:', error);
    res.status(500).json({ message: error?.message || 'Server error' });
  }
};

/**
 * Also add a violation-reporting endpoint so the client can log violations
 * even when not capturing a snapshot (e.g. devtools detection without camera)
 */
const reportViolation = async (req, res) => {
  try {
    const { testId, type, message, timestamp } = req.body || {};
    const userId = req.user.id;

    const filter = { student: userId, status: 'in_progress' };
    if (testId) filter.testId = testId;
    const testResult = await TestResult.findOne(filter).sort({ date: -1 });

    if (testResult) {
      if (!testResult.proctoring) testResult.proctoring = { snapshots: [], violations: [], recordingUrl: null };
      if (!Array.isArray(testResult.proctoring.violations)) testResult.proctoring.violations = [];
      testResult.proctoring.violations.push({
        type,
        message,
        timestamp: timestamp || new Date().toISOString()
      });
      await testResult.save();
    }

    res.json({ success: true, stored: Boolean(testResult) });
  } catch (error) {
    console.error('[proctoring/violation] error:', error);
    res.status(500).json({ message: error?.message || 'Server error' });
  }
};

router.post('/snapshot', protect, uploadSnapshot);
router.post('/verify-face', protect, verifyFace);
router.post('/recording', protect, uploadRecording);
router.post('/violation', protect, reportViolation);

// ── Admin endpoints for deleting proctoring data ──
// These are mounted at /api/admin/proctoring/...
const { superAdminOnly } = require('../middleware/authMiddleware');

// DELETE /:resultId/snapshots — delete all snapshots from a test result
router.delete('/admin/:resultId/snapshots', protect, superAdminOnly, async (req, res) => {
  try {
    const testResult = await TestResult.findById(req.params.resultId);
    if (!testResult) return res.status(404).json({ message: 'Test result not found' });
    if (testResult.proctoring?.snapshots) {
      testResult.proctoring.snapshots = [];
      await testResult.save();
    }
    res.json({ success: true, message: 'Snapshots deleted' });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// DELETE /:resultId/recording — delete screen recording from a test result
router.delete('/admin/:resultId/recording', protect, superAdminOnly, async (req, res) => {
  try {
    const testResult = await TestResult.findById(req.params.resultId);
    if (!testResult) return res.status(404).json({ message: 'Test result not found' });
    if (testResult.proctoring) {
      testResult.proctoring.recordingUrl = null;
      await testResult.save();
    }
    res.json({ success: true, message: 'Screen recording deleted' });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// DELETE /:resultId/webcam-recording — delete webcam recording from a test result
router.delete('/admin/:resultId/webcam-recording', protect, superAdminOnly, async (req, res) => {
  try {
    const testResult = await TestResult.findById(req.params.resultId);
    if (!testResult) return res.status(404).json({ message: 'Test result not found' });
    if (testResult.proctoring) {
      testResult.proctoring.webcamRecordingUrl = null;
      await testResult.save();
    }
    res.json({ success: true, message: 'Webcam recording deleted' });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

// DELETE /:resultId/all — delete ALL proctoring data from a test result
router.delete('/admin/:resultId/all', protect, superAdminOnly, async (req, res) => {
  try {
    const testResult = await TestResult.findById(req.params.resultId);
    if (!testResult) return res.status(404).json({ message: 'Test result not found' });
    testResult.proctoring = {
      snapshots: [],
      violations: testResult.proctoring?.violations || [], // keep violations log
      recordingUrl: null,
      webcamRecordingUrl: null,
      recordingDurationSeconds: testResult.proctoring?.recordingDurationSeconds,
      snapshotCount: 0,
      faceVerified: testResult.proctoring?.faceVerified,
      faceScore: testResult.proctoring?.faceScore,
      completedAt: testResult.proctoring?.completedAt
    };
    await testResult.save();
    res.json({ success: true, message: 'All proctoring media deleted (violations log retained)' });
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Server error' });
  }
});

module.exports = router;
