// Read-only: what did students actually experience recently?
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+/)?.[0];

(async () => {
  try {
    await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
    const db = mongoose.connection.db;
    const since14 = new Date(Date.now() - 14 * 24 * 3600 * 1000);

    // ── Renewal enquiries (channel=renewal) ──
    console.log('===== RENEWAL ENQUIRIES (last 14d) =====');
    let enq = [];
    try {
      enq = await db.collection('enquiries').find({ createdAt: { $gte: since14 } }).sort({ createdAt: -1 }).limit(15).toArray();
    } catch (e) { console.log('(enquiries query error:', e.message, ')'); }
    for (const e of enq) console.log(JSON.stringify({ at: e.createdAt, channel: e.channel, name: e.name, email: e.email, status: e.status, msg: String(e.message || e.enquiryMessage || '').slice(0, 200) }));
    if (!enq.length) console.log('(no enquiries in 14d)');

    // ── Support / exam support messages ──
    console.log('\n===== EXAMSUPPORT MESSAGES (last 14d) =====');
    let sup = [];
    try {
      sup = await db.collection('examsupportmessages').find({ createdAt: { $gte: since14 } }).sort({ createdAt: -1 }).limit(15).toArray();
    } catch (e) { console.log('(support query error:', e.message, ')'); }
    for (const s of sup) console.log(JSON.stringify({ at: s.createdAt, from: s.email || s.name, msg: String(s.message || s.text || '').slice(0, 200) }));
    if (!sup.length) console.log('(no support messages)');

    // ── SystemLog: recent warnings/errors incl login failures (7d TTL) ──
    console.log('\n===== RECENT SYSLOG WARN/ERROR (last 7d) =====');
    const logs = await db.collection('systemlogs').find({
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) },
      level: { $in: ['warning', 'error'] }
    }).sort({ createdAt: -1 }).limit(25).toArray();
    for (const l of logs) console.log(JSON.stringify({ at: l.createdAt, lvl: l.level, act: l.action, det: String(l.details || '').slice(0, 130), cat: l.category, ev: l.eventType }));
    if (!logs.length) console.log('(none)');

    // ── Recent logins by expired students (7d) ──
    console.log('\n===== LOGIN-ACTION LOGS (last 7d) =====');
    const lgs = await db.collection('systemlogs').find({
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) },
      $or: [{ action: /login/i }, { details: /login/i }]
    }).sort({ createdAt: -1 }).limit(20).toArray();
    for (const l of lgs) console.log(JSON.stringify({ at: l.createdAt, act: l.action, det: String(l.details || '').slice(0, 130), lvl: l.level }));
    if (!lgs.length) console.log('(no login logs in 7d)');
  } catch (e) {
    console.error('DIAG ERROR:', e.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
