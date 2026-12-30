/**
 * NewDeviceFaceVerify — modal shown when a student logs in on a new device.
 *
 * Flow:
 *   1. Student enters email + password on login page
 *   2. Server returns { requiresFaceVerification: true, token, ... }
 *   3. This modal pops up with a FaceCapture component
 *   4. Student captures their face
 *   5. Client fetches stored descriptor + compares
 *   6. If match → mark device as trusted → proceed to dashboard
 *   7. If no match → show "Access Denied" with retry + WhatsApp support
 *   8. After 3 failed attempts → show "try again in 15 min" message
 *      (does NOT actually block — student can close modal and try again later)
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import FaceCapture from './FaceCapture';
import useFaceDetection from '../hooks/useFaceDetection';

const MAX_ATTEMPTS = 3;
const SUPPORT_WHATSAPP = '2347038377480'; // same number used for account lock
const SUPPORT_EMAIL = 'nursingexamkeys@gmail.com';

export default function NewDeviceFaceVerify({ loginResponse, onComplete, onCancel }) {
  const navigate = useNavigate();
  const faceDetection = useFaceDetection();
  const [attempts, setAttempts] = useState(0);
  const [phase, setPhase] = useState('capture'); // 'capture' | 'verifying' | 'failed' | 'locked'
  const [errorMsg, setErrorMsg] = useState('');

  // ── Lockout email notification ──
  // When the student hits 3 failed face-verification attempts on a new
  // device, fire a single POST to /api/student/face-descriptor/notify-face-verify-lockout
  // so the backend can email them a security alert ("someone tried to log
  // in to your account from a new device — login blocked").
  //
  // We use a ref guard to make sure this only fires ONCE per modal session,
  // even if React re-renders the locked phase multiple times. The backend
  // also has its own 5-minute per-user rate limit as a backstop.
  const lockoutNotifyFiredRef = useRef(false);
  useEffect(() => {
    if (phase !== 'locked') return;
    if (lockoutNotifyFiredRef.current) return;
    if (!loginResponse?.token) return;

    lockoutNotifyFiredRef.current = true;
    const deviceLabel = (navigator.userAgent || '').substring(0, 50);

    // Fire-and-forget — we do NOT await this. The UI has already moved on
    // to the "locked" screen and the email send can take a few seconds.
    // Errors are logged but never shown to the user (the email is a
    // silent security notification, not a user action).
    axios.post('/api/student/face-descriptor/notify-face-verify-lockout', {
      deviceLabel
    }, {
      headers: { Authorization: `Bearer ${loginResponse.token}` }
    }).then((resp) => {
      // Successfully requested — backend may or may not have sent the email
      // (cooldown could be active). Either way, no UI action needed.
      console.log('[NewDeviceFaceVerify] lockout notification sent:', resp?.data?.notified ? 'email sent' : 'cooldown active');
    }).catch((err) => {
      // Network/4xx/5xx — log only, don't bother the user.
      console.warn('[NewDeviceFaceVerify] lockout notification failed:', err?.response?.status, err?.message);
    });
  }, [phase, loginResponse]);

  // Get or create a stable deviceId for this browser.
  // IMPORTANT: must use the SAME localStorage key as StudentLogin.jsx + StudentSignup.jsx
  // so the trust-device call uses the same ID the login endpoint evaluated against.
  // (Previously this read 'nclex-device-id', which diverged from the login payload's
  // 'nclexkeys:student-device-id' key → device was added to trustedDevices with a
  // different ID → student got re-challenged on every login.)
  const getDeviceId = useCallback(() => {
    let deviceId = localStorage.getItem('nclexkeys:student-device-id');
    if (!deviceId) {
      deviceId = 'dev-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now().toString(36);
      localStorage.setItem('nclexkeys:student-device-id', deviceId);
    }
    return deviceId;
  }, []);

  // Handle face capture from FaceCapture component
  const handleCapture = useCallback(async (liveDescriptor) => {
    setPhase('verifying');
    setErrorMsg('');
    try {
      // 1. Load models (cached after first load)
      const modelsOk = await faceDetection.loadModels();
      if (!modelsOk) {
        setErrorMsg('Could not load face detection models. Please check your internet connection and refresh the page. If the problem persists, try a different browser or network.');
        setPhase('failed');
        return;
      }

      // 2. Fetch the student's stored descriptor using the temp token
      const response = await axios.get('/api/student/face-descriptor', {
        headers: { Authorization: `Bearer ${loginResponse.token}` }
      });

      if (!response.data?.hasDescriptor || !response.data?.descriptor) {
        // No stored descriptor — shouldn't happen (server only requires face verify
        // when descriptor exists), but handle gracefully
        setErrorMsg('No face descriptor on file. Please contact support.');
        setPhase('failed');
        return;
      }

      // 3. Compare live descriptor vs stored descriptor.
      // Threshold 0.55 — same as useProctoring.js. The tiny_face_detector
      // model produces descriptors that drift by ~0.05 between captures
      // due to webcam lighting variance, so a slightly more lenient
      // threshold reduces false rejections while still rejecting imposters
      // (typical imposter distance is 0.7-1.0).
      const storedDescriptor = faceDetection.arrayToDescriptor(response.data.descriptor);
      const { match, distance } = faceDetection.compareDescriptors(liveDescriptor, storedDescriptor, 0.55);

      if (match) {
        // 4. Mark device as trusted
        const deviceId = getDeviceId();
        await axios.post('/api/student/face-descriptor/trust-device', {
          deviceId,
          deviceLabel: navigator.userAgent.substring(0, 50)
        }, {
          headers: { Authorization: `Bearer ${loginResponse.token}` }
        });

        // 5. Save user data + token to localStorage (same as normal login)
        const userData = {
          _id: loginResponse._id,
          name: loginResponse.name,
          email: loginResponse.email,
          role: 'student',
          token: loginResponse.token
        };
        localStorage.setItem('token', loginResponse.token);
        localStorage.setItem('user', JSON.stringify(userData));

        // 6. Call onComplete so parent can navigate to dashboard
        onComplete(userData);
        return;
      } else {
        // Face didn't match
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        // ── Face event logcat: log the failed attempt to the server ──
        // Fire-and-forget — must never block the verify flow.
        try {
          axios.post('/api/student/face-descriptor/log-verify-failure', {
            attemptNumber: newAttempts,
            distance: typeof distance === 'number' ? Number(distance.toFixed(4)) : null,
            deviceId: getDeviceId(),
            deviceLabel: navigator.userAgent.substring(0, 50)
          }, {
            headers: { Authorization: `Bearer ${loginResponse.token}` }
          }).catch(() => {});
        } catch { /* noop */ }
        if (newAttempts >= MAX_ATTEMPTS) {
          setPhase('locked');
        } else {
          setErrorMsg(`Face does not match. Attempt ${newAttempts} of ${MAX_ATTEMPTS}.`);
          setPhase('failed');
        }
      }
    } catch (err) {
      console.error('[NewDeviceFaceVerify] error:', err);
      setErrorMsg(err?.response?.data?.message || err?.message || 'Verification failed. Please try again.');
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      // Log unexpected errors too (no distance available).
      try {
        axios.post('/api/student/face-descriptor/log-verify-failure', {
          attemptNumber: newAttempts,
          distance: null,
          deviceId: getDeviceId(),
          deviceLabel: navigator.userAgent.substring(0, 50),
          error: String(err?.message || 'unknown_error').slice(0, 200)
        }, {
          headers: { Authorization: `Bearer ${loginResponse.token}` }
        }).catch(() => {});
      } catch { /* noop */ }
      if (newAttempts >= MAX_ATTEMPTS) {
        setPhase('locked');
      } else {
        setPhase('failed');
      }
    }
  }, [attempts, faceDetection, loginResponse, onComplete, getDeviceId]);

  const handleRetry = () => {
    setPhase('capture');
    setErrorMsg('');
  };

  const handleCancel = () => {
    // Don't actually block — just send them back to login page
    if (onCancel) onCancel();
    else navigate('/login');
  };

  const whatsappLink = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(
    'Hello, I am having trouble with face verification on my Nursing Exam Keys International Institute account. Please assist.'
  )}`;
  const emailLink = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Face Verification Issue')}`;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.85)', zIndex: 9999,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '16px'
    }}>
      <div style={{
        background: '#fff', borderRadius: '12px', maxWidth: '560px', width: '100%',
        maxHeight: '95vh', overflowY: 'auto', padding: '24px'
      }}>

        {/* ── CAPTURE PHASE ── */}
        {phase === 'capture' && (
          <>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '50%',
                background: '#fef3c7', display: 'inline-flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: '8px'
              }}>
                <i className="fas fa-shield-alt" style={{ fontSize: '24px', color: '#d97706' }} />
              </div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1e293b', marginBottom: '4px' }}>
                New Device Detected
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
                Please verify your identity to access your account on this device.
              </p>
            </div>
            <FaceCapture
              mode="verify"
              onCapture={handleCapture}
              buttonText="Verify Identity"
            />
            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <button
                onClick={handleCancel}
                style={{
                  padding: '6px 16px', border: 'none', background: 'transparent',
                  color: '#64748b', fontSize: '0.82rem', cursor: 'pointer', textDecoration: 'underline'
                }}
              >
                Back to Login
              </button>
            </div>
          </>
        )}

        {/* ── VERIFYING PHASE ── */}
        {phase === 'verifying' && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '50%',
              border: '4px solid #e0e7ff', borderTopColor: '#4338ca',
              margin: '0 auto 16px', animation: 'spin 1s linear infinite'
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <h3 style={{ fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>
              Verifying your identity…
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
              Please wait while we compare your face
            </p>
          </div>
        )}

        {/* ── FAILED PHASE (attempts remaining) ── */}
        {phase === 'failed' && (
          <>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '50%',
                background: '#fee2e2', display: 'inline-flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: '8px'
              }}>
                <i className="fas fa-times-circle" style={{ fontSize: '28px', color: '#dc2626' }} />
              </div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1e293b', marginBottom: '8px' }}>
                Face Does Not Match
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '4px' }}>
                {errorMsg}
              </p>
              <p style={{ color: '#94a3b8', fontSize: '0.78rem' }}>
                Attempts remaining: {MAX_ATTEMPTS - attempts} of {MAX_ATTEMPTS}
              </p>
            </div>

            <div style={{
              background: '#f1f5f9', borderRadius: '8px', padding: '12px',
              marginBottom: '16px', fontSize: '0.8rem', color: '#475569'
            }}>
              <strong>Tips for successful verification:</strong>
              <ul style={{ margin: '6px 0 0 20px', lineHeight: '1.7' }}>
                <li>Ensure you're in a well-lit room</li>
                <li>Face the camera directly</li>
                <li>Remove glasses, hats, or face coverings</li>
                <li>Position your face inside the frame</li>
              </ul>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={handleCancel}
                style={{
                  flex: 1, padding: '10px', border: '1px solid #cbd5e1',
                  background: '#fff', borderRadius: '8px', fontWeight: 700,
                  color: '#475569', cursor: 'pointer'
                }}
              >
                Back to Login
              </button>
              <button
                onClick={handleRetry}
                style={{
                  flex: 2, padding: '10px', border: 'none',
                  background: '#4338ca', color: '#fff', borderRadius: '8px',
                  fontWeight: 700, cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          </>
        )}

        {/* ── LOCKED PHASE (3 attempts used) ── */}
        {phase === 'locked' && (
          <>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '50%',
                background: '#fee2e2', display: 'inline-flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: '8px'
              }}>
                <i className="fas fa-lock" style={{ fontSize: '24px', color: '#dc2626' }} />
              </div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1e293b', marginBottom: '6px' }}>
                Face Verification Failed
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '4px' }}>
                You've used all {MAX_ATTEMPTS} attempts.
              </p>
              <p style={{ color: '#dc2626', fontSize: '0.9rem', fontWeight: 700, marginBottom: '4px' }}>
                Please try again in 15 minutes.
              </p>
            </div>

            <div style={{
              background: '#f1f5f9', borderRadius: '8px', padding: '14px',
              marginBottom: '16px', fontSize: '0.82rem', color: '#475569'
            }}>
              <strong>Need help?</strong> Contact our support team and we'll get you back in:
              <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 12px', background: '#25D366', color: '#fff',
                    borderRadius: '8px', textDecoration: 'none', fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  <i className="fab fa-whatsapp" style={{ fontSize: '18px' }} />
                  Chat on WhatsApp
                </a>
                <a
                  href={emailLink}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 12px', background: '#4338ca', color: '#fff',
                    borderRadius: '8px', textDecoration: 'none', fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  <i className="fas fa-envelope" style={{ fontSize: '14px' }} />
                  Email Support
                </a>
              </div>
            </div>

            <button
              onClick={handleCancel}
              style={{
                width: '100%', padding: '10px', border: '1px solid #cbd5e1',
                background: '#fff', borderRadius: '8px', fontWeight: 700,
                color: '#475569', cursor: 'pointer'
              }}
            >
              Back to Login
            </button>
          </>
        )}

      </div>
    </div>
  );
}
