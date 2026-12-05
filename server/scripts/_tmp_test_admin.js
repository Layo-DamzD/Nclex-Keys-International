// TEMPORARY test admin for reproducing the Edit-question bug in the browser.
// Deleted by _cleanup_test_admin.js immediately after diagnosis.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

const User = require('../models/user');

(async () => {
  await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
  const email = 'test-edit-bug@nclexkeysintl.com';
  await User.deleteOne({ email });
  const u = await User.create({
    name: 'QA Bot',
    email,
    password: 'QaEditBug!2026x',
    role: 'admin',
    approved: true,
    status: 'active',
    adminEmailVerified: true,
    accessCode: '424242'
  });
  console.log('created test admin:', u.email, u._id);
  await mongoose.disconnect();
})().catch(e => { console.error('ERR:', e.message); process.exit(1); });
