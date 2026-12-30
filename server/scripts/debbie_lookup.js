// TEMPORARY diagnosis: why can't Debbie log into her student account?
// Read-only. Prints account state for all students + anything matching debbie.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+$/)?.[0];

const User = require('../models/user');
const EmailFailureLog = require('../models/EmailFailureLog');
const Payment = require('../models/Payment');

(async () => {
  await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });

  const pick = (u) => ({
    _id: u._id, name: u.name, email: u.email, role: u.role, status: u.status,
    approved: u.approved, paymentStatus: u.paymentStatus, package: u.package,
    subStart: u.subscriptionStartDate, subEnd: u.subscriptionEndDate,
    subExpiredAt: u.subscriptionExpiredAt,
    accessCode: u.accessCode ? '(set)' : null,
    faceEnrolled: Array.isArray(u.faceDescriptor) && u.faceDescriptor.length === 128,
    trustedDevices: Array.isArray(u.trustedDevices) ? u.trustedDevices.length : 0,
    resetPending: Boolean(u.resetPasswordToken && u.resetPasswordExpire && new Date(u.resetPasswordExpire) > new Date()),
    createdAt: u.createdAt,
  });

  const all = await User.find({}, null, { sort: { createdAt: -1 } }).lean();
  console.log('=== ALL USERS (', all.length, ') ===');
  all.forEach((u) => console.log(JSON.stringify(pick(u))));

  const rx = /debbie|debby|deborah/i;
  const hits = all.filter((u) => rx.test(u.name || '') || rx.test(u.email || ''));
  console.log('=== DEBBIE MATCHES ===', hits.length);
  hits.forEach((u) => console.log(JSON.stringify(pick(u), null, 1)));

  const emails = hits.map((u) => u.email);
  if (emails.length) {
    const mailFails = await EmailFailureLog.find({ $or: [{ to: { $in: emails } }, { email: { $in: emails } }] })
      .sort({ createdAt: -1 }).limit(5).lean();
    console.log('=== EMAIL FAILURES FOR DEBBIE (last 5) ===');
    mailFails.forEach((f) => console.log(JSON.stringify({ to: f.to || f.email, subject: f.subject, reason: f.reason || f.error, at: f.createdAt })));

    const pays = await Payment.find({ email: { $in: emails } }).sort({ createdAt: -1 }).limit(5).lean();
    console.log('=== PAYMENTS FOR DEBBIE (last 5) ===');
    pays.forEach((p) => console.log(JSON.stringify({ txRef: p.txRef, status: p.status || p.paymentStatus, amount: p.amount, email: p.email, at: p.createdAt })));
  }
  await mongoose.disconnect();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
