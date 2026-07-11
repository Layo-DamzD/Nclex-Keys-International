/**
 * useFaceDetection — face-api.js wrapper for browser-based face detection.
 *
 * Replaces Luxand (paid) with face-api.js (free, runs entirely in browser).
 *
 * Capabilities:
 *   - Load face detection models from /models/
 *   - Detect faces in a video stream (real-time, every ~500ms)
 *   - Compute face descriptors (128-dim vectors) for recognition
 *   - Compare two descriptors using Euclidean distance
 *   - Monitor for face presence violations (no face, multiple faces)
 *
 * Models used (all free, ~5MB total):
 *   - tinyFaceDetector (smallest, fastest — 190KB)
 *   - faceLandmark68Net (face landmarks for descriptor computation — 350KB)
 *   - faceRecognitionNet (128-dim descriptor — 4.2MB)
 *
 * Usage:
 *   const face = useFaceDetection();
 *   await face.loadModels();
 *   const detection = await face.detectFromVideo(videoElement);
 *   const descriptor = await face.computeDescriptor(videoElement);
 *   const isMatch = face.compareDescriptors(desc1, desc2, 0.5);
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import * as faceapi from 'face-api.js';

const MODEL_URL = '/models';
const DISTANCE_THRESHOLD = 0.5;  // lower = stricter match (0.5 is good default)
const DETECTION_INTERVAL_MS = 500;  // detect every 500ms during monitoring

export default function useFaceDetection() {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [error, setError] = useState('');
  const modelsLoadedRef = useRef(false);

  // Load all 3 models. Safe to call multiple times — caches after first load.
  const loadModels = useCallback(async () => {
    if (modelsLoadedRef.current || loadingModels) return true;
    setLoadingModels(true);
    setError('');
    try {
      // face-api.js v0.22.2 loads from URL path
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
      ]);
      modelsLoadedRef.current = true;
      setModelsLoaded(true);
      return true;
    } catch (err) {
      console.error('[face-api] model load failed:', err);
      setError(err?.message || 'Failed to load face detection models');
      return false;
    } finally {
      setLoadingModels(false);
    }
  }, [loadingModels]);

  // Detect all faces in a video element (returns array of detections with landmarks)
  const detectFromVideo = useCallback(async (videoElement) => {
    if (!modelsLoadedRef.current) return [];
    if (!videoElement || videoElement.readyState < 2) return [];
    try {
      const detections = await faceapi
        .detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptors();
      return detections;
    } catch (err) {
      // Silent fail — detection errors during streaming are common (frame not ready)
      return [];
    }
  }, []);

  // Detect a single face (for verification at start)
  const detectSingleFace = useCallback(async (videoElement) => {
    if (!modelsLoadedRef.current) return null;
    if (!videoElement || videoElement.readyState < 2) return null;
    try {
      const detection = await faceapi
        .detectSingleFace(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptor();
      return detection;
    } catch (err) {
      return null;
    }
  }, []);

  // Compute 128-dim face descriptor from a video frame or image
  const computeDescriptor = useCallback(async (videoElement) => {
    const detection = await detectSingleFace(videoElement);
    return detection?.descriptor || null;
  }, [detectSingleFace]);

  // Compare two descriptors. Returns { match, distance }.
  // distance < 0.5 = same person (typically)
  const compareDescriptors = useCallback((desc1, desc2, threshold = DISTANCE_THRESHOLD) => {
    if (!desc1 || !desc2) return { match: false, distance: 1.0 };
    if (desc1.length !== desc2.length) return { match: false, distance: 1.0 };
    const distance = faceapi.euclideanDistance(desc1, desc2);
    return { match: distance < threshold, distance };
  }, []);

  // Convert Float32Array descriptor to regular array (for JSON storage on server)
  const descriptorToArray = useCallback((descriptor) => {
    if (!descriptor) return null;
    return Array.from(descriptor);
  }, []);

  // Convert regular array back to Float32Array (for comparison after loading from server)
  const arrayToDescriptor = useCallback((arr) => {
    if (!arr || !Array.isArray(arr)) return null;
    return new Float32Array(arr);
  }, []);

  // Draw face detection boxes on a canvas (for real-time visual feedback)
  const drawDetections = useCallback((canvasElement, detections, videoWidth, videoHeight) => {
    if (!canvasElement) return;
    const ctx = canvasElement.getContext('2d');
    canvasElement.width = videoWidth;
    canvasElement.height = videoHeight;
    ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    for (const det of detections) {
      const box = det.detection.box;
      const score = det.detection.score;

      // Draw green box around face
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.strokeRect(box.x, box.y, box.width, box.height);

      // Draw score label
      ctx.fillStyle = '#10b981';
      ctx.font = '14px sans-serif';
      ctx.fillText(`Face ${(score * 100).toFixed(0)}%`, box.x, box.y - 5);
    }
  }, []);

  // Start continuous face presence monitoring.
  // Returns a stop function.
  // Callbacks:
  //   onNoFace() — called when no face detected
  //   onMultipleFaces(count) — called when 2+ faces detected
  //   onFacePresent() — called when exactly 1 face detected (good state)
  const startMonitoring = useCallback((videoElement, callbacks = {}) => {
    if (!modelsLoadedRef.current) {
      console.warn('[face-api] models not loaded — call loadModels() first');
      return () => {};
    }
    let stopped = false;
    const intervalId = setInterval(async () => {
      if (stopped) return;
      const detections = await detectFromVideo(videoElement);
      if (stopped) return;
      if (detections.length === 0) {
        callbacks.onNoFace?.();
      } else if (detections.length > 1) {
        callbacks.onMultipleFaces?.(detections.length);
      } else {
        callbacks.onFacePresent?.();
      }
    }, DETECTION_INTERVAL_MS);

    return () => {
      stopped = true;
      clearInterval(intervalId);
    };
  }, [detectFromVideo]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      modelsLoadedRef.current = false;
    };
  }, []);

  return {
    modelsLoaded,
    loadingModels,
    error,
    loadModels,
    detectFromVideo,
    detectSingleFace,
    computeDescriptor,
    compareDescriptors,
    descriptorToArray,
    arrayToDescriptor,
    drawDetections,
    startMonitoring,
    DISTANCE_THRESHOLD
  };
}
