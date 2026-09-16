// Task 28 backfill: set counter defaults on the 17 Q561-577 docs (raw insertMany bypassed schema defaults)
const fs = require('fs');
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';
const SNAP = JSON.parse(fs.readFileSync('/home/z/my-project/download/rn_recognize_cues_q561_577_import_snapshot.json', 'utf8'));

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const ids = SNAP.insertedIds.map((s) => new mongoose.Types.ObjectId(s));
  const r = await Q.updateMany(
    { _id: { $in: ids }, timesUsed: { $exists: false } },
    { $set: { timesUsed: 0, correctAttempts: 0, incorrectAttempts: 0 } },
  );
  console.log(`Backfilled counters on ${r.modifiedCount} docs`);
  const check = await Q.countDocuments({ _id: { $in: ids }, timesUsed: { $exists: true }, correctAttempts: { $exists: true }, incorrectAttempts: { $exists: true } });
  console.log(`Docs with all 3 counters present: ${check}/${ids.length}`);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
