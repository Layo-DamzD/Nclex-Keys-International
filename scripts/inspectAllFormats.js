/**
 * inspectAllFormats.js
 * Print 1 sample from each non-screenshot format so we can see the source structure.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

function detectFormat(rationale) {
  if (!rationale) return 'empty';
  if (/\*\*DETAILED RATIONALE\*\*/.test(rationale)) return 'detailed';
  if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(rationale)) return 'batch1';
  if (/\*\*Major Concept\*\*/.test(rationale) || /\*\*Correct Answer\*\*/.test(rationale)) return 'mixedcase';
  if (/^\*\*CORRECT\*\*/m.test(rationale) && /^\*\*INCORRECT\*\*/m.test(rationale)) return 'screenshot';
  if (/\*\*CORRECT OPTION\*\*/.test(rationale) && /\*\*INCORRECT OPTIONS\*\*/.test(rationale)) return 'batch5';
  if (/\*\*CORRECT\*\*/.test(rationale) && /\*\*INCORRECT\*\*/.test(rationale)) return 'screenshot';
  return 'unknown';
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const all = await Question.find({ isDraft: { $ne: true } })
    .select('questionText options correctAnswer rationale type programType');

  const samples = {};
  for (const q of all) {
    const fmt = detectFormat(q.rationale);
    if (!samples[fmt]) samples[fmt] = q;
    if (Object.keys(samples).length >= 6) break;
  }

  for (const [fmt, q] of Object.entries(samples)) {
    console.log('='.repeat(80));
    console.log(`FORMAT: ${fmt}`);
    console.log('='.repeat(80));
    console.log('Q:', q.questionText.substring(0, 200));
    console.log('Type:', q.type, '| Program:', q.programType, '| Correct:', q.correctAnswer);
    if (q.options && q.options.length) {
      console.log('Options:');
      q.options.forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    }
    console.log('-'.repeat(80));
    console.log('RATIONALE (first 2500 chars):');
    console.log(q.rationale.substring(0, 2500));
    if (q.rationale.length > 2500) console.log(`... [truncated, total: ${q.rationale.length}]`);
    console.log();
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
