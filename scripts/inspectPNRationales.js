/**
 * inspectPNRationales.js
 * Quick inspection — prints a sample NCLEX-PN question's rationale
 * to verify the current format before running the migration.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const pnQuestions = await Question.find({
    programType: 'NCLEX-PN',
    isDraft: { $ne: true },
  })
    .sort({ createdAt: 1 })
    .limit(3)
    .select('questionText rationale createdAt');

  console.log(`Found ${pnQuestions.length} sample PN questions:\n`);
  for (const q of pnQuestions) {
    console.log('='.repeat(70));
    console.log('Q:', q.questionText.substring(0, 80) + '...');
    console.log('Created:', q.createdAt);
    console.log('-'.repeat(70));
    console.log(q.rationale);
    console.log('');
  }

  // Count format types
  const allPN = await Question.find({
    programType: 'NCLEX-PN',
    isDraft: { $ne: true },
  }).select('rationale');

  let batch5Format = 0;       // has **CORRECT OPTION**
  let batch234Format = 0;     // has **CORRECT** (no OPTION)
  let batch1Format = 0;       // has **CORRECT OPTION: X** (with letter)
  let otherFormat = 0;

  for (const q of allPN) {
    if (!q.rationale) { otherFormat++; continue; }
    if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(q.rationale)) batch1Format++;
    else if (/\*\*CORRECT OPTION\*\*/.test(q.rationale)) batch5Format++;
    else if (/\*\*CORRECT\*\*/.test(q.rationale)) batch234Format++;
    else otherFormat++;
  }

  console.log('\n' + '='.repeat(70));
  console.log('FORMAT BREAKDOWN (NCLEX-PN questions):');
  console.log('  Batch 5 format (**CORRECT OPTION**):     ', batch5Format);
  console.log('  Batch 2-4 format (**CORRECT**):         ', batch234Format);
  console.log('  Batch 1 format (**CORRECT OPTION: X**): ', batch1Format);
  console.log('  Other / no rationale:                   ', otherFormat);
  console.log('  TOTAL:                                  ', allPN.length);

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
