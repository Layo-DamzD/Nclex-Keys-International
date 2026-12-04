// Read-only: system logs (payment/email errors) + pending users' OTP state.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

(async () => {
  try {
    await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
    const db = mongoose.connection.db;
    const cols = (await db.listCollections().toArray()).map(c => c.name);
    console.log('log-like collections:', cols.filter(n => /log|error|fail/i.test(n)).join(', ') || '(none)');

    for (const name of cols.filter(n => /log/i.test(n))) {
      const col = db.collection(name);
      const sample = await col.findOne();
      const keys = sample ? Object.keys(sample).join(',') : '(empty)';
      console.log(`\n=== ${name} (${await col.countDocuments()} docs) sample keys: ${keys}`);
      // recent entries mentioning payment/webhook/email
      const recent = await col.find().sort({ createdAt: -1, _id: -1 }).limit(400).toArray();
      const interesting = recent.filter(d => {
        const s = JSON.stringify(d).toLowerCase();
        return /webhook|payment|email|otp|brevo|smtp/.test(s);
      }).slice(0, 12);
      for (const d of interesting) {
        const o = { at: d.createdAt || d.timestamp || d._id.getTimestamp() };
        for (const k of ['action','kind','type','level','message','meta','details','source','actor']) if (d[k] !== undefined) o[k] = typeof d[k] === 'object' ? JSON.stringify(d[k]).slice(0,180) : String(d[k]).slice(0,180);
        console.log(JSON.stringify(o));
      }
    }

    console.log('\n=== pending users: OTP state ===');
    const users = db.collection('users');
    const pend = await users.find({ paymentStatus: { $in: ['pending', 'captured'] }, $or: [{ paymentConfirmedAt: { $exists: false } }, { paymentConfirmedAt: null }] })
      .sort({ createdAt: -1 }).limit(6).toArray();
    for (const d of pend) {
      console.log(JSON.stringify({
        name: d.name, email: d.email, createdAt: d.createdAt,
        hasOtpCode: !!d.emailVerificationCode, otpExpire: d.emailVerificationExpire || null,
        emailVerified: d.emailVerified, txRef: d.paymentRefCode || null
      }));
    }
  } catch (e) {
    console.error('DIAG ERROR:', e.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
