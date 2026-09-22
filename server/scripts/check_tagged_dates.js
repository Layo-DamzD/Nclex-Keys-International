// Task 29 one-off: when were the 44 masterSubject-tagged docs created, and by whom?
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const tagged = await Q.find(
    { masterSubject: { $exists: true, $ne: '' } },
    { projection: { createdAt: 1, masterSubject: 1, topic: 1, category: 1, uploadedBy: 1 } }
  ).sort({ createdAt: -1 }).limit(8).toArray();
  console.log('Newest tagged docs:');
  for (const d of tagged) {
    console.log(`  ${d.createdAt ? d.createdAt.toISOString().slice(0, 10) : '?'} | ${d.masterSubject} | topic: ${JSON.stringify(d.topic || '')} | cat: ${d.category} | by: ${(d.uploadedBy && d.uploadedBy.email) || 'null'}`);
  }
  const sinceSep = await Q.countDocuments({ masterSubject: { $ne: '' }, createdAt: { $gte: new Date('2026-09-01') } });
  const totalSinceSep = await Q.countDocuments({ createdAt: { $gte: new Date('2026-09-01') } });
  console.log(`Tagged & created since Sep 1: ${sinceSep} (of ${totalSinceSep} created since Sep 1)`);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
