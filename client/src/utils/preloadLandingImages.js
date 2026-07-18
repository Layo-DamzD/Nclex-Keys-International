/**
 * preloadLandingImages — aggressively preload every image used anywhere
 * on the landing page so they appear INSTANTLY when the user scrolls.
 *
 * Why this exists:
 *   User reported: "on a new device it takes time to load all the images
 *   why can't it just load immediately the user enters the website landing
 *   page". The original code only preloaded testimonial images. This util
 *   preloads EVERYTHING — hero image, brainiac tutor photos, passer photos,
 *   program card images (if any), footer logo, etc.
 *
 * How it works:
 *   1. Walk the home + brainiac configs and collect every image URL it can
 *      find.
 *   2. Resolve each URL through `resolveMediaCandidates` (handles
 *      /api/uploads/ paths, relative/absolute URLs, etc.).
 *   3. For each unique URL, create a `new Image()` and set its `.src`. The
 *      browser caches it. When the same URL is later used in an <img> tag,
 *      the browser serves it from cache instantly.
 *   4. Returns a Set of all URLs it tried to preload (useful for debugging).
 *
 * Calling pattern:
 *   preloadLandingImages({ homeConfig, brainiacConfig });
 *   // Fire-and-forget — never await this. The point is to start the
 *   // downloads as early as possible without blocking the UI.
 */

import { resolveMediaCandidates } from './imageUpload';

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

const collectFromBrainiacConfig = (config) => {
  const urls = [];
  if (!config || typeof config !== 'object') return urls;

  const tutors = Array.isArray(config.tutors) ? config.tutors : [];
  tutors.forEach((tutor) => {
    if (tutor?.imageUrl) urls.push(tutor.imageUrl);
  });

  return urls;
};

// Walk through the structured config and try to find ANY string that looks
// like an image URL. This is a defensive sweep — catches images stored in
// unusual places (e.g. admin added a custom field).
const collectFromDeepScan = (obj, depth = 0) => {
  const urls = [];
  if (depth > 6) return urls; // cap recursion depth
  if (!obj || typeof obj !== 'object') return urls;

  // Look for any string property whose value looks like an image URL or
  // contains a path with an image extension.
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

const preloadLandingImages = ({ homeConfig, brainiacConfig } = {}) => {
  const allUrls = [
    ...collectFromHomeConfig(homeConfig),
    ...collectFromBrainiacConfig(brainiacConfig),
    // Defensive sweep — catches anything the explicit collectors missed
    ...collectFromDeepScan(homeConfig),
    ...collectFromDeepScan(brainiacConfig),
  ];

  // Deduplicate
  const uniqueRawUrls = [...new Set(allUrls)];

  // For each raw URL, resolve to all possible candidate URLs and preload
  // every candidate. Cheap insurance against the wrong URL being picked.
  const resolvedUrls = new Set();
  uniqueRawUrls.forEach((raw) => {
    resolveMediaCandidates(raw).forEach((resolved) => {
      if (resolved) resolvedUrls.add(resolved);
    });
  });

  // Fire preloads. Use `crossOrigin` only for non-data URLs that aren't
  // same-origin — actually keep it simple: just set .src and let the
  // browser figure out caching.
  let preloadedCount = 0;
  resolvedUrls.forEach((url) => {
    try {
      const img = new window.Image();
      img.src = url;
      preloadedCount++;
    } catch {
      // Silently ignore — preloading is best-effort
    }
  });

  if (preloadedCount > 0) {
    console.log(`[preloadLandingImages] Preloaded ${preloadedCount} landing image(s) immediately.`);
  }

  return resolvedUrls;
};

export default preloadLandingImages;
export { collectFromHomeConfig, collectFromBrainiacConfig, collectFromDeepScan };
