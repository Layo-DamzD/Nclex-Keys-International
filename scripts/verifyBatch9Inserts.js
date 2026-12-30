/**
 * verifyBatch9Inserts.js — Spot-check rationales for inserted Batch 9 questions.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const SAMPLE_TEXTS = [
  'The LPN/LVN receives report on four clients with cardiovascular disorders. Which client should the nurse assess first?', // Q161
  'The LPN/LVN is caring for four children with respiratory disorders. Which child requires immediate intervention?', // Q162
  'The LPN/LVN reviews morning findings for four clients receiving cardiovascular medications. Which finding requires priority follow-up?', // Q163
  'The LPN/LVN is assisting with four clients in labor. Which finding requires immediate intervention?', // Q164
  'The LPN/LVN reviews laboratory findings for four clients. Which client requires immediate follow-up?', // Q174
  'The LPN/LVN receives report on four clients with endocrine disorders. Which client requires immediate assessment?', // Q176
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  for (const text of SAMPLE_TEXTS) {
    console.log('═'.repeat(80));
    const q = await Question.findOne({ questionText: text, programType: 'NCLEX-PN' }).lean();
    if (!q) { console.log('NOT FOUND:', text.substring(0, 60)); continue; }
    console.log(`Q: ${q.questionText.substring(0, 80)}...`);
    console.log(`  category: ${q.category}`);
    console.log(`  clientNeed: ${q.clientNeed}`);
    console.log(`  difficulty: ${q.difficulty}`);
    console.log(`  correctAnswer: ${q.correctAnswer}`);
    console.log(`  options count: ${q.options.length}`);
    console.log(`  rationale length: ${q.rationale.length} chars`);
    const headings = ['**MAJOR CONCEPT**', '**CORRECT OPTION**', '**INCORRECT OPTIONS**', '**CLOSEST DISTRACTOR**', '**NURSING EXAM KEYS REASONING**'];
    const present = headings.filter(h => q.rationale.includes(h));
    console.log(`  bold headings present: ${present.length}/5 → ${present.map(h => h.replace(/\*\*/g, '')).join(', ')}`);
    // Check for bullets
    const hasBullet = /^\s*[-*•]\s/m.test(q.rationale);
    console.log(`  has bullet prefix anywhere: ${hasBullet}`);
    // Show first 200 chars of rationale
    console.log(`  rationale preview:\n    ${q.rationale.substring(0, 300).replace(/\n/g, '\n    ')}...`);
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
