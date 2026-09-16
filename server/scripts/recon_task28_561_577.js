// Task 28 pre-flight recon: current bank state before importing Q561-577
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const total = await Q.countDocuments({});
  const drafts = await Q.countDocuments({ isDraft: true });
  const series = await Q.countDocuments({ clientNeed: 'Recognize Cues' });
  console.log(`DB total: ${total} | drafts: ${drafts} | Recognize Cues series: ${series}`);

  // newest 10 docs — check for owner parallel activity
  const newest = await Q.find({}, { projection: { questionText: 1, category: 1, createdAt: 1, type: 1, clientNeed: 1 } })
    .sort({ _id: -1 }).limit(10).toArray();
  console.log('\nNewest 10 docs:');
  for (const d of newest) {
    console.log(`  ${d._id} | ${d.createdAt ? d.createdAt.toISOString() : 'no-ts'} | ${d.type} | ${d.clientNeed || '-'} | ${String(d.questionText).slice(0, 70)}`);
  }

  // spot-check none of Q561-577 stems already exist (sample 4 distinctive stems)
  const probes = [
    'A client presents repeatedly with injuries described as accidental',
    'An 82-year-old dependent client lives with an adult caregiver',
    'A client underwent targeted temperature management after cardiac arrest',
    'A farm worker is exposed to an insecticide',
  ];
  console.log('\nStem probes for Q561-577 overlap:');
  for (const p of probes) {
    const n = await Q.countDocuments({ questionText: new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
    console.log(`  [${n}] ${p.slice(0, 60)}`);
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
