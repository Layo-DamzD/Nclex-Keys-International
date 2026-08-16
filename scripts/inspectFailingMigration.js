/**
 * inspectFailingMigration.js
 * Print the rationale of 3 failing questions to debug parser.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const TARGET_IDS = [
  '6a7dc07494bc85afb7cfbf1c', // batch5 fail
  '6a71bd41abd56501a13f2737', // detailed fail
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  for (const id of TARGET_IDS) {
    const q = await Question.findById(id).select('questionText options correctAnswer rationale type');
    if (!q) { console.log('NOT FOUND:', id); continue; }
    console.log('='.repeat(80));
    console.log('ID:', id);
    console.log('Q:', q.questionText.substring(0, 200));
    console.log('Type:', q.type, '| Correct:', q.correctAnswer);
    if (q.options) {
      console.log('Options:');
      q.options.forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    }
    console.log('-'.repeat(80));
    console.log('RATIONALE (first 3000 chars):');
    console.log(q.rationale.substring(0, 3000));
    console.log();
  }

  // Also find one failing mixedcase question
  const mixedcaseFail = await Question.findOne({
    _id: { $nin: TARGET_IDS },
    rationale: { $regex: /\*\*Major Concept\*\*/ },
  }).select('questionText options correctAnswer rationale type');
  if (mixedcaseFail) {
    console.log('='.repeat(80));
    console.log('MIXEDCASE SAMPLE:', mixedcaseFail._id);
    console.log('Q:', mixedcaseFail.questionText.substring(0, 200));
    console.log('Type:', mixedcaseFail.type, '| Correct:', mixedcaseFail.correctAnswer);
    if (mixedcaseFail.options) {
      console.log('Options:');
      mixedcaseFail.options.forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    }
    console.log('-'.repeat(80));
    console.log('RATIONALE (first 3000 chars):');
    console.log(mixedcaseFail.rationale.substring(0, 3000));
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
