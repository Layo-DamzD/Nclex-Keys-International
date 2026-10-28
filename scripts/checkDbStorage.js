/**
 * checkDbStorage.js — reports storage usage per collection so we can find
 * what's eating up the 5GB MongoDB Atlas free tier limit.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  // Get storage stats per collection
  const stats = await db.command({ dbStats: 1 });
  console.log(`\n═══ DATABASE TOTALS ═══`);
  console.log(`  dataSize:  ${(stats.dataSize / 1024 / 1024).toFixed(1)} MB`);
  console.log(`  storageSize: ${(stats.storageSize / 1024 / 1024).toFixed(1)} MB`);
  console.log(`  objects: ${stats.objects}`);

  // Get per-collection stats
  const collections = await db.listCollections().toArray();
  console.log(`\n═══ PER-COLLECTION (sorted by size) ═══`);
  const collStats = [];
  for (const c of collections) {
    try {
      const s = await db.collection(c.name).stats();
      collStats.push({
        name: c.name,
        size: s.size || 0,
        storageSize: s.storageSize || 0,
        count: s.count || 0,
        avgObjSize: s.avgObjSize || 0,
      });
    } catch (e) { /* skip views */ }
  }
  collStats.sort((a, b) => b.size - a.size);
  for (const c of collStats) {
    const sizeMB = (c.size / 1024 / 1024).toFixed(1);
    const storageMB = (c.storageSize / 1024 / 1024).toFixed(1);
    const avgKB = (c.avgObjSize / 1024).toFixed(1);
    console.log(`  ${c.name.padEnd(30)}  ${sizeMB.padStart(8)} MB  (${c.count} docs, avg ${avgKB} KB/doc, storage: ${storageMB} MB)`);
  }

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
