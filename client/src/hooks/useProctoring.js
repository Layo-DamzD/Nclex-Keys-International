/**
 * useProctoring — top-notch proctoring hook for NCLEX Keys International.
 *
 * Implements 4 tiers of protection (all active when `enabled` is true):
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

const MAX_VIOLATIONS_BEFORE_SUBMIT = 3;
const SNAPSHOT_INTERVAL_MS = 30000; // 30 seconds
const SNAPSHOT_QUALITY = 0.6;       // JPEG quality (0..1)
const SNAPSHOT_MAX_WIDTH = 640;     // downscale for upload speed

export default function useProctoring({ enabled, testId, onAutoSubmit }) {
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
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const snapshotTimerRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const autoSubmittedRef = useRef(false);
  const testIdRef = useRef(testId);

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
    // Detect tab-switch / window blur
    const onVisibilityChange = () => {
      if (document.hidden) {
        addViolation('tab_switch', 'You switched away from the test window');
      }
    };
    const onBlur = () => {
      addViolation('window_blur', 'Test window lost focus');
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
      // Create hidden video element to hold the stream
      if (!videoRef.current) {
        const v = document.createElement('video');
        v.style.display = 'none';
        v.muted = true;
        v.playsInline = true;
        document.body.appendChild(v);
        videoRef.current = v;
      }
      videoRef.current.srcObject = stream;
      await new Promise(resolve => {
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play().then(resolve).catch(resolve);
        };
      });
      setPermissionsGranted(p => ({ ...p, webcam: true }));

      // Start snapshot timer
      snapshotTimerRef.current = setInterval(() => {
        captureSnapshot('periodic').catch(() => {});
      }, SNAPSHOT_INTERVAL_MS);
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

      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.start(1000); // collect data every 1s
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setPermissionsGranted(p => ({ ...p, screen: true }));

      // Track recording duration
      const startedAt = Date.now();
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - startedAt) / 1000));
      }, 1000);
      return true;
    } catch (err) {
      console.error('[proctoring] screen recording start failed:', err);
      return false;
    }
  }, [addViolation]);

  // ── Tier 3: Face verification at start (Luxand via server) ──
  const verifyFace = useCallback(async () => {
    setFaceVerified(null);
    setFaceVerifyError('');
    try {
      // Capture a selfie from the webcam stream
      const stream = webcamStreamRef.current;
      const video = videoRef.current;
      if (!stream || !video) {
        setFaceVerified(false);
        setFaceVerifyError('Webcam not available for face verification');
        return false;
      }
      if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const selfie = canvas.toDataURL('image/jpeg', 0.8);

      const token = localStorage.getItem('token');
      const response = await axios.post('/api/student/proctoring/verify-face', {
        testId: testIdRef.current,
        selfie
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const verified = Boolean(response?.data?.verified);
      const score = Number(response?.data?.score || 0);
      setFaceVerified(verified);
      if (!verified) {
        setFaceVerifyError(response?.data?.message || `Face verification failed (score: ${score.toFixed(2)})`);
      }
      return verified;
    } catch (err) {
      console.error('[proctoring] face verification failed:', err);
      setFaceVerified(false);
      setFaceVerifyError(err?.response?.data?.message || err?.message || 'Face verification error');
      return false;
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
    // 1. Request fullscreen
    await requestFullscreen();
    // 2. Start webcam
    const webcamOk = await startWebcam();
    if (!webcamOk) {
      setFaceVerified(false);
      setFaceVerifyError('Webcam access is required for proctored tests');
      return;
    }
    // 3. Start screen recording
    await startScreenRecording();
    // 4. Verify face
    const faceOk = await verifyFace();
    if (!faceOk) {
      // Don't activate proctoring — caller will show error in modal
      return;
    }
    // 5. Activate browser lockdown
    startBrowserLockdown();
    setActive(true);
    setShowStartModal(false);
  }, [active, requestFullscreen, startWebcam, startScreenRecording, verifyFace, startBrowserLockdown]);

  // ── Finalize: stop recording + upload + capture final snapshot ──
  const finalize = useCallback(async () => {
    // Capture final snapshot
    try { await captureSnapshot('final'); } catch {}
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
    // Stop webcam
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach(t => t.stop());
      webcamStreamRef.current = null;
    }
    // Stop screen recording + upload
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      await new Promise(resolve => {
        mediaRecorderRef.current.onstop = () => resolve();
        mediaRecorderRef.current.stop();
      });
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
    }
    setIsRecording(false);

    // Upload the recording
    if (recordedChunksRef.current.length > 0) {
      try {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        // Convert to base64 (chunked if needed) — for now do a single POST
        const reader = new FileReader();
        const dataUrl = await new Promise(resolve => {
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
        const token = localStorage.getItem('token');
        await axios.post('/api/student/proctoring/recording', {
          testId: testIdRef.current,
          recording: dataUrl,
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
        console.warn('[proctoring] recording upload failed:', err?.message);
      }
    }

    // Exit fullscreen
    if (document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch {}
    }
  }, [captureSnapshot, recordingDuration, violations, snapshotCount]);

  // ── When enabled becomes true, show the start modal ──
  useEffect(() => {
    if (enabled && !active && !showStartModal && startConsent === false) {
      setShowStartModal(true);
    }
  }, [enabled, active, showStartModal, startConsent]);

  // ── Cleanup on unmount ──
  useEffect(() => {
    return () => {
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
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
