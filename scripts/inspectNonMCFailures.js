/**
 * inspectNonMCFailures.js
 * Print 3 failing non-MC questions to see their rationale structure.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const TARGET_IDS = [
  '6a70c25480f440e649948fb6', // detailed fail
  '6a37daa67d00ddd953f60844', // mixedcase cloze-dropdown
  '6a209f631f7818590dd5d061', // mixedcase matrix
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  for (const id of TARGET_IDS) {
    const q = await Question.findById(id).select('questionText correctAnswer rationale type options');
    if (!q) { console.log('NOT FOUND:', id); continue; }
    console.log('='.repeat(80));
    console.log('ID:', id, '| Type:', q.type);
    console.log('Q:', q.questionText.substring(0, 200));
    console.log('Correct:', q.correctAnswer);
    console.log('-'.repeat(80));
    console.log('RATIONALE (first 2000 chars):');
    console.log(q.rationale.substring(0, 2000));
    console.log();
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
