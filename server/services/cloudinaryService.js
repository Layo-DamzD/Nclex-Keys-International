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

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadDataUrl,
  uploadVideoDataUrl
};
