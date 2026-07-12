/**
 * useFaceDetection — face-api.js wrapper for browser-based face detection.
 *
 * IMPORTANT: face-api.js is loaded from CDN via a <script> tag, NOT via npm
 * import. This completely isolates it from Vite's build system and avoids
 * the "Cannot access 'X' before initialization" TDZ crash that occurred when
 * face-api.js was bundled into the main chunk.
 *
 * The CDN script is loaded ON DEMAND (only when loadModels() is called).
 * The home page and other pages never load the script.
 *
 * Replaces Luxand (paid) with face-api.js (free, runs entirely in browser).
 */

import { useState, useRef, useCallback, useEffect } from 'react';

const MODEL_URL = '/models';
const CDN_URL = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
const DISTANCE_THRESHOLD = 0.5;
const DETECTION_INTERVAL_MS = 500;

// Cache: once the script is loaded, we reuse it
let scriptLoadPromise = null;

function loadFaceApiScript() {
  if (window.faceapi) return Promise.resolve(window.faceapi);
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${CDN_URL}"]`);
    if (existing) {
      if (window.faceapi) return resolve(window.faceapi);
      existing.addEventListener('load', () => resolve(window.faceapi));
      existing.addEventListener('error', () => reject(new Error('Failed to load face-api.js from CDN')));
      return;
    }
    const script = document.createElement('script');
    script.src = CDN_URL;
    script.async = true;
    script.onload = () => {
      if (window.faceapi) {
        resolve(window.faceapi);
      } else {
        reject(new Error('face-api.js loaded but window.faceapi not set'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load face-api.js from CDN'));
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export default function useFaceDetection() {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [error, setError] = useState('');
  const modelsLoadedRef = useRef(false);

  const loadModels = useCallback(async () => {
    if (modelsLoadedRef.current || loadingModels) return true;
    setLoadingModels(true);
    setError('');
    try {
      const faceapi = await loadFaceApiScript();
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

  const detectFromVideo = useCallback(async (videoElement) => {
    if (!modelsLoadedRef.current) return [];
    if (!videoElement || videoElement.readyState < 2) return [];
    try {
      const faceapi = window.faceapi;
      if (!faceapi) return [];
      const detections = await faceapi
        .detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptors();
      return detections;
    } catch (err) {
      return [];
    }
  }, []);

  const detectSingleFace = useCallback(async (videoElement) => {
    if (!modelsLoadedRef.current) return null;
    if (!videoElement || videoElement.readyState < 2) return null;
    try {
      const faceapi = window.faceapi;
      if (!faceapi) return null;
      const detection = await faceapi
        .detectSingleFace(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptor();
      return detection;
    } catch (err) {
      return null;
    }
  }, []);

  const computeDescriptor = useCallback(async (videoElement) => {
    const detection = await detectSingleFace(videoElement);
    return detection?.descriptor || null;
  }, [detectSingleFace]);

  const compareDescriptors = useCallback((desc1, desc2, threshold = DISTANCE_THRESHOLD) => {
    if (!desc1 || !desc2) return { match: false, distance: 1.0 };
    if (desc1.length !== desc2.length) return { match: false, distance: 1.0 };
    let sum = 0;
    for (let i = 0; i < desc1.length; i++) {
      const diff = desc1[i] - desc2[i];
      sum += diff * diff;
    }
    const distance = Math.sqrt(sum);
    return { match: distance < threshold, distance };
  }, []);

  const descriptorToArray = useCallback((descriptor) => {
    if (!descriptor) return null;
    return Array.from(descriptor);
  }, []);

  const arrayToDescriptor = useCallback((arr) => {
    if (!arr || !Array.isArray(arr)) return null;
    return new Float32Array(arr);
  }, []);

  const drawDetections = useCallback((canvasElement, detections, videoWidth, videoHeight) => {
    if (!canvasElement) return;
    const ctx = canvasElement.getContext('2d');
    canvasElement.width = videoWidth;
    canvasElement.height = videoHeight;
    ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    for (const det of detections) {
      const box = det.detection.box;
      const score = det.detection.score;
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.strokeRect(box.x, box.y, box.width, box.height);
      ctx.fillStyle = '#10b981';
      ctx.font = '14px sans-serif';
      ctx.fillText(`Face ${(score * 100).toFixed(0)}%`, box.x, box.y - 5);
    }
  }, []);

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
