/**
 * verifyMigration.js
 * Prints the migrated rationale for one formerly-DETAILED RATIONALE
 * question and one formerly-Batch 2-4 question to verify the output.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  // Pick the assignment question (was DETAILED RATIONALE)
  const q1 = await Question.findOne({
    programType: 'NCLEX-PN',
    questionText: /assigning clients to an experienced LPN\/LVN/,
  }).select('questionText correctAnswer rationale');

  console.log('='.repeat(70));
  console.log('SAMPLE 1 (was DETAILED RATIONALE → now Batch 5):');
  console.log('Q:', q1.questionText);
  console.log('CORRECT:', q1.correctAnswer);
  console.log('-'.repeat(70));
  console.log(q1.rationale);

  // Pick a Batch 2-4 question (any Q from Batch 4)
  const q2 = await Question.findOne({
    programType: 'NCLEX-PN',
    questionText: /peripheral arterial disease who reports calf discomfort/,
  }).select('questionText correctAnswer rationale');

  console.log('\n' + '='.repeat(70));
  console.log('SAMPLE 2 (was Batch 2-4 → now Batch 5):');
  console.log('Q:', q2.questionText);
  console.log('CORRECT:', q2.correctAnswer);
  console.log('-'.repeat(70));
  console.log(q2.rationale);

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
