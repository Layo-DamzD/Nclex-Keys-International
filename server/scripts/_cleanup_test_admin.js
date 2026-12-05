// Deletes the temporary QA test admin created by _tmp_test_admin.js.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

(async () => {
  await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
  const r = await mongoose.connection.db.collection('users').deleteOne({ email: 'test-edit-bug@nclexkeysintl.com' });
  console.log('deleted test admin, removed:', r.deletedCount);
  await mongoose.disconnect();
})().catch(e => { console.error('ERR:', e.message); process.exit(1); });
