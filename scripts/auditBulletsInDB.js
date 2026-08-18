/**
 * auditBulletsInDB.js
 * ───────────────────────────────
 * Count how many question rationales in the DB currently have "- A." style
 * bullet prefixes on option lines. Breaks down by programType and by batch
 * (where detectable). Helps scope the migration.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[audit-bullets]`, ...args);

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  // Find all rationales that contain a bulleted option line like "- A. " through "- D. "
  const all = await Question.find({
    rationale: { $regex: /^\s*-\s+[A-D]\.\s/m },
  }, { programType: 1, category: 1, difficulty: 1, questionText: 1, rationale: 1 }).lean();

  log(`Total questions with bulleted option lines: ${all.length}`);
  log('═'.repeat(70));

  // Group by programType
  const byProgram = {};
  for (const q of all) {
    const k = q.programType || '(unknown)';
    byProgram[k] = (byProgram[k] || 0) + 1;
  }
  log('By programType:');
  for (const [k, v] of Object.entries(byProgram)) {
    log(`  ${k}: ${v}`);
  }

  // For NCLEX-PN, count bulleted lines per question (sanity check — should be ~3 per question = the 3 incorrect options)
  const pnCounts = [];
  for (const q of all) {
    if (q.programType !== 'NCLEX-PN') continue;
    const matches = q.rationale.match(/^\s*-\s+[A-D]\.\s/gm) || [];
    pnCounts.push(matches.length);
  }
  if (pnCounts.length) {
    const total = pnCounts.reduce((a, b) => a + b, 0);
    const min = Math.min(...pnCounts);
    const max = Math.max(...pnCounts);
    const avg = (total / pnCounts.length).toFixed(2);
    log(`\nNCLEX-PN bulleted-line counts: total=${total}, min=${min}, max=${max}, avg=${avg}`);
  }

  // Show first 3 sample questions (preview the bullets)
  log('\n═'.repeat(70));
  log('SAMPLE (first 3 NCLEX-PN questions with bullets):');
  const pnSamples = all.filter((q) => q.programType === 'NCLEX-PN').slice(0, 3);
  for (const q of pnSamples) {
    log(`\n_id ${q._id} | ${q.category} | diff=${q.difficulty}`);
    log(`  stem: ${q.questionText.substring(0, 80).replace(/\n/g, ' ')}...`);
    // Show just the INCORRECT OPTIONS block to see the bullets
    const m = q.rationale.match(/\*\*INCORRECT OPTIONS\*\*\n\n([\s\S]*?)\n\*\*CLOSEST DISTRACTOR\*\*/);
    if (m) {
      const preview = m[1].substring(0, 250).replace(/\n/g, ' | ');
      log(`  INCORRECT OPTIONS preview: ${preview}...`);
    }
  }

  // Also report total question count
  const pnTotal = await Question.countDocuments({ programType: 'NCLEX-PN' });
  const rnTotal = await Question.countDocuments({ programType: 'NCLEX-RN' });
  log(`\nDB totals: NCLEX-PN=${pnTotal}, NCLEX-RN=${rnTotal}, grand total=${pnTotal + rnTotal}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
