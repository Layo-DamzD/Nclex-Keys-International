/**
 * checkBatch9Duplicates.js — Verify that the 3 skipped Batch 9 questions
 * are truly duplicates of existing DB questions (so it's safe to skip them).
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const SKIPPED_TEXTS = [
  'The LPN/LVN is caring for four postpartum clients. Which client should be assessed first?',
  'The LPN/LVN is caring for four pediatric clients. Which child should the nurse assess first?',
  'An experienced LPN/LVN is supervising an experienced UAP. Which report from the UAP requires the LPN/LVN to assess the client first?',
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  for (const text of SKIPPED_TEXTS) {
    console.log('─'.repeat(80));
    console.log('Q:', text.substring(0, 80) + '...');
    const matches = await Question.find({ questionText: text }).lean();
    console.log(`  → ${matches.length} match(es) found`);
    for (const m of matches) {
      console.log(`    _id: ${m._id}`);
      console.log(`    programType: ${m.programType}`);
      console.log(`    category: ${m.category}`);
      console.log(`    clientNeed: ${m.clientNeed}`);
      console.log(`    difficulty: ${m.difficulty}`);
      console.log(`    correctAnswer: ${m.correctAnswer}`);
      console.log(`    options[0]: ${(m.options && m.options[0]) ? m.options[0].substring(0, 80) : 'N/A'}...`);
      console.log(`    rationale length: ${m.rationale ? m.rationale.length : 0} chars`);
      console.log(`    rationale has 5 bold headings: ${m.rationale && m.rationale.includes('**MAJOR CONCEPT**') && m.rationale.includes('**CORRECT OPTION**') && m.rationale.includes('**INCORRECT OPTIONS**') && m.rationale.includes('**CLOSEST DISTRACTOR**') && m.rationale.includes('**NURSING EXAM KEYS REASONING**')}`);
      console.log(`    createdAt: ${m.createdAt}`);
    }
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
