const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const stems = [
    'The LPN/LVN is caring for four pediatric clients. Which child should the nurse assess first?',
    'The LPN/LVN receives report on four pediatric clients. Which child should be assessed first?',
  ];

  for (const stem of stems) {
    const docs = await Question.find({ questionText: stem }).lean();
    console.log(`\n=== Stem: "${stem.substring(0, 80)}..." ===`);
    console.log(`Found ${docs.length} doc(s):`);
    for (const d of docs) {
      console.log(`  _id: ${d._id}`);
      console.log(`  programType: ${d.programType} | category: ${d.category} | clientNeed: ${d.clientNeed}`);
      console.log(`  correctAnswer: ${d.correctAnswer}`);
      console.log(`  options:`);
      d.options.forEach((o, i) => console.log(`    [${i}] ${o.substring(0, 120)}`));
      console.log('---');
    }
  }

  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
