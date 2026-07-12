/**
 * ProctoringStartModal — full-screen modal shown before a proctored test starts.
 *
 * Collects user consent, requests permissions (fullscreen, webcam, screen),
 * runs face verification (Tier 3), and only calls `proctor.startProctoring`
 * once everything passes.
 *
 * If face verification fails, user can retry or cancel (cancel returns them
 * to dashboard).
 */

import React, { useState } from 'react';

export default function ProctoringStartModal({ proctor, onCancel }) {
  const [step, setStep] = useState('consent'); // 'consent' | 'permissions' | 'verifying' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  const handleConsent = () => {
    setStep('permissions');
  };

  const handleStart = async () => {
    setStep('verifying');
    setErrorMsg('');
    try {
      await proctor.startProctoring();
      // If we got here, everything passed and proctor.active is now true
      // Modal will be hidden by parent because showStartModal flips to false
    } catch (err) {
      setStep('error');
      setErrorMsg(err?.message || 'Failed to start proctoring');
    }
  };

  const handleRetry = () => {
    setStep('consent');
    setErrorMsg('');
  };

  // If face verification failed, DON'T immediately show error — let startProctoring()
  // handle it with its 30s timeout + fail-open logic. Only show error if
  // startProctoring has finished (proctor.active is still false AND showStartModal
  // is still true after a long delay).
  React.useEffect(() => {
    if (proctor.faceVerified === false && step === 'verifying') {
      // Wait 35 seconds (30s face verify timeout + 5s buffer) before showing error.
      // startProctoring should have activated by then if it's going to.
      const timer = setTimeout(() => {
        if (!proctor.active && proctor.showStartModal) {
          setStep('error');
          setErrorMsg(proctor.faceVerifyError || 'Face verification failed. Please try again or contact support.');
        }
      }, 35000);
      return () => clearTimeout(timer);
    }
  }, [proctor.faceVerified, proctor.faceVerifyError, proctor.active, proctor.showStartModal, step]);

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.85)', zIndex: 9999,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        background: '#fff', borderRadius: '12px', maxWidth: '540px', width: '100%',
        maxHeight: '90vh', overflowY: 'auto', padding: '32px'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '64px', height: '64px', borderRadius: '50%',
            background: '#fef3c7', display: 'inline-flex', alignItems: 'center',
            justifyContent: 'center', marginBottom: '12px'
          }}>
            <i className="fas fa-shield-alt" style={{ fontSize: '28px', color: '#d97706' }} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e293b', marginBottom: '6px' }}>
            Proctored Assessment
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            This test is monitored to ensure academic integrity
          </p>
        </div>

        {/* ── STEP: CONSENT ── */}
        {step === 'consent' && (
          <>
            <div style={{
              background: '#fef3c7', border: '1px solid #f59e0b',
              borderRadius: '8px', padding: '14px', marginBottom: '16px'
            }}>
              <div style={{ fontWeight: 700, color: '#92400e', marginBottom: '8px', fontSize: '0.85rem' }}>
                <i className="fas fa-exclamation-triangle" /> What will be monitored:
              </div>
              <ul style={{ margin: 0, paddingLeft: '20px', color: '#78350f', fontSize: '0.82rem', lineHeight: '1.7' }}>
                <li><strong>Browser lockdown</strong> — fullscreen required, tab-switching detected, right-click/copy/paste disabled</li>
                <li><strong>Webcam snapshots</strong> — every 30 seconds, plus one on every violation</li>
                <li><strong>Face verification</strong> — your face will be matched against your profile photo at start</li>
                <li><strong>Screen recording</strong> — your entire screen is recorded for the test duration</li>
              </ul>
            </div>

            <div style={{
              background: '#fee2e2', border: '1px solid #dc2626',
              borderRadius: '8px', padding: '14px', marginBottom: '16px'
            }}>
              <div style={{ fontWeight: 700, color: '#991b1b', marginBottom: '8px', fontSize: '0.85rem' }}>
                <i className="fas fa-ban" /> Violations will trigger:
              </div>
              <ol style={{ margin: 0, paddingLeft: '20px', color: '#7f1d1d', fontSize: '0.82rem', lineHeight: '1.7' }}>
                <li><strong>1st violation</strong> — warning shown</li>
                <li><strong>2nd violation</strong> — final warning shown</li>
                <li><strong>3rd violation</strong> — test auto-submitted immediately</li>
              </ol>
            </div>

            <label style={{
              display: 'flex', alignItems: 'flex-start', gap: '10px',
              padding: '12px', background: '#f1f5f9', borderRadius: '8px',
              marginBottom: '20px', cursor: 'pointer'
            }}>
              <input
                type="checkbox"
                checked={proctor.startConsent}
                onChange={(e) => proctor.setStartConsent(e.target.checked)}
                style={{ marginTop: '3px', width: '18px', height: '18px' }}
              />
              <span style={{ fontSize: '0.85rem', color: '#1e293b', lineHeight: '1.5' }}>
                I understand and consent to webcam monitoring, screen recording, face verification, and browser lockdown for the duration of this test. I confirm I am the registered student and will not use unauthorized materials.
              </span>
            </label>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={onCancel}
                style={{
                  flex: 1, padding: '12px', border: '1px solid #cbd5e1',
                  background: '#fff', borderRadius: '8px', fontWeight: 700,
                  color: '#475569', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConsent}
                disabled={!proctor.startConsent}
                style={{
                  flex: 2, padding: '12px', border: 'none',
                  background: proctor.startConsent ? '#4338ca' : '#cbd5e1',
                  color: '#fff', borderRadius: '8px', fontWeight: 700,
                  cursor: proctor.startConsent ? 'pointer' : 'not-allowed'
                }}
              >
                Continue →
              </button>
            </div>
          </>
        )}

        {/* ── STEP: PERMISSIONS ── */}
        {step === 'permissions' && (
          <>
            <div style={{ marginBottom: '20px' }}>
              <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '16px' }}>
                When you click "Start Test", your browser will ask for three permissions.
                <strong> You must allow all three</strong> or the test cannot proceed.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <PermissionItem icon="expand" label="Fullscreen" desc="Required to lock the browser" />
                <PermissionItem icon="camera" label="Webcam access" desc="For snapshots + face verification" />
                <PermissionItem icon="desktop" label="Screen sharing" desc="For recording the test session" />
              </div>
            </div>

            <div style={{
              background: '#dbeafe', border: '1px solid #3b82f6',
              borderRadius: '8px', padding: '12px', marginBottom: '20px',
              fontSize: '0.82rem', color: '#1e3a8a'
            }}>
              <i className="fas fa-info-circle" /> <strong>Tip:</strong> Make sure you're in a quiet, well-lit room with your face clearly visible to the camera.
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setStep('consent')}
                style={{
                  flex: 1, padding: '12px', border: '1px solid #cbd5e1',
                  background: '#fff', borderRadius: '8px', fontWeight: 700,
                  color: '#475569', cursor: 'pointer'
                }}
              >
                Back
              </button>
              <button
                onClick={handleStart}
                style={{
                  flex: 2, padding: '12px', border: 'none',
                  background: '#16a34a', color: '#fff', borderRadius: '8px',
                  fontWeight: 700, cursor: 'pointer'
                }}
              >
                Start Test →
              </button>
            </div>
          </>
        )}

        {/* ── STEP: VERIFYING ── */}
        {step === 'verifying' && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{
              width: '56px', height: '56px', borderRadius: '50%',
              border: '4px solid #e0e7ff', borderTopColor: '#4338ca',
              margin: '0 auto 20px', animation: 'spin 1s linear infinite'
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <h3 style={{ fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>
              Verifying your identity…
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
              Please look directly at the camera and don't move
            </p>
          </div>
        )}

        {/* ── STEP: ERROR ── */}
        {step === 'error' && (
          <>
            <div style={{
              background: '#fee2e2', border: '1px solid #dc2626',
              borderRadius: '8px', padding: '16px', marginBottom: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <i className="fas fa-times-circle" style={{ color: '#dc2626', fontSize: '20px' }} />
                <strong style={{ color: '#991b1b' }}>Cannot start test</strong>
              </div>
              <p style={{ color: '#7f1d1d', fontSize: '0.85rem', margin: 0 }}>
                {errorMsg || 'An unknown error occurred'}
              </p>
            </div>

            <div style={{
              background: '#f1f5f9', borderRadius: '8px', padding: '12px',
              marginBottom: '20px', fontSize: '0.8rem', color: '#475569'
            }}>
              <strong>Common fixes:</strong>
              <ul style={{ margin: '6px 0 0 20px', lineHeight: '1.7' }}>
                <li>Make sure your face is well-lit and centered in the camera</li>
                <li>Remove sunglasses, hats, or face coverings</li>
                <li>If your profile photo is outdated, update it in your account settings</li>
                <li>Try refreshing the page and starting again</li>
              </ul>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={onCancel}
                style={{
                  flex: 1, padding: '12px', border: '1px solid #cbd5e1',
                  background: '#fff', borderRadius: '8px', fontWeight: 700,
                  color: '#475569', cursor: 'pointer'
                }}
              >
                Back to Dashboard
              </button>
              <button
                onClick={handleRetry}
                style={{
                  flex: 1, padding: '12px', border: 'none',
                  background: '#4338ca', color: '#fff', borderRadius: '8px',
                  fontWeight: 700, cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PermissionItem({ icon, label, desc }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '12px',
      padding: '12px', background: '#f8fafc', borderRadius: '8px',
      border: '1px solid #e2e8f0'
    }}>
      <div style={{
        width: '36px', height: '36px', borderRadius: '8px',
        background: '#eef2ff', display: 'flex', alignItems: 'center',
        justifyContent: 'center', color: '#4338ca', fontSize: '14px'
      }}>
        <i className={`fas fa-${icon}`} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.85rem' }}>{label}</div>
        <div style={{ color: '#64748b', fontSize: '0.75rem' }}>{desc}</div>
      </div>
    </div>
  );
}
