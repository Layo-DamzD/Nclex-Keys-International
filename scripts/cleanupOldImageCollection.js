/**
 * cleanupOldImageCollection.js (CommonJS)
 * ─────────────────────────────────────────
 * One-time cleanup: deletes the legacy MongoDB `Image` collection that
 * was storing base64 image blobs. After the Cloudinary migration has
 * been verified (site loads all images correctly from res.cloudinary.com),
 * this collection is dead weight and is what's filling up the MongoDB
 * cluster.
 *
 * SAFETY:
 *   - DRY-RUN by default. Prints how many docs would be deleted and
 *     the storage that would be reclaimed. No DB writes.
 *   - --apply to actually delete.
 *   - --stats to just print collection stats (count + storage size)
 *     without doing anything else.
 *
 * USAGE:
 *   node scripts/cleanupOldImageCollection.js             # dry-run
 *   node scripts/cleanupOldImageCollection.js --stats     # just show stats
 *   node scripts/cleanupOldImageCollection.js --apply     # actually delete
 *
 * Run from the repo root so paths resolve correctly.
 */

const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../server/.env') });

const mongoose = require('mongoose');

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const STATS_ONLY = argv.includes('--stats');

const log = (...args) => console.log(`[cleanup]`, ...args);
const err = (...args) => console.error(`[cleanup][ERROR]`, ...args);

const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${units[i]}`;
};

const main = async () => {
  log(`Mode: ${STATS_ONLY ? 'STATS-ONLY' : APPLY ? 'APPLY (will DELETE Image docs)' : 'DRY-RUN (no deletes)'}`);

  const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!MONGODB_URI) {
    err('MONGODB_URI not set in server/.env');
    process.exit(1);
  }
  await mongoose.connect(MONGODB_URI);
  log('Connected to MongoDB.');

  const Image = require('../server/models/Image');

  // ── Collection stats ──────────────────────────────────────────────
  const count = await Image.countDocuments({});
  let storageBytes = 0;
  let avgDocSize = 0;
  try {
    const stats = await mongoose.connection.db.command({ collStats: 'images' });
    storageBytes = stats?.storageSize || 0;
    avgDocSize = count > 0 ? Math.round(storageBytes / count) : 0;
    log(`Collection 'images':`);
    log(`  documents:    ${count}`);
    log(`  storage size: ${formatBytes(storageBytes)} (${storageBytes.toLocaleString()} bytes)`);
    log(`  avg doc size: ${formatBytes(avgDocSize)}`);
  } catch (e) {
    log(`Collection stats unavailable: ${e.message}`);
    log(`  documents: ${count}`);
  }

  if (STATS_ONLY) {
    log('Stats-only mode. Exiting.');
    await mongoose.disconnect();
    return;
  }

  if (count === 0) {
    log('Collection is already empty. Nothing to do.');
    await mongoose.disconnect();
    return;
  }

  if (!APPLY) {
    log('─'.repeat(60));
    log(`DRY-RUN: Would delete ${count} document(s) (~${formatBytes(storageBytes)} freed).`);
    log('Re-run with --apply to actually delete.');
    await mongoose.disconnect();
    return;
  }

  // ── Apply: delete all docs ────────────────────────────────────────
  log(`Deleting ${count} document(s)...`);
  const result = await Image.deleteMany({});
  log(`Deleted ${result.deletedCount} document(s).`);

  // Verify
  const remaining = await Image.countDocuments({});
  log(`Remaining documents: ${remaining}`);

  // Show new collection size
  try {
    const stats = await mongoose.connection.db.command({ collStats: 'images' });
    log(`New storage size: ${formatBytes(stats?.storageSize || 0)}`);
    log(`Freed approximately: ${formatBytes(storageBytes - (stats?.storageSize || 0))}`);
  } catch (e) {
    // ignore stats error
  }

  log('Done. MongoDB cluster space has been reclaimed.');
  log('The legacy /api/images/<imageId> endpoint will now return 404 for any');
  log('remaining pre-migration images, but those should all be on Cloudinary now.');

  await mongoose.disconnect();
};

main().catch((e) => {
  err('Cleanup failed:', e);
  console.error(e);
  process.exit(1);
});
