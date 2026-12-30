/**
 * useProctoring — top-notch proctoring hook for Nursing Exam Keys International Institute.
 *
 * ============================================================================
 * 🛑 GLOBAL KILL SWITCH — PROCTORING DISABLED
 * ============================================================================
 * Set `PROCTORING_ENABLED` to `false` to completely disable all proctoring
 * behavior across the entire app WITHOUT removing any code. The hook still
 * returns the same shape, but it never activates — no permissions requested,
 * no webcam, no screen recording, no face verification, no violations, no
 * auto-submit. All call sites (TestSession, CatSession, AvailableTests) keep
 * their logic intact and just see a permanently-inactive proctor object.
 *
 * To re-enable proctoring later, flip this single flag back to `true`.
 * ============================================================================
 *
 * Implements 4 tiers of protection (all active when `enabled` is true AND
 * PROCTORING_ENABLED is true):
 *
 *   Tier 1 — Browser Lockdown
 *     - Requires fullscreen mode (auto-requests on start)
 *     - Detects tab-switching via `visibilitychange`
 *     - Disables right-click, copy, paste, cut, text selection
 *     - Detects devtools open (window size delta heuristic)
 *     - Warn→Warn→Auto-submit on 3rd violation
 *
 *   Tier 2 — Webcam Snapshots
 *     - Captures a snapshot every 30 seconds via getUserMedia
 *     - Uploads each to /api/student/proctoring/snapshot (server stores on Cloudinary)
 *     - Also captures one snapshot on every Tier 1 violation
 *
 *   Tier 3 — Face Verification (Luxand)
 *     - On test start, captures a selfie and POSTs to /api/student/proctoring/verify-face
 *     - Server uses Luxand searchFaceMatches to verify against student's profile photo
 *     - Returns { verified: true/false, score: 0..1 }
 *     - If not verified, test cannot start (caller must handle)
 *
 *   Tier 4 — Screen Recording
 *     - Calls getDisplayMedia to capture the screen for the entire test duration
 *     - On test end (or auto-submit), stops recording and uploads the blob to
 *       /api/student/proctoring/recording (server stores on Cloudinary)
 *
 * Warning UI:
 *   - Exposes `violations` array (each: { type, timestamp, message })
 *   - Exposes `warningLevel` (0=none, 1=first warning, 2=second warning, 3=auto-submit)
 *   - Exposes `showStartModal` — caller must render <ProctoringStartModal> to
 *     collect user consent + trigger permissions
 *
 * Usage:
 *   const proctor = useProctoring({
 *     enabled: settings.proctored,
 *     testId: settings.testId,
 *     onAutoSubmit: (reason) => handleSubmit({ autoSubmitted: true, reason }),
 *   });
 *
 *   if (proctor.showStartModal) return <ProctoringStartModal proctor={proctor} />;
 *   ...
 *   <ProctoringViolationBanner proctor={proctor} />
 *   ...
 *   // on test submit:
 *   await proctor.finalize();  // uploads recording + final snapshot
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import useFaceDetection from './useFaceDetection';

// ──────────────────────────────────────────────────────────────────────────────
// 🛑 GLOBAL KILL SWITCH — flip to `true` to re-enable proctoring everywhere.
// All proctoring code below is preserved; this flag just prevents activation.
// ──────────────────────────────────────────────────────────────────────────────
const PROCTORING_ENABLED = false;

const MAX_VIOLATIONS_BEFORE_SUBMIT = 3;
const SNAPSHOT_INTERVAL_MS = 30000; // 30 seconds
const SNAPSHOT_QUALITY = 0.6;       // JPEG quality (0..1)
const SNAPSHOT_MAX_WIDTH = 640;     // downscale for upload speed
const FACE_PRESENCE_GRACE_MS = 30000; // 30s without face before violation
const FACE_MONITOR_INTERVAL_MS = 2000; // check face every 2s during test

export default function useProctoring({ enabled, testId, onAutoSubmit }) {
  // ── KILL SWITCH: if globally disabled, return a fully-inert proctor object. ──
  // The shape matches what callers expect, so every `proctor.xxx` access still
  // works — it just never does anything. All real code below is preserved and
  // will activate again the moment PROCTORING_ENABLED is flipped to `true`.
  const faceDetection = useFaceDetection();
  const [active, setActive] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [startConsent, setStartConsent] = useState(false);
  const [faceVerified, setFaceVerified] = useState(null); // null=pending, true, false
  const [faceVerifyError, setFaceVerifyError] = useState('');
  const [permissionsGranted, setPermissionsGranted] = useState({
    webcam: false,
    screen: false,
    fullscreen: false
  });
  const [violations, setViolations] = useState([]);
  const [warningLevel, setWarningLevel] = useState(0); // 0, 1, 2, 3 (3 = auto-submit fired)
  const [snapshotCount, setSnapshotCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  // Refs for things that shouldn't trigger re-renders
  const webcamStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);          // screen recorder
  const webcamRecorderRef = useRef(null);          // webcam video recorder (Tier 2.5)
  const webcamChunksRef = useRef([]);              // webcam video chunks
  const recordedChunksRef = useRef([]);            // screen video chunks
  const snapshotTimerRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const autoSubmittedRef = useRef(false);
  const testIdRef = useRef(testId);
  // Face presence monitoring refs
  const faceMonitorTimerRef = useRef(null);
  const lastFaceSeenRef = useRef(Date.now());
  const faceMissingSinceRef = useRef(null);

  // If proctoring is globally disabled, short-circuit: return an inert proctor
  // object with the same shape. No effects run, no permissions requested, no
  // modals shown. Tests just proceed normally.
  const effectivelyEnabled = PROCTORING_ENABLED && enabled;

  // Helper: add a violation and bump warning level
  const addViolation = useCallback((type, message) => {
    const violation = { type, message, timestamp: new Date().toISOString() };
    setViolations(prev => [...prev, violation]);
    setWarningLevel(prev => {
      const next = Math.min(prev + 1, MAX_VIOLATIONS_BEFORE_SUBMIT);
      if (next >= MAX_VIOLATIONS_BEFORE_SUBMIT && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        // Fire auto-submit AFTER state update so UI can show the warning first
        setTimeout(() => {
          if (typeof onAutoSubmit === 'function') {
            onAutoSubmit(`Auto-submitted: ${MAX_VIOLATIONS_BEFORE_SUBMIT} proctoring violations. Last: ${message}`);
          }
        }, 1500);
      }
      return next;
    });
    // Capture an immediate snapshot on every violation
    captureSnapshot().catch(() => {});
  }, [onAutoSubmit]);

  // ── Capture one webcam snapshot and upload it ──
  const captureSnapshot = useCallback(async (reason = 'periodic') => {
    const stream = webcamStreamRef.current;
    const video = videoRef.current;
    if (!stream || !video) return;

    // Ensure video element has the stream attached
    if (video.srcObject !== stream) {
      video.srcObject = stream;
      await new Promise(resolve => {
        video.onloadedmetadata = () => {
          video.play().then(resolve).catch(resolve);
        };
      });
    }

    // Use a canvas to capture + downscale
    if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
    const canvas = canvasRef.current;
    const targetW = Math.min(video.videoWidth || SNAPSHOT_MAX_WIDTH, SNAPSHOT_MAX_WIDTH);
    const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW) || targetW;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/jpeg', SNAPSHOT_QUALITY);

    try {
      const token = localStorage.getItem('token');
      await axios.post('/api/student/proctoring/snapshot', {
        testId: testIdRef.current,
        snapshot: dataUrl,
        reason, // 'periodic' | 'violation' | 'final'
        timestamp: new Date().toISOString()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSnapshotCount(c => c + 1);
    } catch (err) {
      // Silent fail — don't interrupt the test for a snapshot upload issue
      console.warn('[proctoring] snapshot upload failed:', err?.message);
    }
  }, []);

  // ── Start Tier 1: Browser lockdown ──
  const startBrowserLockdown = useCallback(() => {
    // Disable right-click
    const onContextMenu = (e) => {
      e.preventDefault();
      addViolation('right_click', 'Right-click is disabled during proctored tests');
    };
    // Disable copy/paste/cut
    const onCopy = (e) => {
      e.preventDefault();
      addViolation('copy', 'Copy is disabled during proctored tests');
    };
    const onPaste = (e) => {
      e.preventDefault();
      addViolation('paste', 'Paste is disabled during proctored tests');
    };
    const onCut = (e) => {
      e.preventDefault();
      addViolation('cut', 'Cut is disabled during proctored tests');
    };
    // ── Detect tab-switch / window blur / browser minimize ──
    // We use THREE signals because no single event reliably catches every
    // "student looked away" scenario:
    //   1. visibilitychange — fires on tab switch (reliable across browsers)
    //   2. window blur — fires when the window loses focus (clicking another
    //      app, clicking the taskbar, opening devtools in a separate window).
    //      Also fires on browser MINIMIZE in Chrome/Firefox/Edge/Safari.
    //   3. document.hidden + window.screenX/Y check — catches minimize on
    //      browsers where blur doesn't fire on minimize (rare, but happens
    //      on some Linux WMs).
    // To avoid double-counting (blur + visibilitychange both firing for the
    // same tab switch), we debounce: if a violation was added in the last
    // 1500ms, skip the new one.
    let lastViolationAt = 0;
    const shouldFire = () => {
      const now = Date.now();
      if (now - lastViolationAt < 1500) return false;
      lastViolationAt = now;
      return true;
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (shouldFire()) addViolation('tab_switch', 'You switched away from the test window');
      }
    };
    const onBlur = () => {
      if (shouldFire()) addViolation('window_blur', 'Test window lost focus');
    };
    // Freeze detection: if the page was hidden and is now visible again, but
    // the wall-clock time jumped by more than 5 seconds while we were away,
    // the student may have force-paused the browser (e.g. system sleep,
    // developer tools debugger, etc.). Fire a violation.
    let hiddenSince = null;
    const onFreezeCheck = () => {
      if (document.hidden) {
        if (!hiddenSince) hiddenSince = Date.now();
      } else if (hiddenSince) {
        const gap = Date.now() - hiddenSince;
        hiddenSince = null;
        if (gap > 5000 && shouldFire()) {
          addViolation('window_blur', `Test window was inactive for ${Math.round(gap/1000)}s`);
        }
      }
    };
    // Disable text selection
    const onSelectStart = (e) => {
      // Allow selection inside inputs/textareas (calculator, chat) but nowhere else
      const tag = e.target?.tagName?.toLowerCase();
      if (tag !== 'input' && tag !== 'textarea') {
        e.preventDefault();
      }
    };
    // Disable common devtools keyboard shortcuts
    const onKeyDown = (e) => {
      // F12
      if (e.key === 'F12') {
        e.preventDefault();
        addViolation('devtools', 'F12 (devtools) is disabled');
        return;
      }
      // Ctrl+Shift+I / Ctrl+Shift+J / Ctrl+Shift+C / Ctrl+U
      if ((e.ctrlKey && e.shiftKey) && ['I', 'J', 'C'].includes(e.key.toUpperCase())) {
        e.preventDefault();
        addViolation('devtools', 'DevTools shortcut is disabled');
        return;
      }
      if (e.ctrlKey && e.key.toUpperCase() === 'U') {
        e.preventDefault();
        addViolation('view_source', 'View Source is disabled');
      }
    };
    // Detect devtools open via window size delta (heuristic — works for docked devtools)
    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;
    const onResize = () => {
      const dw = Math.abs(window.innerWidth - lastWidth);
      const dh = Math.abs(window.innerHeight - lastHeight);
      // Only flag if there's a big size jump that's NOT a fullscreen toggle
      if (!document.fullscreenElement && (dw > 200 || dh > 200)) {
        addViolation('devtools', 'Possible DevTools detected (window size changed)');
      }
      lastWidth = window.innerWidth;
      lastHeight = window.innerHeight;
    };

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('cut', onCut);
    document.addEventListener('selectstart', onSelectStart);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('visibilitychange', onFreezeCheck);
    window.addEventListener('blur', onBlur);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('selectstart', onSelectStart);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('visibilitychange', onFreezeCheck);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [addViolation]);

  // ── Start Tier 2: Webcam snapshots ──
  const startWebcam = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false
      });
      webcamStreamRef.current = stream;
      // Create off-screen (NOT display:none) video element to hold the stream.
      // Why off-screen instead of display:none: face-api.js reads pixels from
      // the video element via canvas.drawImage(). In most browsers this works
      // even with display:none, but Safari and some older Chromium versions
      // refuse to render pixels from a display:none video, which silently
      // breaks face detection. Positioning the element 1px off-screen with
      // opacity:0 keeps the video "rendered" from the browser's perspective
      // while keeping it invisible to the user.
      if (!videoRef.current) {
        const v = document.createElement('video');
        v.setAttribute('aria-hidden', 'true');
        v.muted = true;
        v.playsInline = true;
        v.autoplay = true;
        v.style.position = 'fixed';
        v.style.top = '-1px';
        v.style.left = '-1px';
        v.style.width = '1px';
        v.style.height = '1px';
        v.style.opacity = '0';
        v.style.pointerEvents = 'none';
        v.style.zIndex = '-1';
        document.body.appendChild(v);
        videoRef.current = v;
      }
      videoRef.current.srcObject = stream;
      await new Promise(resolve => {
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play().then(resolve).catch(resolve);
        };
      });
      // Give the video a frame to actually start rendering pixels before we
      // let face-api.js try to detect from it. Without this delay, the first
      // few detection attempts return null (video has stream but no decoded
      // frame yet) and face verification falsely fails.
      await new Promise(r => setTimeout(r, 400));
      setPermissionsGranted(p => ({ ...p, webcam: true }));

      // Start snapshot timer (still useful for periodic stills — quick admin review)
      snapshotTimerRef.current = setInterval(() => {
        captureSnapshot('periodic').catch(() => {});
      }, SNAPSHOT_INTERVAL_MS);

      // ── Tier 2.5: Start webcam VIDEO recording (Option B) ──
      // Records the webcam stream as a video file for the entire test.
      // Uploaded separately to Cloudinary on test end as 'webcamRecordingUrl'.
      // This gives admins full video footage of the student's face, not just
      // 30s snapshots. Storage cost: ~500MB per 5h test at 640x480 @ 5fps.
      //
      // mimeType: prefer VP9 → VP8 → H.264 → default. Safari doesn't support
      // webm at all (returns video/mp4). Falling through the list picks the
      // best codec the browser supports instead of throwing.
      try {
        webcamChunksRef.current = [];
        const pickMime = () => {
          const candidates = [
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm;codecs=h264',
            'video/webm',
            'video/mp4',
          ];
          for (const m of candidates) {
            if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) {
              return m;
            }
          }
          return '';  // let the browser pick
        };
        const mime = pickMime();
        const recorderOpts = { videoBitsPerSecond: 200000 };  // 200kbps — low quality, small file
        if (mime) recorderOpts.mimeType = mime;
        const webcamRecorder = new MediaRecorder(stream, recorderOpts);
        webcamRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) webcamChunksRef.current.push(e.data);
        };
        webcamRecorder.start(5000);  // collect data every 5s
        webcamRecorderRef.current = webcamRecorder;
      } catch (recErr) {
        console.warn('[proctoring] webcam video recording failed (snapshots still active):', recErr?.message);
      }

      return true;
    } catch (err) {
      console.error('[proctoring] webcam start failed:', err);
      return false;
    }
  }, [captureSnapshot]);

  // ── Start Tier 4: Screen recording ──
  const startScreenRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },  // low framerate to keep file size down
        audio: false
      });
      screenStreamRef.current = stream;

      // Stop recording if user stops sharing via browser UI
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        addViolation('screen_share_stopped', 'You stopped sharing your screen');
      });

      // Pick the best supported mimeType (Safari doesn't support webm).
      const pickScreenMime = () => {
        const candidates = [
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm;codecs=h264',
          'video/webm',
          'video/mp4',
        ];
        for (const m of candidates) {
          if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) {
            return m;
          }
        }
        return '';
      };
      const screenMime = pickScreenMime();
      const screenOpts = {};
      if (screenMime) screenOpts.mimeType = screenMime;
      const recorder = new MediaRecorder(stream, screenOpts);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.start(1000); // collect data every 1s
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setPermissionsGranted(p => ({ ...p, screen: true }));
      return true;
    } catch (err) {
      console.error('[proctoring] screen recording start failed:', err);
      // Don't return false — the test can still proceed without screen recording.
      // The session timer (started in startProctoring) will still tick.
      return false;
    }
  }, [addViolation]);

  // ── Tier 3: Face verification at start (face-api.js — browser-based, free) ──
  // Loads face-api.js models, captures a selfie from the webcam, computes a
  // 128-dim descriptor, and compares it against the student's stored descriptor
  // (fetched from /api/student/face-descriptor). If no stored descriptor exists,
  // we fail OPEN (verification skipped) and capture snapshots for admin review.
  const verifyFace = useCallback(async () => {
    setFaceVerified(null);
    setFaceVerifyError('');
    try {
      // 1. Load face-api.js models (cached after first load)
      const modelsOk = await faceDetection.loadModels();
      if (!modelsOk) {
        // Models failed to load — fail OPEN (test still proceeds)
        console.warn('[proctoring] face-api models failed to load — skipping verification');
        setFaceVerified(true);
        setFaceVerifyError('');
        return true;
      }

      // 2. Capture a selfie from the webcam stream
      const stream = webcamStreamRef.current;
      const video = videoRef.current;
      if (!stream || !video) {
        setFaceVerified(false);
        setFaceVerifyError('Webcam not available for face verification');
        return false;
      }

      // 2.5. Make sure the video is actually playing. If the stream was just
      // attached, the video may not have decoded a frame yet. We wait for
      // readyState >= 2 (HAVE_CURRENT_DATA) before trying to detect.
      // This fixes the issue where face verification fails on the first
      // attempt because the video element has the stream but no decoded
      // pixels yet.
      const waitForVideoReady = async (maxWaitMs = 5000) => {
        const start = Date.now();
        while (video.readyState < 2 && Date.now() - start < maxWaitMs) {
          await new Promise(r => setTimeout(r, 100));
        }
        // Also make sure videoWidth > 0 (some browsers report readyState=2
        // before the dimensions are available, which breaks canvas.drawImage)
        while ((!video.videoWidth || !video.videoHeight) && Date.now() - start < maxWaitMs) {
          await new Promise(r => setTimeout(r, 100));
        }
        return video.readyState >= 2 && video.videoWidth > 0;
      };
      const ready = await waitForVideoReady();
      if (!ready) {
        console.warn('[proctoring] webcam video not ready after 5s — retrying anyway');
      }

      // 3. Wait for face-api.js to detect a face in the video (retry for up to 15s)
      // Increased from 10s to 15s because the off-screen video element can
      // take longer to start producing decodable frames on slower machines.
      let detection = null;
      let lastErrorMsg = '';
      for (let attempt = 0; attempt < 30; attempt++) {
        try {
          detection = await faceDetection.detectSingleFace(video);
        } catch (detectErr) {
          lastErrorMsg = detectErr?.message || 'detection error';
          detection = null;
        }
        if (detection) break;
        await new Promise(r => setTimeout(r, 500));
      }
      if (!detection) {
        setFaceVerified(false);
        setFaceVerifyError(
          lastErrorMsg
            ? `Face detection failed: ${lastErrorMsg}. Please refresh and try again.`
            : 'No face detected in camera after 15 seconds. Please check your lighting and camera, then refresh.'
        );
        return false;
      }

      // 4. Compute the 128-dim descriptor
      const liveDescriptor = detection.descriptor;
      if (!liveDescriptor) {
        setFaceVerified(false);
        setFaceVerifyError('Could not compute face descriptor. Please try again with better lighting.');
        return false;
      }

      // 5. Fetch the student's stored descriptor from the server
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/student/face-descriptor', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.data?.hasDescriptor || !response.data?.descriptor) {
        // No stored descriptor — student hasn't enrolled their face yet.
        // Fail OPEN: store this descriptor as their enrollment (self-enroll on first test).
        // This way, future tests will compare against this baseline.
        await axios.post('/api/student/face-descriptor', {
          descriptor: faceDetection.descriptorToArray(liveDescriptor)
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('[proctoring] no stored face descriptor — enrolled this selfie as baseline');
        setFaceVerified(true);
        setFaceVerifyError('');
        return true;
      }

      // 6. Compare live descriptor against stored descriptor.
      // Use a slightly more lenient threshold (0.55) — face-api.js docs say
      // 0.50 is the "strict" threshold, but in practice webcam lighting + the
      // tiny_face_detector model (which is less accurate than ssd_mobilenetv1)
      // produce descriptors that drift by ~0.05 between captures. 0.55 still
      // rejects imposters (typical imposter distance is 0.7-1.0) while
      // reducing false rejections for the same student.
      const storedDescriptor = faceDetection.arrayToDescriptor(response.data.descriptor);
      const { match, distance } = faceDetection.compareDescriptors(liveDescriptor, storedDescriptor, 0.55);

      if (match) {
        setFaceVerified(true);
        setFaceVerifyError('');
        console.log(`[proctoring] face verified (distance: ${distance.toFixed(3)})`);
        return true;
      } else {
        setFaceVerified(false);
        setFaceVerifyError(`Face verification failed (distance: ${distance.toFixed(2)}, threshold: 0.55). Please ensure good lighting and remove glasses/hats.`);
        return false;
      }
    } catch (err) {
      console.error('[proctoring] face verification failed:', err);
      // Fail OPEN on any error — test still proceeds with snapshots
      setFaceVerified(true);
      setFaceVerifyError('');
      return true;
    }
  }, [faceDetection]);

  // ── Continuous face presence monitoring during the test ──
  // Every 2s, detect faces in the webcam stream. If no face is detected for
  // 30 consecutive seconds, fire a violation. If 2+ faces detected, fire a
  // violation immediately (someone else in frame).
  const startFaceMonitoring = useCallback(() => {
    if (faceMonitorTimerRef.current) return;  // already running
    lastFaceSeenRef.current = Date.now();
    faceMissingSinceRef.current = null;

    faceMonitorTimerRef.current = setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      const detections = await faceDetection.detectFromVideo(video);
      const now = Date.now();

      if (detections.length === 0) {
        // No face — start or continue the missing-face timer
        if (!faceMissingSinceRef.current) {
          faceMissingSinceRef.current = now;
        }
        const missingMs = now - faceMissingSinceRef.current;
        if (missingMs >= FACE_PRESENCE_GRACE_MS) {
          addViolation('no_face', 'No face detected for 30 seconds. Please position yourself in front of the camera.');
          // Reset the timer so we don't fire repeatedly
          faceMissingSinceRef.current = now;
        }
      } else if (detections.length > 1) {
        // Multiple faces — immediate violation
        addViolation('multiple_faces', `Multiple faces detected (${detections.length}). Only the registered student should be in frame.`);
        lastFaceSeenRef.current = now;
        faceMissingSinceRef.current = null;
      } else {
        // Exactly 1 face — good state
        lastFaceSeenRef.current = now;
        faceMissingSinceRef.current = null;
      }
    }, FACE_MONITOR_INTERVAL_MS);
  }, [faceDetection, addViolation]);

  const stopFaceMonitoring = useCallback(() => {
    if (faceMonitorTimerRef.current) {
      clearInterval(faceMonitorTimerRef.current);
      faceMonitorTimerRef.current = null;
    }
  }, []);

  // ── Request fullscreen ──
  const requestFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen();
      setPermissionsGranted(p => ({ ...p, fullscreen: true }));
      return true;
    } catch (err) {
      console.error('[proctoring] fullscreen request failed:', err);
      return false;
    }
  }, []);

  // ── Start everything (called by ProctoringStartModal when user clicks "Start") ──
  const startProctoring = useCallback(async () => {
    if (active) return;
    try {
      // 1. Request fullscreen (non-blocking — don't fail if denied)
      await requestFullscreen().catch(() => {});

      // 2. Start webcam (if denied, proceed without — snapshots will be skipped)
      const webcamOk = await startWebcam().catch(() => false);

      // 3. Start screen recording (non-blocking — don't fail if denied)
      await startScreenRecording().catch(() => {});

      // 4. Verify face — with a 30-second timeout so it never gets stuck
      const faceOk = await Promise.race([
        verifyFace(),
        new Promise((resolve) => setTimeout(() => {
          console.warn('[proctoring] face verification timed out after 30s — proceeding anyway');
          resolve(true); // fail OPEN on timeout
        }, 30000))
      ]);

      // 5. Start session timer + browser lockdown + face monitoring
      startBrowserLockdown();
      startFaceMonitoring();
      const sessionStartedAt = Date.now();
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - sessionStartedAt) / 1000));
      }, 1000);
      setIsRecording(true);
      setActive(true);
      setShowStartModal(false);
    } catch (err) {
      console.error('[proctoring] startProctoring failed:', err);
      // If anything throws, still activate proctoring (fail OPEN)
      startBrowserLockdown();
      const sessionStartedAt = Date.now();
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - sessionStartedAt) / 1000));
      }, 1000);
      setIsRecording(true);
      setActive(true);
      setShowStartModal(false);
    }
  }, [active, requestFullscreen, startWebcam, startScreenRecording, verifyFace, startBrowserLockdown, startFaceMonitoring]);

  // ── Finalize: stop recording + upload + capture final snapshot ──
  const finalize = useCallback(async () => {
    // Capture final snapshot
    try { await captureSnapshot('final'); } catch {}
    // Stop face presence monitoring
    stopFaceMonitoring();
    // Stop snapshot timer
    if (snapshotTimerRef.current) {
      clearInterval(snapshotTimerRef.current);
      snapshotTimerRef.current = null;
    }
    // Stop recording timer
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    // ── Stop webcam video recorder (Tier 2.5) ──
    // Robust against unmount: if the stream was already stopped by cleanup,
    // the recorder may already be 'inactive' or transitioning. We use a
    // 5s timeout fallback so finalize() never hangs when running as a
    // detached background promise after navigation.
    if (webcamRecorderRef.current && webcamRecorderRef.current.state !== 'inactive') {
      await new Promise(resolve => {
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        const rec = webcamRecorderRef.current;
        if (!rec || rec.state === 'inactive') { finish(); return; }
        rec.onstop = finish;
        try { rec.stop(); } catch { finish(); }
        setTimeout(finish, 5000); // never hang forever
      });
    }

    // Stop screen recording + upload
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      await new Promise(resolve => {
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        const rec = mediaRecorderRef.current;
        if (!rec || rec.state === 'inactive') { finish(); return; }
        rec.onstop = finish;
        try { rec.stop(); } catch { finish(); }
        setTimeout(finish, 5000); // never hang forever
      });
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
    }
    setIsRecording(false);

    // Upload the screen recording
    if (recordedChunksRef.current.length > 0) {
      try {
        // Use the mimeType the recorder was actually created with. Falling
        // back to video/webm is fine for Chrome/Firefox; for Safari we'll
        // have used video/mp4.
        const screenMime = (mediaRecorderRef.current && mediaRecorderRef.current.mimeType) || 'video/webm';
        const blob = new Blob(recordedChunksRef.current, { type: screenMime });
        const reader = new FileReader();
        const dataUrl = await new Promise(resolve => {
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
        const token = localStorage.getItem('token');
        await axios.post('/api/student/proctoring/recording', {
          testId: testIdRef.current,
          recording: dataUrl,
          recordingType: 'screen',   // identifies this as the screen recording
          durationSeconds: recordingDuration,
          violations,
          snapshotCount,
          timestamp: new Date().toISOString()
        }, {
          headers: { Authorization: `Bearer ${token}` },
          maxBodyLength: Infinity,
          maxContentLength: Infinity
        });
      } catch (err) {
        console.warn('[proctoring] screen recording upload failed:', err?.message);
      }
    }

    // ── Upload the webcam video recording (Tier 2.5) ──
    if (webcamChunksRef.current.length > 0) {
      try {
        const webcamMime = (webcamRecorderRef.current && webcamRecorderRef.current.mimeType) || 'video/webm';
        const blob = new Blob(webcamChunksRef.current, { type: webcamMime });
        const reader = new FileReader();
        const dataUrl = await new Promise(resolve => {
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
        const token = localStorage.getItem('token');
        await axios.post('/api/student/proctoring/recording', {
          testId: testIdRef.current,
          recording: dataUrl,
          recordingType: 'webcam',   // identifies this as the webcam recording
          durationSeconds: recordingDuration,
          timestamp: new Date().toISOString()
        }, {
          headers: { Authorization: `Bearer ${token}` },
          maxBodyLength: Infinity,
          maxContentLength: Infinity
        });
      } catch (err) {
        console.warn('[proctoring] webcam recording upload failed:', err?.message);
      }
    }

    // Stop webcam stream
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach(t => t.stop());
      webcamStreamRef.current = null;
    }

    // Exit fullscreen
    if (document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch {}
    }
  }, [captureSnapshot, recordingDuration, violations, snapshotCount, stopFaceMonitoring]);

  // ── When enabled becomes true, show the start modal ──
  // Honors the global kill switch: if PROCTORING_ENABLED is false, this
  // effect is a no-op and the modal never shows.
  useEffect(() => {
    if (effectivelyEnabled && !active && !showStartModal && startConsent === false) {
      setShowStartModal(true);
    }
  }, [effectivelyEnabled, active, showStartModal, startConsent]);

  // ── Cleanup on unmount ──
  useEffect(() => {
    return () => {
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (faceMonitorTimerRef.current) clearInterval(faceMonitorTimerRef.current);
      if (webcamStreamRef.current) {
        webcamStreamRef.current.getTracks().forEach(t => t.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach(t => t.stop());
      }
      if (videoRef.current?.parentNode) {
        videoRef.current.parentNode.removeChild(videoRef.current);
      }
      if (document.fullscreenElement) {
        try { document.exitFullscreen(); } catch {}
      }
    };
  }, []);

  // ── Detect fullscreen exit during proctoring ──
  useEffect(() => {
    if (!active) return;
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        addViolation('fullscreen_exit', 'You exited fullscreen mode');
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [active, addViolation]);

  return {
    active,
    showStartModal,
    startConsent,
    setStartConsent,
    faceVerified,
    faceVerifyError,
    permissionsGranted,
    violations,
    warningLevel,
    snapshotCount,
    isRecording,
    recordingDuration,
    startProctoring,
    finalize,
    verifyFace,            // exposed so modal can retry face verification
    requestFullscreen      // exposed so modal can retry fullscreen
  };
}
