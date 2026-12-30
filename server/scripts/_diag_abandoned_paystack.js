// Read-only: inspect the 3 Paystack "Abandoned" transactions (Dec 2026)
// and whether these emails exist as users. No writes.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

const REFS = ['NCX-30JWX7', 'NCX-ZNVQ1R', 'NCX-6B2XRN'];
const EMAILS = ['oluremiaisida65@gmail.com', 'olawunmirani@yahoo.com', 'ewaoluwabola@gmail.com'];

(async () => {
  try {
    await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
    const db = mongoose.connection.db;
    const payments = db.collection('payments');

    console.log('=== payments matching the 3 Paystack references ===');
    const pays = await payments.find({ txRef: { $in: REFS } }).toArray();
    if (!pays.length) console.log('(no Payment docs found for these refs)');
    for (const p of pays) {
      console.log(JSON.stringify({
        txRef: p.txRef, email: p.email, package: p.package, bucket: p.bucket,
        amount: p.amount, currency: p.currency, method: p.method,
        status: p.status, createdAt: p.createdAt, updatedAt: p.updatedAt,
        ipCountry: p.ipCountry
      }));
    }

    console.log('\n=== all payments for those emails (any status, newest first) ===');
    const all = await payments.find({ email: { $in: EMAILS.map(e => e.toLowerCase()) } })
      .sort({ createdAt: -1 }).limit(15).toArray();
    if (!all.length) console.log('(none)');
    for (const p of all) {
      console.log(JSON.stringify({
        txRef: p.txRef, email: p.email, amount: p.amount, currency: p.currency,
        method: p.method, status: p.status, createdAt: p.createdAt
      }));
    }

    console.log('\n=== user accounts for those emails ===');
    const users = db.collection('users');
    const us = await users.find({ email: { $in: EMAILS.map(e => e.toLowerCase()) } }).toArray();
    if (!us.length) console.log('(no user accounts — they never got past payment)');
    for (const u of us) {
      console.log(JSON.stringify({
        name: u.name, email: u.email, package: u.package,
        paymentStatus: u.paymentStatus, paymentRefCode: u.paymentRefCode,
        createdAt: u.createdAt, isVerified: u.isVerified
      }));
    }

    console.log('\n=== count of paystack-method payments by status (all time) ===');
    const agg = await payments.aggregate([
      { $match: { method: 'paystack' } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
      { $sort: { n: -1 } }
    ]).toArray();
    console.log(JSON.stringify(agg));
  } catch (e) {
    console.error('DIAG ERROR:', e.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
