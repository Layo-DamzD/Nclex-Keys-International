// Read-only investigation: Martha & Funmilayo Adeniyi admin access,
// renewal payment failures, recent error logs.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

const SENSITIVE = /password|token|code|descriptor|hash|otp/i;

(async () => {
  try {
    await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
    const db = mongoose.connection.db;
    const users = db.collection('users');
    const logs = db.collection('systemlogs');
    const payments = db.collection('payments');

    // ── 1. The two accounts ──
    console.log('===== 1. MARTHA / FUNMILAYO ADENIYI ACCOUNTS =====');
    const targets = await users.find({
      $or: [
        { name: /adeniyi/i },
        { email: /adeniyi|martha|funmi/i }
      ]
    }).toArray();
    for (const u of targets) {
      const safe = {};
      for (const [k, v] of Object.entries(u.toObject ? u.toObject() : u)) {
        if (SENSITIVE.test(k)) continue;
        if (k === 'adminDeviceLogins') {
          safe.adminDeviceLogins = (v || []).map(d => ({
            at: d.loginAt || d.at || d.createdAt, ip: d.ip, ua: String(d.userAgent || '').slice(0, 60)
          }));
          continue;
        }
        safe[k] = (v instanceof Date) ? v.toISOString() : (typeof v === 'object' && v !== null ? JSON.stringify(v).slice(0, 200) : v);
      }
      console.log(JSON.stringify(safe));
    }
    if (!targets.length) console.log('(no matching users)');

    // ── 2. Logs mentioning them (7d TTL) ──
    console.log('\n===== 2. SYSTEMLOG MENTIONS (martha/funmi/adeniyi) =====');
    const mentions = await logs.find({
      $or: [{ details: /adeniyi|martha|funmi/i }, { action: /adeniyi|martha|funmi/i }]
    }).sort({ createdAt: -1 }).limit(15).toArray();
    for (const l of mentions) console.log(JSON.stringify({ at: l.createdAt, action: l.action, details: String(l.details || '').slice(0, 160), ip: l.ip, user: l.user }));
    if (!mentions.length) console.log('(none found — TTL 7d may have expired them)');

    // ── 3. Recent admin-approval-ish log entries ──
    console.log('\n===== 3. APPROVAL / ADMIN-SIGNUP LOGS (30d window attempt) =====');
    const approvals = await logs.find({
      $or: [
        { action: /approv|admin.?signup|admin.?verif/i },
        { details: /approv/i },
        { category: 'admin' }
      ]
    }).sort({ createdAt: -1 }).limit(20).toArray();
    for (const l of approvals) console.log(JSON.stringify({ at: l.createdAt, action: l.action, details: String(l.details || '').slice(0, 160), user: l.user }));
    if (!approvals.length) console.log('(none found)');

    // ── 4. Renewal payment attempts (last 30d) ──
    console.log('\n===== 4. RENEWAL PAYMENTS (last 30d) =====');
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const renewals = await payments.find({ isRenewal: true, createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(15).toArray();
    for (const p of renewals) {
      console.log(JSON.stringify({
        txRef: p.txRef, at: p.createdAt, email: p.email, status: p.status,
        method: p.method, bucket: p.bucket, amount: p.amount, currency: p.currency,
        errors: (p.webhookPayloads || []).filter(w => w.payload && w.payload.error).map(w => w.payload.error).slice(0, 2)
      }));
    }
    if (!renewals.length) console.log('(no renewal attempts in last 30d!)');

    // ── 5. Recent error logs (7d TTL) ──
    console.log('\n===== 5. RECENT ERROR LOGS (last 7d, renew/payment related) =====');
    const errLogs = await logs.find({
      level: 'error', createdAt: { $gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) }
    }).sort({ createdAt: -1 }).limit(25).toArray();
    for (const l of errLogs) console.log(JSON.stringify({ at: l.createdAt, action: l.action, details: String(l.details || '').slice(0, 140), cat: l.category, ev: l.eventType }));
    if (!errLogs.length) console.log('(no error-level logs)');

    // ── 6. Expired students who might be trying to renew ──
    console.log('\n===== 6. EXPIRED STUDENTS (sample, for live endpoint test) =====');
    const expired = await users.find({
      role: 'student', emailVerified: true,
      $or: [{ subscriptionEndDate: { $lt: new Date() } }, { subscriptionEndDate: null }]
    }).limit(6).toArray();
    for (const u of expired) console.log(JSON.stringify({ email: u.email, name: u.name, role: u.role, emailVerified: u.emailVerified, subEnd: u.subscriptionEndDate, status: u.status }));
    console.log('expired-student count:', await users.countDocuments({ role: 'student', emailVerified: true, $or: [{ subscriptionEndDate: { $lt: new Date() } }, { subscriptionEndDate: null }] }));
  } catch (e) {
    console.error('DIAG ERROR:', e.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
