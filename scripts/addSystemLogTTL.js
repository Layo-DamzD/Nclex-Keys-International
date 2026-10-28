/**
 * addSystemLogTTL.js — adds a 7-day TTL index on systemlogs.createdAt so
 * old log entries auto-delete. Prevents the 479K-log storage blowup from
 * happening again.
 *
 * This is a ONE-TIME script — the TTL index persists on the collection
 * forever after creation.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const sysLogs = db.collection('systemlogs');

  console.log('Creating TTL index on systemlogs.createdAt (7-day expiry)...');
  try {
    await sysLogs.createIndex(
      { createdAt: 1 },
      { expireAfterSeconds: 7 * 24 * 60 * 60, name: 'ttl_7d' }
    );
    console.log('✓ TTL index created. System logs older than 7 days will auto-delete.');
  } catch (err) {
    if (err.code === 11000 || /already exists/i.test(err.message)) {
      console.log('ℹ TTL index already exists — skipping.');
    } else {
      throw err;
    }
  }

  // Also update the Mongoose schema to match (for future server restarts)
  console.log('\nNote: server/models/SystemLog.js should also have expires: "7d" on the createdAt field.');
  console.log('The TTL index on the collection handles auto-cleanup regardless of the schema.');

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
