/*
 * Fix the stranded Flutterwave student adahart494@gmail.com.
 *
 * Situation (verified 2026-09-06):
 *  - Paid NGN 30,000 via Flutterwave BANK TRANSFER, captured
 *    (txRef NCX-XRV4E5, flwTxId 2085580701, customer name "Adaobi")
 *  - Webhook created her user record but she never completed email OTP
 *    verification -> record stuck as name "Pending Verification",
 *    emailVerified=false, country='pending', random temp password she
 *    was never given -> cannot log in.
 *  - loginStudent does NOT check emailVerified (only password + status),
 *    so once she sets a password via Forgot Password (no emailVerified
 *    guard there) she can log in with zero code changes.
 *
 * This script cleans the record so the admin panel stops showing
 * "Pending Verification":
 *   name        -> "Adaobi" (exactly what she entered at Flutterwave checkout)
 *   emailVerified -> true (payment captured = trusted)
 *   country     -> 'nigeria' (she paid in the NGN bucket, IP country NG)
 *   approved    -> true
 *   clears stale emailVerificationCode / emailVerificationExpire
 *
 * Usage: node scripts/fixAdaobiVerification.js [--apply]
 */
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

const EMAIL = 'adahart494@gmail.com';
const APPLY = process.argv.includes('--apply');

async function main() {
  await mongoose.connect(MONGO_URI);
  const User = require('../models/user');
  const user = await User.findOne({ email: EMAIL });
  if (!user) { console.error('User not found:', EMAIL); process.exit(1); }

  console.log('BEFORE:', JSON.stringify({
    id: user._id, name: user.name, email: user.email, country: user.country,
    emailVerified: user.emailVerified, approved: user.approved, status: user.status,
    paymentStatus: user.paymentStatus, paymentRefCode: user.paymentRefCode,
    hasStaleOtp: !!user.emailVerificationCode,
  }, null, 2));

  if (!APPLY) {
    console.log('\nDRY RUN — re-run with --apply to write these changes:');
    console.log(JSON.stringify({ name: 'Adaobi', emailVerified: true, country: 'nigeria', approved: true, clearStaleOtp: true }, null, 2));
    await mongoose.disconnect();
    return;
  }

  user.name = 'Adaobi';
  user.emailVerified = true;
  user.country = 'nigeria';
  user.approved = true;
  user.emailVerificationCode = undefined;
  user.emailVerificationExpire = undefined;
  await user.save();

  const after = await User.findOne({ email: EMAIL }).select('name country emailVerified approved status paymentStatus').lean();
  console.log('\nAFTER:', JSON.stringify(after, null, 2));
  console.log('\nDONE. She now uses Forgot Password on the login page (email OTP) to set her own password, then logs in normally.');
  await mongoose.disconnect();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
