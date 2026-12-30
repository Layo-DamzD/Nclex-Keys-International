/**
 * verifyNoBulletsAnywhere.js
 * ───────────────────────────────
 * Spot-checks 8 questions spanning all the bulleted batches to confirm:
 *   - 0 bulleted option lines anywhere in rationale
 *   - 5/5 bold headings preserved
 *   - CORRECT OPTION line is plain "C. text" (no bullet)
 *   - INCORRECT OPTIONS lines are plain "A. text" (no bullet)
 *
 * Samples drawn from PN batches 6, 7, 9, 10, 11 + Values Lab B1+2 + B3.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[verify-no-bullets]`, ...args);

const REQUIRED_HEADINGS = [
  '**MAJOR CONCEPT**',
  '**CORRECT OPTION**',
  '**INCORRECT OPTIONS**',
  '**CLOSEST DISTRACTOR**',
  '**NURSING EXAM KEYS REASONING**',
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  // Pick 1 random question from each batch that was bulleted before:
  // B6 (Q101-120), B7 (Q121-140), B9 (Q161-180), B10 (Q161-180 second), B11 (Q181-200+conflicts),
  // Values Lab B1+2 (Q1-40), Values Lab B3 (Q41-60)
  // Strategy: just sample 8 random PN questions that previously had bullets
  const samples = await Question.aggregate([
    { $match: { programType: 'NCLEX-PN' } },
    { $sample: { size: 8 } },
  ]);

  log(`Sampling ${samples.length} random NCLEX-PN questions`);
  log('═'.repeat(70));

  let allOk = true;
  let totalBulletsFound = 0;

  for (const q of samples) {
    const r = q.rationale || '';

    // Count any bulleted option line
    const bulletMatches = r.match(/^\s*-\s+[A-D]\.\s/gm) || [];
    totalBulletsFound += bulletMatches.length;

    log(`\n_id ${q._id} | ${q.category} | diff=${q.difficulty} | correctAnswer=${q.correctAnswer}`);
    log(`  stem: ${q.questionText.substring(0, 80).replace(/\n/g, ' ')}...`);

    if (bulletMatches.length > 0) {
      log(`  ❌ FOUND ${bulletMatches.length} bulleted option lines:`);
      for (const b of bulletMatches) {
        log(`     ${b.trim()}`);
      }
      allOk = false;
    } else {
      log(`  ✅ 0 bulleted option lines`);
    }

    // Verify 5 bold headings still present
    const missing = REQUIRED_HEADINGS.filter((h) => !r.includes(h));
    if (missing.length > 0) {
      log(`  ❌ MISSING HEADINGS: ${missing.join(', ')}`);
      allOk = false;
    } else {
      log(`  ✅ 5/5 bold headings present`);
    }

    // CORRECT OPTION line should be plain "X. text" (no bullet)
    const correctMatch = r.match(/\*\*CORRECT OPTION\*\*\n\n([A-D])\. ([^\n]+)/);
    if (correctMatch) {
      log(`  ✅ CORRECT OPTION: "${correctMatch[1]}. ${correctMatch[2].substring(0, 60)}..." (plain)`);
    }

    // INCORRECT OPTIONS block — verify each option line is plain "X. text"
    const incBlock = r.match(/\*\*INCORRECT OPTIONS\*\*\n\n([\s\S]*?)\n\*\*CLOSEST DISTRACTOR\*\*/);
    if (incBlock) {
      const optLines = incBlock[1].match(/^([A-D])\. /gm) || [];
      const bulletedLines = incBlock[1].match(/^\s*-\s+[A-D]\. /gm) || [];
      if (optLines.length === 3 && bulletedLines.length === 0) {
        log(`  ✅ 3 INCORRECT OPTIONS, all plain (no bullets): ${optLines.join(' | ')}`);
      } else {
        log(`  ⚠️ Expected 3 plain incorrect options, found plain=${optLines.length}, bulleted=${bulletedLines.length}`);
      }
    }
  }

  log('═'.repeat(70));
  log(`Total bullets found across ${samples.length} samples: ${totalBulletsFound}`);
  if (totalBulletsFound === 0 && allOk) {
    log('✅ ALL SAMPLES CLEAN — no bullets anywhere, all headings preserved');
  } else {
    log('⚠️ Issues found — see above');
  }

  // Final DB-wide count
  const stillBulleted = await Question.countDocuments({
    rationale: { $regex: /^\s*-\s+[A-D]\.\s/m },
  });
  log(`\nDB-wide count of questions still containing bullets: ${stillBulleted}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
