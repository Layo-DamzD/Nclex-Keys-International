/**
 * inspectDetailedRationale.js
 * Prints 2 sample "DETAILED RATIONALE" format questions with their
 * correctAnswer field, so we can verify the migration parser will work.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const samples = await Question.find({
    programType: 'NCLEX-PN',
    isDraft: { $ne: true },
    rationale: { $regex: /\*\*DETAILED RATIONALE\*\*/ },
  })
    .limit(2)
    .select('questionText options correctAnswer rationale');

  for (const q of samples) {
    console.log('='.repeat(70));
    console.log('Q:', q.questionText);
    console.log('OPTIONS:');
    q.options.forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    console.log('CORRECT ANSWER:', q.correctAnswer);
    console.log('-'.repeat(70));
    console.log('RATIONALE:');
    console.log(JSON.stringify(q.rationale, null, 2));
    console.log('');
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
