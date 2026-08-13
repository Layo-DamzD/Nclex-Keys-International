/**
 * inspectFayeRNRationales_Full.js
 * Print 2 full samples from each non-batch5 format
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
  if (/\*\*Major Concept\*\*/.test(rationale) || /\*\*Correct Answer\*\*/.test(rationale)) return 'mixedcase';
  return 'unknown';
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const faye = await User.findOne({ email: FAYE_EMAIL });
  const fayeRN = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
  }).select('questionText options correctAnswer rationale type');

  const byFormat = {};
  for (const q of fayeRN) {
    const fmt = detectFormat(q.rationale);
    if (!byFormat[fmt]) byFormat[fmt] = [];
    byFormat[fmt].push(q);
  }

  console.log('FORMAT BREAKDOWN:');
  for (const [fmt, qs] of Object.entries(byFormat)) {
    console.log(`  ${fmt.padEnd(12)}: ${qs.length}`);
  }

  // Print 2 full samples per non-batch5 format
  for (const [fmt, qs] of Object.entries(byFormat)) {
    if (fmt === 'batch5' || fmt === 'empty') continue;
    console.log('\n' + '='.repeat(80));
    console.log(`SAMPLE 1 — FORMAT: ${fmt}`);
    console.log('='.repeat(80));
    const q1 = qs[0];
    console.log('Q:', q1.questionText.substring(0, 250));
    console.log('Options:');
    q1.options.forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    console.log('Type:', q1.type, '| Correct:', q1.correctAnswer);
    console.log('-'.repeat(80));
    console.log('FULL RATIONALE:');
    console.log(q1.rationale);

    if (qs.length > 1) {
      console.log('\n' + '='.repeat(80));
      console.log(`SAMPLE 2 — FORMAT: ${fmt}`);
      console.log('='.repeat(80));
      const q2 = qs[1];
      console.log('Q:', q2.questionText.substring(0, 250));
      console.log('Type:', q2.type, '| Correct:', q2.correctAnswer);
      console.log('-'.repeat(80));
      console.log('FULL RATIONALE:');
      console.log(q2.rationale);
    }
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
