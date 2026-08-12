/**
 * FaceCapture — reusable component that captures a face descriptor using
 * face-api.js. Used in:
 *   - StudentSignup.jsx (enroll face at registration)
 *   - NewDeviceFaceVerify.jsx (verify face on new device login)
 *
 * Props:
 *   onCapture(descriptor)  — called when a face is successfully captured
 *                              (descriptor is a Float32Array of 128 numbers)
 *   mode                   — 'enroll' (default) or 'verify'
 *   title                  — optional heading override
 *   subtitle               — optional subheading override
 *   buttonText             — optional button text override
 *   showButton             — whether to show the action button (default true)
 *
 * Behavior:
 *   - On mount: requests webcam permission, loads face-api.js models
 *   - Continuously detects faces in the video stream
 *   - Draws green bounding box around detected face
 *   - When user clicks "Capture Face", computes 128-dim descriptor
 *   - Calls onCapture(descriptor) with the Float32Array
 *
 * The parent component is responsible for storing/comparing the descriptor.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import useFaceDetection from '../hooks/useFaceDetection';

export default function FaceCapture({
  onCapture,
  mode = 'enroll',
  title,
  subtitle,
  buttonText,
  showButton = true,
  disabled = false
}) {
  const faceDetection = useFaceDetection();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const detectionIntervalRef = useRef(null);
  const [status, setStatus] = useState('loading'); // loading, ready, error, captured
  const [statusMessage, setStatusMessage] = useState('Requesting camera access...');
  const [faceDetected, setFaceDetected] = useState(false);
  const [capturedDescriptor, setCapturedDescriptor] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const isEnroll = mode === 'enroll';

  // Default text based on mode
  const defaultTitle = isEnroll ? 'Face Enrollment' : 'Face Verification';
  const defaultSubtitle = isEnroll
    ? 'Position your face in the frame below. This will be used to verify your identity on future logins.'
    : 'Position your face in the frame below to verify your identity.';
  const defaultButtonText = isEnroll ? 'Capture Face & Continue' : 'Verify Identity';

  // Start webcam + face detection
  useEffect(() => {
    let mounted = true;

    const startCamera = async () => {
      try {
        setStatusMessage('Loading face detection models...');
        const modelsOk = await faceDetection.loadModels();
        if (!mounted) return;
        if (!modelsOk) {
          setStatus('error');
          setErrorMessage(
            'Could not load face detection models. Please check your internet connection and refresh the page. ' +
            'If the problem persists, try a different browser or network.'
          );
          return;
        }

        setStatusMessage('Requesting camera access...');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 480, height: 360, facingMode: 'user' },
          audio: false
        });
        if (!mounted) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await new Promise(resolve => {
            videoRef.current.onloadedmetadata = () => {
              videoRef.current.play().then(resolve).catch(resolve);
            };
          });
        }

        setStatus('ready');
        setStatusMessage(isEnroll
          ? 'Position your face in the frame, then click "Capture Face".'
          : 'Position your face in the frame, then click "Verify Identity".');

        // Start continuous face detection loop (for visual feedback)
        detectionIntervalRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          const detections = await faceDetection.detectFromVideo(videoRef.current);
          if (!mounted) return;

          // Draw bounding boxes on canvas
          if (canvasRef.current && detections.length > 0) {
            faceDetection.drawDetections(
              canvasRef.current,
              detections,
              videoRef.current.videoWidth || 480,
              videoRef.current.videoHeight || 360
            );
          } else if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          }

          setFaceDetected(detections.length === 1);
        }, 500);
      } catch (err) {
        if (!mounted) return;
        console.error('[FaceCapture] camera start failed:', err);
        setStatus('error');
        if (err?.name === 'NotAllowedError') {
          setErrorMessage('Camera access denied. Please allow camera permission and refresh the page.');
        } else if (err?.name === 'NotFoundError') {
          setErrorMessage('No camera found. Please connect a webcam and try again.');
        } else {
          setErrorMessage(err?.message || 'Failed to start camera. Please refresh the page.');
        }
      }
    };

    startCamera();

    return () => {
      mounted = false;
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Capture face descriptor when user clicks the button
  const handleCapture = useCallback(async () => {
    if (!videoRef.current || !faceDetected) return;
    setStatusMessage('Capturing face...');
    try {
      const detection = await faceDetection.detectSingleFace(videoRef.current);
      if (!detection || !detection.descriptor) {
        setErrorMessage('No face detected. Please position your face in the frame and try again.');
        return;
      }
      setCapturedDescriptor(detection.descriptor);
      setStatus('captured');
      setStatusMessage(isEnroll
        ? '✓ Face captured successfully!'
        : '✓ Face captured. Verifying...');
      if (onCapture) {
        onCapture(detection.descriptor);
      }
    } catch (err) {
      setErrorMessage('Failed to capture face. Please try again.');
      console.error('[FaceCapture] capture failed:', err);
    }
  }, [faceDetected, faceDetection, onCapture, isEnroll]);

  // ── ERROR STATE ──
  if (status === 'error') {
    return (
      <div style={{ textAlign: 'center', padding: '24px' }}>
        <div style={{
          width: '64px', height: '64px', borderRadius: '50%',
          background: '#fee2e2', display: 'inline-flex', alignItems: 'center',
          justifyContent: 'center', marginBottom: '12px'
        }}>
          <i className="fas fa-exclamation-triangle" style={{ fontSize: '28px', color: '#dc2626' }} />
        </div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>
          Camera Error
        </h3>
        <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '16px' }}>
          {errorMessage}
        </p>
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: '8px 20px', borderRadius: '8px', border: 'none',
            background: '#4338ca', color: '#fff', fontWeight: 700, cursor: 'pointer'
          }}
        >
          Refresh Page
        </button>
      </div>
    );
  }

  // ── MAIN UI ──
  return (
    <div style={{ textAlign: 'center' }}>
      {title && <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1e293b', marginBottom: '6px' }}>{title}</h3>}
      {!title && <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1e293b', marginBottom: '6px' }}>{defaultTitle}</h3>}

      {subtitle && <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '16px' }}>{subtitle}</p>}
      {!subtitle && <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '16px' }}>{defaultSubtitle}</p>}

      {/* Webcam + overlay canvas */}
      <div style={{
        position: 'relative', display: 'inline-block',
        width: '480px', maxWidth: '100%', aspectRatio: '4/3',
        background: '#000', borderRadius: '12px', overflow: 'hidden',
        border: `3px solid ${faceDetected ? '#10b981' : '#cbd5e1'}`
      }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            transform: 'scaleX(-1)' // mirror for natural feel
          }}
        />
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            transform: 'scaleX(-1)' // mirror canvas to match video
          }}
        />
        {/* Status indicator overlay */}
        <div style={{
          position: 'absolute', top: '8px', left: '8px',
          padding: '4px 10px', borderRadius: '12px',
          background: faceDetected ? 'rgba(16, 185, 129, 0.9)' : 'rgba(100, 116, 139, 0.9)',
          color: '#fff', fontSize: '0.72rem', fontWeight: 700
        }}>
          {faceDetected ? '✓ Face Detected' : 'No Face'}
        </div>
      </div>

      {/* Status message */}
      <p style={{
        marginTop: '12px', fontSize: '0.85rem', fontWeight: 600,
        color: status === 'captured' ? '#16a34a' : '#475569'
      }}>
        {statusMessage}
      </p>

      {/* Capture button */}
      {showButton && (
        <button
          onClick={handleCapture}
          disabled={!faceDetected || disabled || status === 'captured'}
          style={{
            marginTop: '12px', padding: '10px 24px', borderRadius: '8px',
            border: 'none',
            background: (!faceDetected || disabled || status === 'captured') ? '#cbd5e1' : '#4338ca',
            color: '#fff', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
            opacity: (!faceDetected || disabled || status === 'captured') ? 0.6 : 1
          }}
        >
          {status === 'captured' ? '✓ Captured' : (buttonText || defaultButtonText)}
        </button>
      )}
    </div>
  );
}
