/**
 * inspectFayeRNRationales.js
 * ─────────────────────────────────────────
 * Inspects all NCLEX-RN questions uploaded by Faye (layofayefara@gmail.com)
 * to determine which rationale format each one is in.
 *
 * Prints format counts + 2 sample questions from each non-Batch-5 format.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const FAYE_EMAIL = 'layofayefara@gmail.com';

function detectFormat(rationale) {
  if (!rationale) return 'empty';
  if (/\*\*DETAILED RATIONALE\*\*/.test(rationale)) return 'detailed';
  if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(rationale)) return 'batch1';
  if (/\*\*CORRECT OPTION\*\*/.test(rationale)) return 'batch5';
  if (/\*\*CORRECT\*\*/.test(rationale) && /\*\*INCORRECT\*\*/.test(rationale)) return 'batch234';
  return 'unknown';
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const faye = await User.findOne({ email: FAYE_EMAIL });
  if (!faye) {
    console.error('Faye not found for', FAYE_EMAIL);
    process.exit(1);
  }
  console.log('Faye _id:', faye._id);

  const fayeRN = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
  }).select('questionText correctAnswer rationale type');

  console.log(`Found ${fayeRN.length} RN questions uploaded by Faye`);

  const byFormat = {};
  for (const q of fayeRN) {
    const fmt = detectFormat(q.rationale);
    if (!byFormat[fmt]) byFormat[fmt] = [];
    byFormat[fmt].push(q);
  }

  console.log('\nFORMAT BREAKDOWN:');
  for (const [fmt, qs] of Object.entries(byFormat)) {
    console.log(`  ${fmt.padEnd(12)}: ${qs.length}`);
  }

  // Print 1 sample per non-batch5 format
  for (const [fmt, qs] of Object.entries(byFormat)) {
    if (fmt === 'batch5' || fmt === 'empty') continue;
    console.log('\n' + '='.repeat(70));
    console.log(`SAMPLE FOR FORMAT: ${fmt} (${qs.length} questions)`);
    console.log('='.repeat(70));
    const q = qs[0];
    console.log('Q:', q.questionText.substring(0, 200));
    console.log('Type:', q.type, '| Correct:', q.correctAnswer);
    console.log('-'.repeat(70));
    console.log('RATIONALE (first 1500 chars):');
    console.log(q.rationale.substring(0, 1500));
    if (q.rationale.length > 1500) {
      console.log(`... [truncated, total length: ${q.rationale.length}]`);
    }
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
