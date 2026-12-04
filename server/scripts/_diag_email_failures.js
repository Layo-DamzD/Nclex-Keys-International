// Read-only diagnostic: dump recent EmailFailureLog entries from production.
// Does NOT print the connection string. Only summarizes failures.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

(async () => {
  try {
    await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
    console.log('connected OK');
    const EmailFailureLog = require('../models/EmailFailureLog');
    const docs = await EmailFailureLog.find().sort({ lastAttemptAt: -1 }).limit(12).lean();
    console.log(`total failure log entries: ${await EmailFailureLog.countDocuments()}`);
    console.log(`unresolved: ${await EmailFailureLog.countDocuments({ resolved: { $ne: true } })}`);
    for (const d of docs) {
      console.log('---');
      console.log('kind:', d.kind, '| resolved:', d.resolved ?? false);
      console.log('attempted:', d.lastAttemptAt ? new Date(d.lastAttemptAt).toISOString() : '?');
      console.log('to:', d.to, '| subject:', (d.subject || '').slice(0, 60));
      console.log('reason:', d.reason, '| hint:', (d.hint || '').slice(0, 120));
      console.log('error:', (d.error || '').slice(0, 200));
      const p = d.payload || {};
      console.log('payload.to:', p.to, '| txRef:', p.txRef || '');
    }
  } catch (e) {
    console.error('DIAG ERROR:', e.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
