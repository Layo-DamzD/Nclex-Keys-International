const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const cols = await db.listCollections().toArray();
  const results = [];
  for (const c of cols) {
    try {
      const count = await db.collection(c.name).estimatedDocumentCount();
      let size = 0;
      try {
        const s = await db.collection(c.name).stats();
        size = s.size || 0;
      } catch {}
      results.push({ name: c.name, count, sizeMB: (size / 1024 / 1024).toFixed(1) });
    } catch {}
  }
  results.sort((a, b) => parseFloat(b.sizeMB) - parseFloat(a.sizeMB));
  for (const r of results) {
    console.log(`${r.name.padEnd(35)} ${r.sizeMB.padStart(8)} MB   ${r.count.toLocaleString()} docs`);
  }
  await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });
