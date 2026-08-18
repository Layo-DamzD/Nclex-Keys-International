/**
 * migrateRemoveAllBullets.js
 * ───────────────────────────────
 * Removes the "- " bullet prefix from option lines in ALL question rationales.
 *
 * Per user instruction (2026-08-18): "you are still bulleting correct answer
 * text — edit it for all the questions pls". User wants ALL option lines to be
 * plain "A. text" / "B. text" / "C. text" / "D. text" — NO "- " bullet prefix
 * anywhere, in either the CORRECT OPTION or the INCORRECT OPTIONS sections.
 *
 * Scope: NCLEX-PN (120 questions have bulleted incorrect options, 360 bulleted
 * lines total). NCLEX-RN already has 0 bullets — untouched.
 *
 * Idempotent: re-running on already-clean rationales is a no-op because the
 * regex only matches lines starting with "- " followed by an option letter.
 *
 * USAGE:
 *   node scripts/migrateRemoveAllBullets.js              # dry-run
 *   node scripts/migrateRemoveAllBullets.js --apply       # apply
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[migrate-rm-bullets]`, ...args);

// Matches lines like "- A. " or "  - B. " anywhere — captures the leading
// whitespace, the bullet "- ", the option letter, and the dot.
// We rewrite to "  A. " (preserve leading whitespace, drop the "- ").
const BULLET_LINE = /^(\s*)-\s+([A-D])\.\s/gm;

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  log('═'.repeat(70));
  log('Migration: remove "- " bullet prefix from ALL option lines in rationales');
  log(`Mode: ${APPLY ? 'APPLY (will write)' : 'DRY-RUN (no writes)'}`);

  // Find every question whose rationale contains at least one bulleted option line
  const candidates = await Question.find({
    rationale: { $regex: /^\s*-\s+[A-D]\.\s/m },
  }, { programType: 1, rationale: 1 }).lean();

  log(`Found ${candidates.length} questions with bulleted option lines`);

  let totalLinesPatched = 0;
  let questionsPatched = 0;
  const perProgram = {};

  for (const q of candidates) {
    const before = q.rationale || '';
    const matches = before.match(BULLET_LINE) || [];
    if (matches.length === 0) continue;

    const after = before.replace(BULLET_LINE, (_m, ws, letter) => `${ws}${letter}. `);

    // Sanity: after should be shorter than before
    if (after.length >= before.length) {
      log(`  ⚠️ ${q._id} — after >= before, skipping (unexpected)`);
      continue;
    }

    if (APPLY) {
      await Question.updateOne(
        { _id: q._id },
        { $set: { rationale: after } }
      );
    }

    totalLinesPatched += matches.length;
    questionsPatched++;
    const k = q.programType || '(unknown)';
    perProgram[k] = (perProgram[k] || 0) + 1;
  }

  log('─'.repeat(60));
  log(`Questions ${APPLY ? 'patched' : 'would patch'}: ${questionsPatched}`);
  log(`Bulleted lines removed: ${totalLinesPatched}`);
  log('By programType:');
  for (const [k, v] of Object.entries(perProgram)) {
    log(`  ${k}: ${v}`);
  }

  // Verify: query DB again to confirm 0 remaining bullets
  const remaining = await Question.countDocuments({
    rationale: { $regex: /^\s*-\s+[A-D]\.\s/m },
  });
  log(`\nRemaining questions with bullets after migration: ${remaining}`);
  if (remaining === 0) {
    log('✅ ALL bullets removed from ALL question rationales.');
  } else {
    log('⚠️ Some questions still have bullets — investigate!');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
