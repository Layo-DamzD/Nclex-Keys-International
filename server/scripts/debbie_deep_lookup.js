// TEMPORARY diagnosis step 2: find ANY trace of "Debbie" across collections.
// Read-only. Broad /deb/i match on name/email/phone/message fields.
const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || process.env.MONGO_URI
  || require('fs').readFileSync(__dirname + '/resend_failed_admin_emails.js', 'utf8')
      .match(/mongodb\+srv:\/\/[^']+|mongodb:\/\/[^']+$/)?.[0];

const { model, Schema, Types } = mongoose;

(async () => {
  await mongoose.connect(uri, { dbName: 'nclexkeys', serverSelectionTimeoutMS: 20000 });
  const rx = { $regex: 'deb', $options: 'i' };
  const or = (fields) => ({ $or: fields.map((f) => ({ [f]: rx })) });

  // 1. All users (any role) with deb in name/email
  const User = model('User', new Schema({}, { strict: false, collection: 'users' }));
  const users = await User.find(or(['name', 'email'])).lean();
  console.log('=== USERS matching /deb/i:', users.length);
  users.forEach((u) => console.log(JSON.stringify({ _id: u._id, name: u.name, email: u.email, role: u.role, status: u.status, createdAt: u.createdAt })));

  // 2. Payments
  const Payment = model('Payment', new Schema({}, { strict: false, collection: 'payments' }));
  const pays = await Payment.find(or(['email', 'customerName', 'customer_email', 'name', 'fullName'])).sort({ createdAt: -1 }).limit(10).lean();
  console.log('=== PAYMENTS matching /deb/i:', pays.length);
  pays.forEach((p) => console.log(JSON.stringify({ txRef: p.txRef, email: p.email, name: p.customerName || p.name || p.fullName, status: p.status || p.paymentStatus, amount: p.amount, at: p.createdAt })));

  // 3. Enquiries
  const Enquiry = model('Enquiry', new Schema({}, { strict: false, collection: 'enquiries' }));
  const enq = await Enquiry.find(or(['name', 'email', 'phone', 'message'])).sort({ createdAt: -1 }).limit(10).lean();
  console.log('=== ENQUIRIES matching /deb/i:', enq.length);
  enq.forEach((e) => console.log(JSON.stringify({ name: e.name, email: e.email, phone: e.phone, msg: (e.message || '').slice(0, 80), at: e.createdAt })));

  // 4. Support / exam-support messages
  const Sup = model('ExamSupportMessage', new Schema({}, { strict: false, collection: 'examsupportmessages' }));
  const sup = await Sup.find(or(['name', 'email', 'phone', 'message'])).sort({ createdAt: -1 }).limit(10).lean();
  console.log('=== EXAM SUPPORT MSGS matching /deb/i:', sup.length);
  sup.forEach((m) => console.log(JSON.stringify({ name: m.name, email: m.email, phone: m.phone, msg: (m.message || '').slice(0, 80), at: m.createdAt })));

  // 5. Public test leads
  const Lead = model('PublicTestLead', new Schema({}, { strict: false, collection: 'publictestleads' }));
  const leads = await Lead.find(or(['name', 'email', 'phone'])).sort({ createdAt: -1 }).limit(10).lean();
  console.log('=== PUBLIC TEST LEADS matching /deb/i:', leads.length);
  leads.forEach((l) => console.log(JSON.stringify({ name: l.name, email: l.email, phone: l.phone, at: l.createdAt })));

  // 6. Email failure logs
  const EFL = model('EmailFailureLog', new Schema({}, { strict: false, collection: 'emailfailurelogs' }));
  const efl = await EFL.find(or(['to', 'email'])).sort({ createdAt: -1 }).limit(10).lean();
  console.log('=== EMAIL FAILURES matching /deb/i:', efl.length);
  efl.forEach((f) => console.log(JSON.stringify({ to: f.to || f.email, subject: f.subject, reason: (f.reason || f.error || '').slice(0, 60), at: f.createdAt })));

  // 7. System logs mentioning deb
  const Log = model('SystemLog', new Schema({}, { strict: false, collection: 'systemlogs' }));
  const logs = await Log.find(or(['message', 'email', 'meta.email', 'details.email'])).sort({ createdAt: -1 }).limit(10).lean();
  console.log('=== SYSTEM LOGS matching /deb/i:', logs.length);
  logs.forEach((l) => console.log(JSON.stringify({ msg: (l.message || '').slice(0, 100), email: l.email || l.meta?.email || l.details?.email, at: l.createdAt })));

  // 8. Chat messages (chatbot conversations)
  const Chat = model('ChatMessage', new Schema({}, { strict: false, collection: 'chatmessages' }));
  let chats = [];
  try { chats = await Chat.find(or(['email', 'name', 'message'])).sort({ createdAt: -1 }).limit(5).lean(); } catch { /* collection may not exist */ }
  console.log('=== CHAT MESSAGES matching /deb/i:', chats.length);
  chats.forEach((c) => console.log(JSON.stringify({ email: c.email || c.name, msg: (c.message || '').slice(0, 80), at: c.createdAt })));

  await mongoose.disconnect();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
