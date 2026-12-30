/**
 * verifyValuesLabInserts.js
 * ─────────────────────────────
 * Spot-checks inserted Values & Lab questions for format compliance.
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[verify-values-lab]`, ...args);

// Sample question IDs from the apply run
const SAMPLE_IDS = [
  '6a81cd748d7f591cb490fc71', // Q8 - Hemoglobin priority
  '6a81cd7a8d7f591cb490fc8c', // Q17 - ANC + fever
  '6a81cd7c8d7f591cb490fc95', // Q20 - Digoxin toxicity
  '6a81cd838d7f591cb490fcb3', // Q30 - Addisonian crisis
  '6a81cd868d7f591cb490fcbf', // Q34 - Metabolic acidosis ABG
  '6a81cd8a8d7f591cb490fcd1', // Q40 - Lithium toxicity
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  let allOk = true;

  for (const id of SAMPLE_IDS) {
    const q = await Question.findById(id);
    if (!q) {
      log(`✗ Question ${id} NOT FOUND`);
      allOk = false;
      continue;
    }

    log('═'.repeat(70));
    log(`ID: ${q._id}`);
    log(`Category: ${q.category} | ClientNeed: ${q.clientNeed} | Diff: ${q.difficulty} | Correct: ${q.correctAnswer}`);
    log(`Q: ${q.questionText.substring(0, 100).replace(/\n/g, ' ')}...`);

    const r = q.rationale || '';

    // 1. Check 5 bold headings
    const headings = ['**MAJOR CONCEPT**', '**CORRECT OPTION**', '**INCORRECT OPTIONS**', '**CLOSEST DISTRACTOR**', '**NURSING EXAM KEYS REASONING**'];
    const missing = headings.filter((h) => !r.includes(h));
    if (missing.length) {
      log(`  ✗ MISSING headings: ${missing.join(', ')}`);
      allOk = false;
    } else {
      log(`  ✓ All 5 bold headings present`);
    }

    // 2. Split sections
    const correctSection = r.split('**CORRECT OPTION**')[1]?.split('**INCORRECT OPTIONS**')[0] || '';
    const incorrectSection = r.split('**INCORRECT OPTIONS**')[1]?.split('**CLOSEST DISTRACTOR**')[0] || '';
    const closestSection = r.split('**CLOSEST DISTRACTOR**')[1]?.split('**NURSING EXAM KEYS REASONING**')[0] || '';

    // 3. Check CORRECT OPTION line (should be plain "C. text", no bullet)
    const correctLines = correctSection.split('\n').filter((l) => l.trim());
    const correctOptLine = correctLines.find((l) => /^[A-D]\.\s/.test(l.trim()));
    const correctBulleted = correctLines.find((l) => /^\s*[-*•]\s+[A-D]\./.test(l.trim()));
    if (correctOptLine && !correctBulleted) {
      log(`  ✓ CORRECT OPTION is plain (no bullet): "${correctOptLine.substring(0, 70)}..."`);
    } else if (correctBulleted) {
      log(`  ✗ CORRECT OPTION is bulleted (should be plain): "${correctBulleted.substring(0, 70)}..."`);
      allOk = false;
    } else {
      log(`  ? Could not locate CORRECT OPTION line`);
    }

    // 4. Check INCORRECT OPTION lines (should be "- A. text", WITH bullet)
    const incorrectLines = incorrectSection.split('\n').filter((l) => l.trim());
    const bulletedIncorrect = incorrectLines.filter((l) => /^\s*-\s+[A-D]\./.test(l.trim()));
    const plainIncorrect = incorrectLines.filter((l) => /^[A-D]\.\s/.test(l.trim()));
    if (bulletedIncorrect.length >= 3 && plainIncorrect.length === 0) {
      log(`  ✓ INCORRECT OPTIONS all have bullets (${bulletedIncorrect.length} found, 0 plain)`);
      bulletedIncorrect.forEach((l) => log(`      ${l.trim().substring(0, 80)}`));
    } else {
      log(`  ✗ INCORRECT OPTIONS format issue: ${bulletedIncorrect.length} bulleted, ${plainIncorrect.length} plain`);
      plainIncorrect.forEach((l) => log(`      PLAIN: ${l.trim().substring(0, 80)}`));
      allOk = false;
    }

    // 5. Check CLOSEST DISTRACTOR (should be prose, no bullet, no letter prefix)
    const closestLines = closestSection.split('\n').filter((l) => l.trim());
    const closestBulleted = closestLines.find((l) => /^\s*[-*•]\s/.test(l.trim()));
    if (!closestBulleted) {
      log(`  ✓ CLOSEST DISTRACTOR is prose (no bullets)`);
    } else {
      log(`  ✗ CLOSEST DISTRACTOR has bullet: "${closestBulleted.substring(0, 80)}..."`);
      allOk = false;
    }
  }

  log('═'.repeat(70));
  log(allOk ? '✓ ALL SPOT-CHECKS PASSED' : '✗ SOME SPOT-CHECKS FAILED — review above');

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
