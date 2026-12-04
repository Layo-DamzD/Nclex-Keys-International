// Read-only: recent payments + users, to see if payment emails should have fired.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

(async () => {
  try {
    await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
    const db = mongoose.connection.db;
    console.log('=== collections containing "payment" ===');
    const cols = (await db.listCollections().toArray()).map(c => c.name).filter(n => /payment|user/i.test(n));
    console.log(cols.join(', '));
    for (const name of cols.filter(n => /payment/i.test(n))) {
      const col = db.collection(name);
      console.log(`\n=== last 6 docs in "${name}" ===`);
      const docs = await col.find().sort({ createdAt: -1, _id: -1 }).limit(6).toArray();
      for (const d of docs) {
        const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]));
        console.log(JSON.stringify(pick(d, ['createdAt','email','package','amount','currency','status','paymentStatus','txRef','updatedAt'])));
      }
    }
    // Recent verified/paid users
    console.log('\n=== users sorted by paymentConfirmedAt (last 6) ===');
    const users = db.collection('users');
    const u = await users.find({ paymentConfirmedAt: { $exists: true } })
      .sort({ paymentConfirmedAt: -1 }).limit(6).toArray();
    for (const d of u) {
      console.log(JSON.stringify({
        name: d.name, email: d.email, package: d.package, paymentStatus: d.paymentStatus,
        confirmedAt: d.paymentConfirmedAt, updatedAt: d.updatedAt
      }));
    }
    console.log('\nnewest user createdAt overall:');
    const newest = await users.find().sort({ createdAt: -1 }).limit(3).toArray();
    for (const d of newest) console.log(JSON.stringify({ name: d.name, email: d.email, createdAt: d.createdAt, paymentStatus: d.paymentStatus }));
  } catch (e) {
    console.error('DIAG ERROR:', e.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
