// Read-only: what do payments actually store for country detection?
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

(async () => {
  try {
    await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
    const db = mongoose.connection.db;
    const docs = await db.collection('payments').find().sort({ createdAt: -1 }).limit(8).toArray();
    for (const d of docs) {
      console.log(JSON.stringify({
        txRef: d.txRef, createdAt: d.createdAt,
        ipCountry: d.ipCountry ?? null, bucket: d.bucket ?? null,
        countrySource: d.ipCountrySource ?? d.countrySource ?? d.countryDetectSource ?? '(no field)',
        keys: Object.keys(d).filter(k => /countr|ip/i.test(k)).join(',')
      }));
    }
  } catch (e) {
    console.error('DIAG ERROR:', e.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
