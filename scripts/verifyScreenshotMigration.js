/**
 * verifyScreenshotMigration.js
 * Spot-check 3 migrated questions: 1 MC, 1 SATA, 1 PN.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  // 1 MC RN question
  const mc = await Question.findOne({
    isDraft: { $ne: true },
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    rationale: { $regex: /^\*\*CORRECT\*\*/m },
  }).select('questionText options correctAnswer rationale type');

  // 1 SATA question
  const sata = await Question.findOne({
    isDraft: { $ne: true },
    type: 'sata',
    rationale: { $regex: /^\*\*CORRECT\*\*/m },
  }).select('questionText options correctAnswer rationale type');

  // 1 PN question
  const pn = await Question.findOne({
    isDraft: { $ne: true },
    programType: 'NCLEX-PN',
    rationale: { $regex: /^\*\*CORRECT\*\*/m },
  }).select('questionText options correctAnswer rationale type');

  for (const q of [mc, sata, pn].filter(Boolean)) {
    console.log('='.repeat(80));
    console.log('Type:', q.type, '| Correct:', q.correctAnswer);
    console.log('Q:', q.questionText.substring(0, 200));
    if (q.options) {
      console.log('Options:');
      q.options.forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    }
    console.log('-'.repeat(80));
    console.log('RATIONALE:');
    console.log(q.rationale);
    console.log();
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
