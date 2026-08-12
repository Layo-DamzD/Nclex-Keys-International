/**
 * preloadLandingImages — aggressively preload every image used anywhere
 * on the landing page so they appear INSTANTLY when the user scrolls.
 *
 * Why this exists:
 *   User reported: "on a new device it takes time to load all the images
 *   why can't it just load immediately the user enters the website landing
 *   page". The original code only preloaded testimonial images. This util
 *   preloads EVERYTHING — hero image, passer photos, program card images
 *   (if any), footer logo, etc.
 *
 * How it works:
 *   1. Walk the home config and collect every image URL it can find.
 *   2. Resolve each URL through `resolveMediaCandidates` (handles
 *      /api/uploads/ paths, relative/absolute URLs, etc.).
 *   3. PERSIST the URL list to localStorage. On the NEXT visit, we read
 *      this list BEFORE the API round-trip returns and start preloading
 *      immediately. This is the key fix for slow image loads on repeat
 *      visits: even before the React app knows what to render, we're
 *      already pulling last visit's images into the browser cache.
 *   4. For each unique URL, create a `new Image()` and set its `.src`
 *      with `fetchPriority='high'` for the first 3 images (above-the-
 *      fold candidates) and `'low'` for the rest. The browser caches
 *      it. When the same URL is later used in an <img> tag, the browser
 *      serves it from cache instantly.
 *   5. Returns a Set of all URLs it tried to preload (useful for debugging).
 *
 * Calling pattern:
 *   preloadLandingImages({ homeConfig });
 *   // Fire-and-forget — never await this. The point is to start the
 *   // downloads as early as possible without blocking the UI.
 *
 * Repeat-visit fast path:
 *   preloadLandingImages();  // no args — reads localStorage cache only
 *   // Call this on app mount (in main.jsx / App.jsx) BEFORE the landing
 *   // page even mounts, so images start downloading while React boots.
 */

import { resolveMediaCandidates } from './imageUpload';
import { optimizeMediaUrl } from './cloudinary';

// Cloudinary optimization preset used for preloaded images.
//
// Why a single "limit + auto quality/format" preset for ALL preloaded images?
//   - We don't know in advance whether a URL will end up rendered as a small
//     avatar, a wide story image, or a tutor card. The safest non-destructive
//     transformation is `c_limit` (never upscale, only downscale if larger)
//     plus `f_auto` + `q_auto`. This guarantees:
//       • The browser fetches a webp/avif version when supported (~30-50%
//         smaller than the original JPEG/PNG).
//       • Cloudinary auto-tunes quality (~20-30% additional reduction).
//       • Images wider than 1600px are downsampled (no use shipping 4000px).
//     Smaller variants (avatars, tutor cards) are then re-requested by the
//     actual <img> tags with their own tighter presets, and Cloudinary serves
//     those from its derived-image cache — the preload still warms the
//     browser's HTTP cache for the underlying public_id.
//   - Non-Cloudinary URLs pass through optimizeMediaUrl unchanged, so this
//     is safe to apply to every URL.
const PRELOAD_PRESET = {
  width: 1600,
  crop: 'limit',
  quality: 'auto',
  format: 'auto',
};

const CACHE_KEY = 'nki:landing-image-urls:v1';
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7; // 7 days — refresh when admin changes content
const HIGH_PRIORITY_LIMIT = 3;

// ── URL collectors ──────────────────────────────────────────────────────
const collectFromHomeConfig = (config) => {
  const urls = [];
  if (!config || typeof config !== 'object') return urls;

  const sections = config.sections || {};
  const seen = new Set();
  const push = (raw) => {
    if (!raw || typeof raw !== 'string') return;
    if (seen.has(raw)) return;
    seen.add(raw);
    urls.push(raw);
  };

  // Hero image
  if (sections.hero?.imageUrl) push(sections.hero.imageUrl);

  // Program cards (some may have imageUrl)
  if (Array.isArray(sections.program?.cards)) {
    sections.program.cards.forEach((card) => {
      if (card?.imageUrl) push(card.imageUrl);
    });
  }
  if (Array.isArray(sections.program?.missionVision?.cards)) {
    sections.program.missionVision.cards.forEach((card) => {
      if (card?.imageUrl) push(card.imageUrl);
    });
  }

  // Testimonials / passers images
  const testimonialContent =
    sections.testimonials ||
    sections.successStories ||
    sections.success ||
    sections.successStory ||
    { items: [] };
  if (Array.isArray(testimonialContent?.items)) {
    testimonialContent.items.forEach((item) => {
      if (item?.imageUrl) push(item.imageUrl);
      if (item?.avatar) push(item.avatar);
    });
  }

  // Footer logo / brand image if present
  if (sections.footer?.logoUrl) push(sections.footer.logoUrl);
  if (sections.footer?.brandLogoUrl) push(sections.footer.brandLogoUrl);

  return urls;
};

// Walk through the structured config and try to find ANY string that looks
// like an image URL. This is a defensive sweep — catches images stored in
// unusual places (e.g. admin added a custom field).
const collectFromDeepScan = (obj, depth = 0) => {
  const urls = [];
  if (depth > 6) return urls; // cap recursion depth
  if (!obj || typeof obj !== 'object') return urls;

  const looksLikeImageUrl = (val) => {
    if (typeof val !== 'string') return false;
    if (!val) return false;
    return /\.(png|jpe?g|webp|gif|avif|svg|bmp|ico)(\?|$)/i.test(val)
      || /\/api\/uploads\//i.test(val)
      || /^data:image\//i.test(val);
  };

  if (Array.isArray(obj)) {
    obj.forEach((item) => {
      urls.push(...collectFromDeepScan(item, depth + 1));
    });
  } else {
    Object.values(obj).forEach((val) => {
      if (looksLikeImageUrl(val)) {
        urls.push(val);
      } else if (val && typeof val === 'object') {
        urls.push(...collectFromDeepScan(val, depth + 1));
      }
    });
  }

  return urls;
};

const collectFromBrainiacConfig = (config) => {
  const urls = [];
  if (!config || typeof config !== 'object') return urls;

  const tutors = Array.isArray(config.tutors) ? config.tutors : [];
  tutors.forEach((tutor) => {
    if (tutor?.imageUrl) urls.push(tutor.imageUrl);
  });

  return urls;
};

// ── localStorage URL cache ──────────────────────────────────────────────
const readCachedUrls = () => {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return [];
    const { urls, ts } = parsed;
    if (!Array.isArray(urls) || !Number.isFinite(ts)) return [];
    if (Date.now() - ts > CACHE_MAX_AGE_MS) return []; // stale — let it refresh
    return urls.filter((u) => typeof u === 'string' && u.length > 0);
  } catch {
    return [];
  }
};

const writeCachedUrls = (urls) => {
  try {
    const payload = JSON.stringify({ urls, ts: Date.now() });
    window.localStorage.setItem(CACHE_KEY, payload);
  } catch {
    // localStorage might be full or disabled — silently ignore
  }
};

// ── Preload primitive ───────────────────────────────────────────────────
const preloadUrl = (url, priority) => {
  try {
    const img = new window.Image();
    // fetchPriority is the modern signal; older browsers ignore it.
    // decoding='async' tells the browser to decode off the main thread.
    if ('fetchPriority' in img) {
      try { img.fetchPriority = priority; } catch { /* ignore */ }
    }
    img.decoding = 'async';
    img.src = url;
    return true;
  } catch {
    return false;
  }
};

// ── Main entry point ────────────────────────────────────────────────────
const preloadLandingImages = ({ homeConfig, brainiacConfig } = {}) => {
  // 1. Collect URLs from the live config (if provided)
  const liveUrls = [
    ...(homeConfig ? [...collectFromHomeConfig(homeConfig), ...collectFromDeepScan(homeConfig)] : []),
    ...(brainiacConfig ? [...collectFromBrainiacConfig(brainiacConfig), ...collectFromDeepScan(brainiacConfig)] : []),
  ];

  // 2. Read previously cached URLs from localStorage. On a repeat visit,
  //    this lets us start preloading BEFORE the API returns the config.
  const cachedUrls = readCachedUrls();

  // 3. Merge + dedupe. Live URLs win (so if admin changed an image, we
  //    preload the new one immediately). Cached URLs are still preloaded
  //    too — they're cheap and might still be valid.
  const uniqueRawUrls = [...new Set([...liveUrls, ...cachedUrls])];

  // 4. Persist the fresh URL list for next visit (only if we have new data)
  if (liveUrls.length > 0) {
    writeCachedUrls(liveUrls);
  }

  // 5. Resolve each raw URL through the candidate resolver (handles
  //    /api/uploads/ paths, relative/absolute URLs, etc.) and preload
  //    every candidate. Cheap insurance against the wrong URL being picked.
  //    THEN apply Cloudinary optimization (f_auto, q_auto, w_1600, c_limit)
  //    to each candidate — non-Cloudinary URLs pass through unchanged.
  //    This means the preloaded URL matches what the <img> tag will eventually
  //    request (in components that use the cloudinary utility), so the
  //    browser serves it from cache on first paint.
  const resolvedUrls = new Set();
  uniqueRawUrls.forEach((raw) => {
    resolveMediaCandidates(raw).forEach((resolved) => {
      if (!resolved) return;
      // Apply Cloudinary transformation if the URL is on res.cloudinary.com.
      // For non-Cloudinary URLs (data:, /api/uploads/, third-party hosts),
      // optimizeMediaUrl returns the URL unchanged.
      const optimized = optimizeMediaUrl(resolved, PRELOAD_PRESET);
      resolvedUrls.add(optimized);
    });
  });

  // 6. Fire preloads. First N are HIGH priority (likely above-the-fold),
  //    rest are LOW priority so they don't compete with critical rendering.
  let preloadedCount = 0;
  let highCount = 0;
  resolvedUrls.forEach((url) => {
    const priority = highCount < HIGH_PRIORITY_LIMIT ? 'high' : 'low';
    if (preloadUrl(url, priority)) {
      preloadedCount++;
      highCount++;
    }
  });

  if (preloadedCount > 0) {
    console.log(
      `[preloadLandingImages] Preloaded ${preloadedCount} image(s) ` +
      `(${Math.min(highCount, HIGH_PRIORITY_LIMIT)} high-priority, ` +
      `${Math.max(0, preloadedCount - HIGH_PRIORITY_LIMIT)} low-priority).`
    );
  }

  return resolvedUrls;
};

export default preloadLandingImages;
export { collectFromHomeConfig, collectFromBrainiacConfig, collectFromDeepScan, CACHE_KEY };
