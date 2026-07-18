import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'aos/dist/aos.css';
import AOS from 'aos';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './index.css';
import { registerAppServiceWorker } from './services/appServiceWorker';
import { initPwaInstallTracking } from './services/pwaInstall';
import preloadLandingImages from './utils/preloadLandingImages';

// Set axios defaults - use relative paths for API calls
// The Vercel rewrites will proxy these to the backend
// Only use VITE_API_BASE_URL for development/local testing
const apiBaseUrl = String(import.meta.env.VITE_API_BASE_URL || '').trim();
if (apiBaseUrl && import.meta.env.DEV) {
  // Only use explicit API URL in development mode
  axios.defaults.baseURL = apiBaseUrl.replace(/\/+$/, '');
}
// In production, use relative paths so Vercel rewrites work

AOS.init({
  duration: 1000,
  once: true,
});

// ── EARLY IMAGE PRELOAD ──────────────────────────────────────────────────
// Fire preload IMMEDIATELY, before React mounts. On a repeat visit, this
// reads the cached URL list from localStorage and starts pulling every
// landing-page image into the browser cache. By the time the API returns
// the config and React paints the <img> tags, the images are already in
// cache and render in 0ms.
//
// On a first-ever visit there's no cache yet, so this is a no-op and the
// Home.jsx effect (which fires after the API returns) handles preloading.
// From the second visit onward, this is the difference between "images
// pop in after 1-2 seconds" and "images are already there".
try {
  preloadLandingImages();
} catch {
  // Defensive — preloading is best-effort, never block app boot
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </React.StrictMode>
);

registerAppServiceWorker();
initPwaInstallTracking();
