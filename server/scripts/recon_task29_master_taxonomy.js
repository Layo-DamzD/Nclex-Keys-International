// Task 29 recon: master taxonomy adoption state in live DB
// Checks masterSubject/topic population across the Question collection.
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');

  const total = await Q.countDocuments({});
  const tagged = await Q.countDocuments({ masterSubject: { $exists: true, $ne: '' } });
  const withTopic = await Q.countDocuments({ topic: { $exists: true, $ne: '' } });
  console.log(`Total questions: ${total}`);
  console.log(`masterSubject populated: ${tagged} (${((tagged / total) * 100).toFixed(1)}%)`);
  console.log(`topic populated:         ${withTopic} (${((withTopic / total) * 100).toFixed(1)}%)`);

  // legacy category distribution (what students filter on)
  const cats = await Q.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray();
  console.log(`\nLegacy category distribution (${cats.length} distinct):`);
  for (const c of cats) console.log(`  ${String(c.n).padStart(5)}  ${c._id}`);

  // if any tagged, show their subject spread
  if (tagged > 0) {
    const subs = await Q.aggregate([
      { $match: { masterSubject: { $exists: true, $ne: '' } } },
      { $group: { _id: '$masterSubject', n: { $sum: 1 } } },
      { $sort: { n: -1 } },
    ]).toArray();
    console.log(`\nmasterSubject spread (${subs.length} distinct):`);
    for (const s of subs) console.log(`  ${String(s.n).padStart(5)}  ${s._id}`);
  }

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
