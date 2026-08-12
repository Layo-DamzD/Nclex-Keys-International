/**
 * cloudinary.js — Frontend Cloudinary URL optimizer.
 *
 * WHY THIS EXISTS
 * ───────────────
 * The backend already uploads every admin image to Cloudinary (see
 * server/services/cloudinaryService.js and adminController.js#uploadFile),
 * so the `fileUrl` stored in MongoDB is already a Cloudinary URL like:
 *
 *   https://res.cloudinary.com/<cloud_name>/image/upload/v123/nclex-keys/images/foo.jpg
 *
 * But just SHIPPING the original URL doesn't make images load any faster —
 * Cloudinary still serves the full-resolution original. The speed wins
 * come from Cloudinary's DYNAMIC URL TRANSFORMATIONS:
 *
 *   - f_auto   → serve webp/avif to browsers that support them (~30-50% smaller)
 *   - q_auto   → auto-tune JPEG/WEBP quality (typically another 20-30% off)
 *   - w_<n>    → resize to the actual display width so we don't ship a
 *                4000px-wide photo for a 140px thumbnail
 *   - c_fill   → crop to exact dimensions (good for avatars / cards)
 *   - g_face   → keep the face in frame when cropping (great for tutor photos)
 *   - g_auto   → smart-crop to the most interesting region
 *
 * Inserting these tokens into the URL path (between `/upload/` and the
 * version/public-id) tells Cloudinary to deliver a derived (cached) variant
 * on the fly. The original is untouched.
 *
 * This module exports a tiny API:
 *
 *   - isCloudinaryUrl(url)             → boolean
 *   - buildTransformation(opts)        → string (e.g. "f_auto,q_auto,w_300,c_fill,g_face")
 *   - optimizeCloudinaryUrl(url, opts) → string (optimized URL, or original if not Cloudinary)
 *   - optimizeMediaUrl(url, opts)      → string (alias that passes through non-Cloudinary URLs)
 *
 * Usage in components:
 *
 *   import { optimizeMediaUrl } from '../utils/cloudinary';
 *   ...
 *   <img src={optimizeMediaUrl(rawUrl, { width: 280, crop: 'fill', gravity: 'face' })} />
 *
 * Non-Cloudinary URLs (data:, /api/uploads/, https://example.com/...) are
 * returned unchanged so the utility is safe to drop in anywhere.
 */

// ── Detection ──────────────────────────────────────────────────────────
const CLOUDINARY_HOST_RE = /(^|\.)res\.cloudinary\.com$/i;

/**
 * Returns true if the URL points at a Cloudinary delivery URL.
 * Accepts both http: and https: forms (we always upgrade to https: on output).
 * @param {string} url
 * @returns {boolean}
 */
export const isCloudinaryUrl = (url) => {
  const value = String(url || '').trim();
  if (!value) return false;
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const parsed = new URL(value);
    return CLOUDINARY_HOST_RE.test(parsed.hostname);
  } catch {
    return false;
  }
};

// ── Transformation builder ─────────────────────────────────────────────
/**
 * Build a Cloudinary transformation segment from an options object.
 *
 * Supported options:
 *   - width:        number | 'auto'           (default: omitted)
 *   - height:       number | 'auto'           (default: omitted)
 *   - crop:         'fill' | 'scale' | 'fit' | 'limit' | 'thumb' | 'crop' | 'lfill'
 *   - gravity:      'face' | 'auto' | 'center' | 'faces' | 'north' | 'south' | ...
 *   - quality:      'auto' | 'auto:low' | 'auto:best' | number 1-100  (default: 'auto')
 *   - format:       'auto' | 'webp' | 'avif' | 'jpg' | 'png'          (default: 'auto')
 *   - radius:       number | 'max'            (for rounded corners / circle)
 *   - dpr:          'auto' | number           (device pixel ratio)
 *   - blur:         number 1-2000             (easter egg, rarely needed)
 *   - raw:          string                    (raw transformation tokens, appended verbatim)
 *
 * @param {object} opts
 * @returns {string} Comma-separated transformation tokens, e.g. "f_auto,q_auto,w_300,c_fill,g_face"
 */
export const buildTransformation = (opts = {}) => {
  const tokens = [];

  // Format FIRST — Cloudinary lets f_auto pick webp/avif per Accept header.
  const format = opts.format === undefined ? 'auto' : opts.format;
  if (format) tokens.push(`f_${format}`);

  // Quality second — q_auto is the biggest single win.
  const quality = opts.quality === undefined ? 'auto' : opts.quality;
  if (quality !== false && quality !== null && quality !== '') {
    tokens.push(`q_${quality}`);
  }

  // Dimensions
  if (opts.width !== undefined && opts.width !== null) {
    tokens.push(`w_${opts.width}`);
  }
  if (opts.height !== undefined && opts.height !== null) {
    tokens.push(`h_${opts.height}`);
  }

  // Crop mode — only emit if at least one dimension was specified.
  // (Cloudinary ignores crop without dimensions.)
  if (opts.crop && (opts.width || opts.height)) {
    tokens.push(`c_${opts.crop}`);
  }

  // Gravity — only meaningful with a cropping mode.
  if (opts.gravity && opts.crop) {
    tokens.push(`g_${opts.gravity}`);
  }

  // Device pixel ratio — emit if explicitly requested.
  if (opts.dpr !== undefined && opts.dpr !== null) {
    tokens.push(`dpr_${opts.dpr}`);
  }

  // Radius (rounded corners / circle).
  if (opts.radius !== undefined && opts.radius !== null) {
    tokens.push(`r_${opts.radius}`);
  }

  // Blur (rarely used; supported for completeness).
  if (opts.blur !== undefined && opts.blur !== null) {
    tokens.push(`e_blur:${opts.blur}`);
  }

  // Raw passthrough — appended at the end so caller can override anything.
  if (typeof opts.raw === 'string' && opts.raw.trim()) {
    tokens.push(opts.raw.trim().replace(/^,+|,+$/g, ''));
  }

  return tokens.filter(Boolean).join(',');
};

// ── URL optimizer ──────────────────────────────────────────────────────
/**
 * Insert transformation tokens into a Cloudinary delivery URL.
 *
 * A Cloudinary URL looks like:
 *   https://res.cloudinary.com/<cloud>/image/upload/<version>/<public_id>.<ext>
 *   https://res.cloudinary.com/<cloud>/image/upload/<public_id>.<ext>
 *   https://res.cloudinary.com/<cloud>/video/upload/<version>/<public_id>.<ext>
 *
 * We insert the transformation segment right after `/upload/`. If the URL
 * already has a transformation segment (rare for our use case), we replace
 * it — otherwise Cloudinary would chain them, which can produce surprising
 * results.
 *
 * Non-Cloudinary URLs are returned unchanged.
 *
 * @param {string} url
 * @param {object} opts  — see buildTransformation()
 * @returns {string}
 */
export const optimizeCloudinaryUrl = (url, opts = {}) => {
  const value = String(url || '').trim();
  if (!value) return '';

  if (!isCloudinaryUrl(value)) return value;

  const transformation = buildTransformation(opts);
  if (!transformation) return value;

  try {
    const parsed = new URL(value);
    // Always upgrade to https.
    parsed.protocol = 'https:';

    const pathname = parsed.pathname;
    // Match: /image/upload/  or  /video/upload/  or  /raw/upload/
    const uploadMatch = pathname.match(/^(.*\/(?:image|video|raw)\/upload\/)(.*)$/i);
    if (!uploadMatch) {
      // Unrecognized Cloudinary URL shape — return as-is to be safe.
      return value;
    }

    const [, prefix, rest] = uploadMatch;
    // `rest` may start with a transformation segment (tokens before the
    // version/public-id). We strip any existing transformation and replace
    // it with our own so the result is deterministic.
    //
    // Heuristic: if `rest` begins with one or more comma-separated tokens
    // that contain letters, underscores, colons (e.g. "f_auto,q_auto,w_300")
    // AND it does NOT start with a version ("v1234") or a folder path
    // segment that looks like a public id, treat it as a transformation.
    //
    // Simpler + safer: split `rest` at the first slash. The first segment
    // is the transformation if it contains underscores or commas and does
    // not start with "v" followed by digits.
    const slashIdx = rest.indexOf('/');
    let firstSegment;
    let tail;
    if (slashIdx === -1) {
      // No slash — the entire `rest` is the public id (no transformation, no version).
      firstSegment = rest;
      tail = '';
    } else {
      firstSegment = rest.slice(0, slashIdx);
      tail = rest.slice(slashIdx); // includes the leading /
    }

    // Detect version segment ("v1234567") — keep it, no transformation to strip.
    const isVersion = /^v\d+/i.test(firstSegment);
    // Detect transformation — anything with a token like f_, q_, w_, h_, c_, g_, r_, dpr_, e_.
    const isTransformation = /^(f_|q_|w_|h_|c_|g_|r_|dpr_|e_|a_)/i.test(firstSegment) || firstSegment.includes(',');

    let newPath;
    if (isVersion) {
      // rest = "v123/.../foo.jpg" — no existing transformation, just prepend ours.
      newPath = `${prefix}${transformation}/${rest}`;
    } else if (isTransformation) {
      // rest = "f_auto,q_auto/v123/.../foo.jpg" or "f_auto,w_100/foo.jpg"
      // Replace the existing transformation with ours, keep the tail.
      newPath = `${prefix}${transformation}${tail}`;
    } else {
      // rest = "nclex-keys/images/foo.jpg" — no transformation, no version.
      newPath = `${prefix}${transformation}/${rest}`;
    }

    parsed.pathname = newPath;
    return parsed.toString();
  } catch {
    // URL parsing failed — return the original to avoid breaking the img tag.
    return value;
  }
};

/**
 * Pass-through optimizer for ANY media URL.
 * - Cloudinary URLs get transformation tokens injected.
 * - Everything else (data:, /api/uploads/, third-party hosts) is returned as-is.
 *
 * This is the main entry point components should use.
 *
 * @param {string} url
 * @param {object} opts  — see buildTransformation()
 * @returns {string}
 */
export const optimizeMediaUrl = (url, opts = {}) => {
  const value = String(url || '').trim();
  if (!value) return '';
  if (!isCloudinaryUrl(value)) return value;
  return optimizeCloudinaryUrl(value, opts);
};

// ── Presets ────────────────────────────────────────────────────────────
// Sensible defaults for the recurring image roles on the landing page.
// Components can pass these as a single object instead of rebuilding the
// option bag every time.
export const PRESETS = {
  // Brainiac tutor photo — portrait card, face-anchored crop.
  // Display size in BrainiacsSlideshow is 140x180, in BrainiacSection up to 260 wide.
  tutorCard: {
    width: 320,            // 2x for retina
    height: 410,
    crop: 'fill',
    gravity: 'face',
    quality: 'auto:best',
  },
  // Small circular avatar (success story header / passer standard slide).
  avatar: {
    width: 160,
    height: 160,
    crop: 'fill',
    gravity: 'face',
    radius: 'max',
    quality: 'auto',
  },
  // Full-width success-story image — imageOnly / imageWithCaption slides.
  // These can be tall, so we cap width at 2x of the max display width (760px).
  storyWide: {
    width: 1200,
    crop: 'limit',         // never upscale, only downscale
    quality: 'auto',
  },
  // Generic responsive hero/preview image.
  hero: {
    width: 1600,
    crop: 'limit',
    quality: 'auto',
  },
};

export default {
  isCloudinaryUrl,
  buildTransformation,
  optimizeCloudinaryUrl,
  optimizeMediaUrl,
  PRESETS,
};
