// TEMPORARY diagnosis step 3: confirm collection names exist + recent activity logs.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+$/)?.[0];

(async () => {
  await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
  const cols = await mongoose.connection.db.listCollections().toArray();
  console.log('=== COLLECTIONS (name → count) ===');
  for (const c of cols) {
    try {
      const n = await mongoose.connection.db.collection(c.name).countDocuments();
      console.log(`${c.name}: ${n}`);
    } catch (e) { console.log(`${c.name}: ERR ${e.message}`); }
  }

  const Log = new mongoose.Schema({}, { strict: false, collection: 'systemlogs' });
  const SystemLog = mongoose.model('SystemLogX', Log);
  const recent = await SystemLog.find().sort({ createdAt: -1 }).limit(25).lean();
  console.log('=== 25 MOST RECENT SYSTEM LOGS ===');
  recent.forEach((l) => {
    const { message, email, eventType, level, createdAt } = l;
    console.log(JSON.stringify({ at: createdAt, type: eventType || level || '', email: email || l.meta?.email || l.details?.email || null, msg: (message || '').slice(0, 90) }));
  });
  await mongoose.disconnect();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
