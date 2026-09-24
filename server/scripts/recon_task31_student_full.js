// Task 31: full doc for the newest student + email config introspection
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const db = mongoose.connection.db;

  const u = await db.collection('users').findOne({ email: 'doyen29@gmail.com' });
  if (u) {
    const clone = { ...u };
    if (clone.password) clone.password = `<hash ${String(clone.password).slice(0, 12)}...>`;
    if (clone.faceDescriptor) clone.faceDescriptor = `<${clone.faceDescriptor.length} floats>`;
    console.log('=== FULL USER DOC: Adedoyin ===');
    console.log(JSON.stringify(clone, null, 1));
  }

  const p = await db.collection('payments').findOne({ email: 'doyen29@gmail.com', status: 'captured' });
  if (p) {
    console.log('\n=== CAPTURED PAYMENT ===');
    console.log(JSON.stringify({ ...p, faceDescriptor: undefined }, null, 1).slice(0, 1200));
  }

  // any email log collection?
  const cols = await db.listCollections().toArray();
  console.log('\nAll collections:', cols.map((c) => c.name).join(', '));

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
