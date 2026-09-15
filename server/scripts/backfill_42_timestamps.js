// Backfill createdAt/updatedAt/timesUsed/correctAttempts/incorrectAttempts
// on the 42 docs inserted by the crashed apply (raw insertMany skipped schema defaults).
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');

  const cutoff = mongoose.Types.ObjectId.createFromTime(Math.floor(Date.now() / 1000) - 3600);
  const recent = await Q.find({ _id: { $gte: cutoff }, createdAt: { $exists: false } }).toArray();
  console.log('docs to backfill:', recent.length);

  for (const d of recent) {
    const ts = d._id.getTimestamp();
    const r = await Q.updateOne({ _id: d._id }, { $set: {
      createdAt: ts, updatedAt: ts,
      timesUsed: 0, correctAttempts: 0, incorrectAttempts: 0,
    } });
    if (r.modifiedCount !== 1) console.log('WARN: not updated', String(d._id));
  }
  console.log('Backfill complete.');
  const check = await Q.countDocuments({ _id: { $gte: cutoff }, createdAt: { $exists: false } });
  console.log('remaining without createdAt:', check);
  await mongoose.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
