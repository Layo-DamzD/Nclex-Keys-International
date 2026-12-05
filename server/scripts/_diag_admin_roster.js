// Read-only: list all admin/superadmin accounts (who could approve admins).
const mongoose = require('mongoose');
const path = require('path');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(path.join(__dirname, 'resend_failed_admin_emails.js'), 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

(async () => {
  await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
  const docs = await mongoose.connection.db.collection('users')
    .find({ role: { $in: ['admin', 'superadmin'] } })
    .project({ name: 1, email: 1, role: 1, approved: 1, adminEmailVerified: 1, createdAt: 1, senderEmail: 1, lastSuccessfulLoginAt: 1 })
    .sort({ createdAt: 1 }).toArray();
  for (const d of docs) {
    console.log(JSON.stringify({
      name: d.name, email: d.email, role: d.role, approved: d.approved,
      verified: d.adminEmailVerified, createdAt: d.createdAt, lastLogin: d.lastSuccessfulLoginAt
    }));
  }
  await mongoose.disconnect();
})().catch(e => { console.error('ERR:', e.message); process.exit(1); });
