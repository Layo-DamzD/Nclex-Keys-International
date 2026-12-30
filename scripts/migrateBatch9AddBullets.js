/**
 * migrateBatch9AddBullets.js
 * ─────────────────────────────────────────
 * Patches the 17 already-inserted Batch 9 NCLEX-PN prioritization questions
 * to add a "- " bullet prefix to each INCORRECT OPTION line in the rationale.
 *
 * Rules:
 *   - Lines under **CORRECT OPTION** heading → leave as-is (NO bullet).
 *   - Lines under **INCORRECT OPTIONS** heading that match `^[A-D]\. ` → prefix with "- ".
 *   - Explanation paragraphs following each incorrect option → leave as-is (NO bullet).
 *   - Everything else (MAJOR CONCEPT, CLOSEST DISTRACTOR, NURSING EXAM KEYS REASONING, etc.) → leave as-is.
 *
 * Idempotent: re-running on already-migrated rationales is safe because the
 * regex anchors on lines that start with `^[A-D]\. ` (no leading "- ").
 *
 * USAGE:
 *   node scripts/migrateBatch9AddBullets.js              # dry-run (no writes)
 *   node scripts/migrateBatch9AddBullets.js --apply       # patch DB
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[migrate-bullets]`, ...args);

// ── All 17 Batch 9 questionTexts that were inserted ──────────────────
const BATCH9_QUESTION_TEXTS = [
  'The LPN/LVN receives report on four clients with cardiovascular disorders. Which client should the nurse assess first?',
  'The LPN/LVN is caring for four children with respiratory disorders. Which child requires immediate intervention?',
  'The LPN/LVN reviews morning findings for four clients receiving cardiovascular medications. Which finding requires priority follow-up?',
  'The LPN/LVN is assisting with four clients in labor. Which finding requires immediate intervention?',
  'The LPN/LVN receives report on four clients undergoing substance withdrawal. Which client should be assessed first?',
  'The LPN/LVN is caring for four clients with urinary disorders. Which client should be assessed first?',
  'The LPN/LVN observes four clients using assistive devices. Which observation requires intervention?',
  'The LPN/LVN is caring for four children with neurological conditions. Which child should be assessed first?',
  'The LPN/LVN is reinforcing preventive health teaching with four clients. Which client statement requires priority follow-up?',
  'The LPN/LVN is monitoring four clients after neurological procedures. Which finding requires immediate action?',
  'The LPN/LVN is monitoring four clients receiving antibiotics. Which client requires immediate follow-up?',
  'The LPN/LVN observes four staff members caring for clients. Which action requires immediate correction?',
  // Q173 skipped (collision)
  'The LPN/LVN reviews laboratory findings for four clients. Which client requires immediate follow-up?',
  // Q175 skipped (collision)
  'The LPN/LVN receives report on four clients with endocrine disorders. Which client requires immediate assessment?',
  'A client whose spouse died unexpectedly says to the LPN/LVN, “I should have noticed something was wrong. Maybe my spouse would still be alive.” Which response by the nurse is most therapeutic?',
  'The LPN/LVN is monitoring four clients with chest tubes. Which finding requires immediate intervention?',
  'The LPN/LVN makes home visits to four older adults. Which situation requires priority intervention?',
  // Q180 skipped (collision)
];

// ── Patcher ───────────────────────────────────────────────────────────
function addBulletsToIncorrectOptions(rationale) {
  // Split into sections by **INCORRECT OPTIONS** and the next **...** heading.
  // The INCORRECT OPTIONS section runs from the **INCORRECT OPTIONS** line
  // up to (but not including) the next line that starts with ** (e.g. **CLOSEST DISTRACTOR**).
  const lines = rationale.split('\n');
  let inIncorrectSection = false;
  let patchedCount = 0;
  const out = [];
  for (const line of lines) {
    if (line.trim() === '**INCORRECT OPTIONS**') {
      inIncorrectSection = true;
      out.push(line);
      continue;
    }
    if (inIncorrectSection && /^\*\*[^*]+\*\*\s*$/.test(line.trim())) {
      // Hit the next bold-only heading (e.g. **CLOSEST DISTRACTOR**)
      inIncorrectSection = false;
      out.push(line);
      continue;
    }
    if (inIncorrectSection) {
      // Match a line that starts with letter + ". " (e.g. "A. Some option text")
      // AND does NOT already start with "- "
      const m = line.match(/^([A-D])\.\s+(.+)$/);
      if (m && !line.startsWith('- ')) {
        out.push(`- ${m[1]}. ${m[2]}`);
        patchedCount++;
        continue;
      }
    }
    out.push(line);
  }
  return { patched: patchedCount, rationale: out.join('\n') };
}

async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will patch)' : 'DRY-RUN (no writes)'}`);
  log(`Batch 9 question texts to process: ${BATCH9_QUESTION_TEXTS.length}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  let totalPatched = 0;
  let totalQuestionsPatched = 0;
  let totalSkipped = 0;

  for (let i = 0; i < BATCH9_QUESTION_TEXTS.length; i++) {
    const text = BATCH9_QUESTION_TEXTS[i];
    const q = await Question.findOne({ questionText: text, programType: 'NCLEX-PN' });
    if (!q) {
      log(`  [${i + 1}/${BATCH9_QUESTION_TEXTS.length}] NOT FOUND: ${text.substring(0, 60)}...`);
      totalSkipped++;
      continue;
    }
    const before = q.rationale;
    const { patched, rationale: after } = addBulletsToIncorrectOptions(before);
    if (patched === 0) {
      log(`  [${i + 1}/${BATCH9_QUESTION_TEXTS.length}] NO CHANGE (already migrated?): ${text.substring(0, 60)}...`);
      totalSkipped++;
      continue;
    }
    if (APPLY) {
      q.rationale = after;
      await q.save();
      log(`  [${i + 1}/${BATCH9_QUESTION_TEXTS.length}] PATCHED ${patched} incorrect-option lines: ${text.substring(0, 60)}...`);
    } else {
      log(`  [${i + 1}/${BATCH9_QUESTION_TEXTS.length}] WOULD PATCH ${patched} incorrect-option lines: ${text.substring(0, 60)}...`);
    }
    totalPatched += patched;
    totalQuestionsPatched++;
  }

  log('─'.repeat(60));
  log(`Done. ${APPLY ? 'Patched' : 'Would patch'} ${totalPatched} incorrect-option lines across ${totalQuestionsPatched} questions. Skipped: ${totalSkipped}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
