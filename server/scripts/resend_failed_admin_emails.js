// Task 31 ops tool: resend admin notifications that failed to send.
// Finds unresolved EmailFailureLog rows (kind: 'new_student_signup' or
// 'renewal_admin_notification') and re-sends them by kind.
//
// Usage (run where email env vars exist — Render API service shell or local with server/.env):
//   node server/scripts/resend_failed_admin_emails.js            # resend all unresolved
//   node server/scripts/resend_failed_admin_emails.js --dry-run  # just list them
//   node server/scripts/resend_failed_admin_emails.js --txRef NCX-XXXXXX   # resend one
require('dotenv')?.config?.({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { sendNewStudentSignupAdminEmail, sendRenewalPaymentAdminEmail } = require('../services/emailService');

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const txRefIdx = args.indexOf('--txRef');
const txRefFilter = txRefIdx >= 0 ? args[txRefIdx + 1] : null;

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const EmailFailureLog = mongoose.model('EmailFailureLog', require('../models/EmailFailureLog').schema);

  const filter = { kind: { $in: ['new_student_signup', 'renewal_admin_notification'] }, resolved: false };
  if (txRefFilter) filter['payload.txRef'] = txRefFilter;
  const failures = await EmailFailureLog.find(filter).sort({ createdAt: 1 }).lean();
  console.log(`Unresolved admin email failures (signup + renewal): ${failures.length}`);
  if (failures.length === 0) {
    console.log('Nothing to resend. ✔');
    await mongoose.disconnect();
    return;
  }
  for (const f of failures) {
    console.log(`\n[${f._id}] ${f.subject} | reason=${f.reason} | error=${f.error || '-'} | attempts=${f.attempts} | created=${f.createdAt ? new Date(f.createdAt).toISOString() : '?'}`);
    console.log(`   student: ${f.payload?.studentName} <${f.payload?.studentEmail}> | txRef=${f.payload?.txRef}`);
  }
  if (dryRun) {
    console.log('\nDRY RUN — nothing sent. Re-run without --dry-run to resend.');
    await mongoose.disconnect();
    return;
  }
  for (const f of failures) {
    try {
      const senderFn = f.kind === 'renewal_admin_notification' ? sendRenewalPaymentAdminEmail : sendNewStudentSignupAdminEmail;
      const r = await senderFn(f.payload);
      if (r && r.sent) {
        await EmailFailureLog.updateOne({ _id: f._id }, { resolved: true, resolvedAt: new Date(), $inc: { attempts: 1 }, lastAttemptAt: new Date() });
        console.log(`✔ resent OK → ${f.payload.studentEmail}`);
      } else {
        await EmailFailureLog.updateOne({ _id: f._id }, { $inc: { attempts: 1 }, lastAttemptAt: new Date(), reason: r?.reason || 'unknown', hint: r?.hint || '', error: r?.error || '' });
        console.log(`✖ resend failed (${r?.reason || 'unknown'}): ${r?.error || r?.hint || ''}`);
      }
    } catch (err) {
      await EmailFailureLog.updateOne({ _id: f._id }, { $inc: { attempts: 1 }, lastAttemptAt: new Date(), reason: 'exception', error: err.message });
      console.log(`✖ resend exception: ${err.message}`);
    }
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
