/**
 * purgeSystemLogs.js — deletes ALL system log entries to free up storage.
 *
 * The systemlogs collection has 479,823+ documents eating up the entire 5GB
 * MongoDB Atlas free tier quota. This blocks ALL writes (creating tests,
 * saving answers, linking Telegram, etc.).
 *
 * We keep logs from the last 24 hours only (for debugging) and delete
 * everything older. If that's not enough, we delete ALL of them.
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

  // Count before
  const countBefore = await sysLogs.estimatedDocumentCount();
  console.log(`System logs before purge: ${countBefore.toLocaleString()} documents`);

  // Try deleting everything older than 24 hours first
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  console.log(`\nDeleting logs older than ${cutoff.toISOString()}...`);

  try {
    // Try deleteMany — if writes are blocked, this might fail
    const result = await sysLogs.deleteMany({
      $or: [
        { timestamp: { $lt: cutoff } },
        { createdAt: { $lt: cutoff } },
        { date: { $lt: cutoff } },
      ],
    });
    console.log(`✓ Deleted ${result.deletedCount.toLocaleString()} old log entries`);
  } catch (err) {
    console.log(`deleteMany on systemlogs failed: ${err.message}`);
    console.log('Trying to delete ALL system logs (no date filter)...');
    try {
      const result = await sysLogs.deleteMany({});
      console.log(`✓ Deleted ${result.deletedCount.toLocaleString()} log entries (ALL)`);
    } catch (err2) {
      console.log(`Could not delete system logs: ${err2.message}`);
      console.log('\n⚠ MongoDB Atlas is blocking ALL writes (including deletes).');
      console.log('  You need to either:');
      console.log('  1. Upgrade to M2 tier ($9/month, 20GB) at:');
      console.log('     https://cloud.mongodb.com/v2/698e2fee52c544033fe3da00#/clusters/upgradeTemplates/Cluster0?limit=storage');
      console.log('  2. OR use the MongoDB Atlas UI to manually compact/drop the collection.');
    }
  }

  // Count after
  const countAfter = await sysLogs.estimatedDocumentCount();
  console.log(`\nSystem logs after purge: ${countAfter.toLocaleString()} documents`);
  console.log(`Freed: ${(countBefore - countAfter).toLocaleString()} documents`);

  // Check if writes work now
  console.log('\nTesting if writes are unblocked...');
  try {
    const testDoc = await db.collection('telegramlinktokens').insertOne({
      test: true,
      createdAt: new Date(),
    });
    console.log('✓ WRITES ARE WORKING! Inserted test document.');
    await db.collection('telegramlinktokens').deleteOne({ _id: testDoc.insertedId });
    console.log('✓ Deleted test document. All good!');
  } catch (err) {
    console.log(`✗ Writes still blocked: ${err.message}`);
  }

  // Check updated DB stats
  const stats = await db.command({ dbStats: 1 });
  console.log(`\n═══ UPDATED DB TOTALS ═══`);
  console.log(`  dataSize:  ${(stats.dataSize / 1024 / 1024).toFixed(1)} MB`);
  console.log(`  objects: ${stats.objects.toLocaleString()}`);

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
