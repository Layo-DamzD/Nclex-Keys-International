// Task 31: pull the newest registered student(s) + their payment/subscription state
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const db = mongoose.connection.db;

  const cols = await db.listCollections().toArray();
  const names = cols.map((c) => c.name).filter((n) => /user|student|member|payment|transaction|subscri/i.test(n));
  console.log('Relevant collections:', names.join(', '));

  // find the user/student collection by sampling
  for (const cn of ['students', 'users']) {
    if (!names.includes(cn)) continue;
    const col = db.collection(cn);
    const newest = await col.find({}).sort({ _id: -1 }).limit(5).toArray();
    console.log(`\n=== ${cn}: newest 5 ===`);
    for (const d of newest) {
      console.log(`[${d._id}] created=${d.createdAt ? d.createdAt.toISOString() : '?'} | name=${d.fullName || d.name || `${d.firstName || ''} ${d.lastName || ''}`.trim()} | email=${d.email} | phone=${d.phone || d.phoneNumber || '-'} | program=${d.programType || d.program || '-'}`);
    }
  }

  // newest payments/transactions (flutterwave)
  for (const cn of names.filter((n) => /payment|transaction/i.test(n))) {
    const col = db.collection(cn);
    const newest = await col.find({}).sort({ _id: -1 }).limit(3).toArray();
    console.log(`\n=== ${cn}: newest 3 ===`);
    for (const d of newest) {
      const email = d.email || d.customerEmail || (d.customer && d.customer.email) || '-';
      console.log(`[${d._id}] created=${d.createdAt ? d.createdAt.toISOString() : '?'} | email=${email} | status=${d.status || '-'} | amount=${d.amount || '-'} ${d.currency || ''}`);
    }
  }

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
