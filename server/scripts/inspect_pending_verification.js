/* Find recent "Pending Verification" students + their Flutterwave payments */
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  console.log('=== RECENT PENDING-VERIFICATION USERS (last 30 days) ===');
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const pend = await db.collection('users').find({
    $or: [
      { name: 'Pending Verification' },
      { $and: [{ emailVerified: { $ne: true } }, { country: 'pending' }] },
    ],
    createdAt: { $gte: since },
  }).sort({ createdAt: -1 }).limit(20).toArray();
  pend.forEach((u) => {
    console.log(JSON.stringify({
      id: u._id, email: u.email, name: u.name, role: u.role,
      emailVerified: u.emailVerified, country: u.country, status: u.status,
      paymentStatus: u.paymentStatus, paymentRefCode: u.paymentRefCode,
      hasVerificationCode: !!u.emailVerificationCode,
      verificationExpire: u.emailVerificationExpire || null,
      hasPassword: !!u.password,
      createdAt: u.createdAt,
    }));
  });

  console.log('\n=== RECENT CAPTURED PAYMENTS (last 14 days) ===');
  const since14 = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const pays = await db.collection('payments').find({
    createdAt: { $gte: since14 },
  }).sort({ createdAt: -1 }).limit(25).toArray();
  pays.forEach((p) => {
    console.log(JSON.stringify({
      txRef: p.txRef, email: p.email, status: p.status, amount: p.amount, currency: p.currency,
      package: p.package, bucket: p.bucket, userId: p.userId || null,
      flwTxId: p.flutterwaveTxId || null, createdAt: p.createdAt, capturedAt: p.capturedAt || null,
    }));
  });

  await mongoose.disconnect();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
