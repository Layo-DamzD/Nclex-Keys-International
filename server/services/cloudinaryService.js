/**
 * Shared Cloudinary config + upload helpers.
 * Used by admin image uploads AND proctoring (snapshots + recordings).
 */

const cloudinary = require('cloudinary');

const isCloudinaryConfigured = Boolean(process.env.CLOUDINARY_URL) || Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  try {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true
    });
  } catch (e) {
    // CLOUDINARY_URL form — cloudinary auto-reads it
  }
}

/**
 * Upload a base64 data URL (e.g. "data:image/jpeg;base64,...") to Cloudinary.
 * Returns the secure URL on success, or null on failure.
 *
 * @param {string} dataUrl - the data URL to upload
 * @param {string} folder - Cloudinary folder path (e.g. 'proctoring/snapshots')
 * @param {object} opts - extra options (resource_type, etc.)
 */
async function uploadDataUrl(dataUrl, folder = 'general', opts = {}) {
  if (!isCloudinaryConfigured) {
    return null;
  }
  try {
    const result = await cloudinary.uploader.upload(dataUrl, {
      folder,
      resource_type: opts.resource_type || 'auto',
      ...opts
    });
    return result?.secure_url || null;
  } catch (err) {
    console.error('[cloudinary] upload failed:', err?.message);
    return null;
  }
}

/**
 * Upload a base64-encoded video blob to Cloudinary.
 * Same as uploadDataUrl but forces video resource_type.
 */
async function uploadVideoDataUrl(dataUrl, folder = 'proctoring/recordings') {
  return uploadDataUrl(dataUrl, folder, { resource_type: 'video' });
}

/**
 * Extract the Cloudinary public_id from a secure_url.
 *
 * Cloudinary URLs look like:
 *   https://res.cloudinary.com/<cloud_name>/image/upload/v<version>/<folder>/<public_id>.<ext>
 *   https://res.cloudinary.com/<cloud_name>/raw/upload/v<version>/<folder>/<public_id>.<ext>
 *   https://res.cloudinary.com/<cloud_name>/video/upload/v<version>/<folder>/<public_id>.<ext>
 *
 * We extract everything after `/upload/` (skipping any `v<digits>/` version segment)
 * and strip the file extension. Returns null if the URL is not a Cloudinary URL.
 */
function extractPublicIdFromUrl(url) {
  if (typeof url !== 'string' || !url.includes('res.cloudinary.com/')) return null;
  try {
    // Match the part after /upload/ — may include transformations like fl_keep_iattachment,c_limit,w_500
    const m = url.match(/\/upload\/(?:[^/]+\/)?(.+)$/);
    if (!m) return null;
    let path = m[1];
    // Strip version segment like "v1234567890/"
    path = path.replace(/^v\d+\//, '');
    // Strip file extension
    path = path.replace(/\.[a-zA-Z0-9]+$/, '');
    return path;
  } catch {
    return null;
  }
}

/**
 * Infer the Cloudinary resource_type from a URL.
 * 'image', 'raw' (for PDFs etc.), or 'video'. Defaults to 'image'.
 */
function inferResourceTypeFromUrl(url) {
  if (typeof url !== 'string') return 'image';
  if (url.includes('/raw/upload/')) return 'raw';
  if (url.includes('/video/upload/')) return 'video';
  if (url.toLowerCase().endsWith('.pdf')) return 'raw';
  return 'image';
}

/**
 * Delete a single Cloudinary asset by its secure_url.
 * Best-effort: returns true on success, false on failure (never throws).
 */
async function deleteFromCloudinaryByUrl(url) {
  if (!isCloudinaryConfigured) return false;
  const publicId = extractPublicIdFromUrl(url);
  if (!publicId) return false;
  try {
    const resourceType = inferResourceTypeFromUrl(url);
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    return result?.result === 'ok';
  } catch (err) {
    console.error('[cloudinary] delete failed:', url, err?.message);
    return false;
  }
}

/**
 * Recursively walk an object/array and delete every Cloudinary URL found.
 * Skips: null, undefined, primitives, Date, ObjectId, Buffer, RegExp.
 * Returns the number of Cloudinary assets that were successfully deleted.
 *
 * IMPORTANT: This is best-effort. A failed delete is logged but does not
 * abort the walk — the caller's primary operation (e.g. deleting the
 * owning record) should still succeed even if Cloudinary cleanup fails.
 */
async function deleteCloudinaryAssetsFromObject(obj) {
  if (obj === null || obj === undefined) return 0;
  if (Array.isArray(obj)) {
    let count = 0;
    for (const item of obj) {
      count += await deleteCloudinaryAssetsFromObject(item);
    }
    return count;
  }
  if (typeof obj !== 'object') return 0;
  if (obj instanceof Date) return 0;
  if (obj instanceof RegExp) return 0;
  if (Buffer.isBuffer(obj)) return 0;
  // Detect mongoose ObjectId without a hard import dependency
  if (obj.constructor && obj.constructor.name === 'ObjectId') return 0;

  let count = 0;
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (typeof val === 'string' && val.includes('res.cloudinary.com/')) {
      const ok = await deleteFromCloudinaryByUrl(val);
      if (ok) count++;
    } else if (typeof val === 'object' && val !== null) {
      count += await deleteCloudinaryAssetsFromObject(val);
    }
  }
  return count;
}

/**
 * Recursively collect all Cloudinary URLs in an object (does NOT delete).
 * Useful for diffing old vs new configs to find orphaned images.
 */
function collectCloudinaryUrls(obj, acc = new Set()) {
  if (obj === null || obj === undefined) return acc;
  if (Array.isArray(obj)) {
    for (const item of obj) collectCloudinaryUrls(item, acc);
    return acc;
  }
  if (typeof obj !== 'string') {
    if (typeof obj === 'object' && obj !== null && !(obj instanceof Date) && !(obj instanceof RegExp) && !Buffer.isBuffer(obj)) {
      for (const key of Object.keys(obj)) {
        collectCloudinaryUrls(obj[key], acc);
      }
    }
    return acc;
  }
  if (obj.includes('res.cloudinary.com/')) acc.add(obj);
  return acc;
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadDataUrl,
  uploadVideoDataUrl,
  extractPublicIdFromUrl,
  inferResourceTypeFromUrl,
  deleteFromCloudinaryByUrl,
  deleteCloudinaryAssetsFromObject,
  collectCloudinaryUrls,
};
