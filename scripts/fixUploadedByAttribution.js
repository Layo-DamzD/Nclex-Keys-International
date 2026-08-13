/**
 * fixUploadedByAttribution.js
 * ─────────────────────────────────────────
 * Fixes the uploadedBy attribution counter so it sums to 1259.
 *
 * User's required breakdown:
 *   - fayegbami  (layofayefara@gmail.com)         = 87   (keep)
 *   - sosanya    (sosanyajulianahfolake@gmail.com) = 516  (keep)
 *   - Layo       (oluwalayomi2011@gmail.com)       = 656  (target)
 *   Total = 87 + 516 + 656 = 1259
 *
 * Currently (per Task 28 verification):
 *   - Sosanya = 516 ✓
 *   - Faye    = 87  ✓
 *   - Layo    = 122 (needs +534)
 *   - NULL    = 534 (needs to be attributed to Layo)
 *
 * Strategy: For every Question where uploadedBy is NOT Faye's _id and NOT
 * Sosanya's _id, set uploadedBy = Layo's _id. This attributes ALL
 * non-Faye/non-Sosanya questions (including the existing 122 Layo questions
 * and all 534 NULL questions, plus any orphaned refs) to Layo.
 *
 * Idempotent: re-running won't change anything once everything is attributed.
 *
 * USAGE:
 *   node scripts/fixUploadedByAttribution.js              # dry-run
 *   node scripts/fixUploadedByAttribution.js --apply       # apply
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[fix-uploaded-by]`, ...args);

const LAYO_EMAIL = 'oluwalayomi2011@gmail.com';
const FAYE_EMAIL = 'layofayefara@gmail.com';
const SOSANYA_EMAIL = 'sosanyajulianahfolake@gmail.com';

async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update DB)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  // Look up the three users
  const layo = await User.findOne({ email: LAYO_EMAIL });
  const faye = await User.findOne({ email: FAYE_EMAIL });
  const sosanya = await User.findOne({ email: SOSANYA_EMAIL });

  if (!layo) { log(`ERROR: Layo not found for ${LAYO_EMAIL}`); process.exit(1); }
  if (!faye) { log(`ERROR: Faye not found for ${FAYE_EMAIL}`); process.exit(1); }
  if (!sosanya) { log(`ERROR: Sosanya not found for ${SOSANYA_EMAIL}`); process.exit(1); }

  log(`Layo    (_id: ${layo._id})`);
  log(`Faye    (_id: ${faye._id})`);
  log(`Sosanya (_id: ${sosanya._id})`);

  // ── Pre-flight: current attribution ────────────────────────────────
  const totalCount = await Question.countDocuments({ isDraft: { $ne: true } });
  const layoCount = await Question.countDocuments({ uploadedBy: layo._id, isDraft: { $ne: true } });
  const fayeCount = await Question.countDocuments({ uploadedBy: faye._id, isDraft: { $ne: true } });
  const sosanyaCount = await Question.countDocuments({ uploadedBy: sosanya._id, isDraft: { $ne: true } });
  const nullCount = await Question.countDocuments({ uploadedBy: null, isDraft: { $ne: true } });
  const otherCount = totalCount - layoCount - fayeCount - sosanyaCount - nullCount;

  log('\n─'.repeat(60));
  log('CURRENT ATTRIBUTION (non-draft questions):');
  log(`  Total questions:   ${totalCount}`);
  log(`  Layo:              ${layoCount}`);
  log(`  Faye:              ${fayeCount}`);
  log(`  Sosanya:           ${sosanyaCount}`);
  log(`  NULL:              ${nullCount}`);
  log(`  Other (orphans?):  ${otherCount}`);

  // ── Find questions to update ────────────────────────────────────────
  // Update all questions where uploadedBy is NOT Faye and NOT Sosanya.
  // This includes:
  //   - Questions with uploadedBy = Layo (no-op, already correct)
  //   - Questions with uploadedBy = null
  //   - Questions with uploadedBy pointing to some other user (orphaned)
  //   - Drafts are EXCLUDED (we only care about published questions)
  const toUpdateFilter = {
    isDraft: { $ne: true },
    uploadedBy: { $nin: [faye._id, sosanya._id] },
  };
  const toUpdateCount = await Question.countDocuments(toUpdateFilter);

  log('\n─'.repeat(60));
  log(`Questions to attribute to Layo: ${toUpdateCount}`);
  log(`  (Expected: 656 = 1259 - 87 - 516)`);

  if (toUpdateCount !== 656) {
    log(`\n  ⚠️  WARNING: Expected 656 but found ${toUpdateCount}.`);
    log(`  Proceeding anyway — will attribute all non-Faye/non-Sosanya questions to Layo.`);
  }

  // ── Apply ───────────────────────────────────────────────────────────
  if (APPLY) {
    const result = await Question.updateMany(
      toUpdateFilter,
      { $set: { uploadedBy: layo._id } }
    );
    log(`\nUpdated ${result.modifiedCount} questions (matched ${result.matchedCount}).`);
  } else {
    log('\n[DRY-RUN] No changes made. Run with --apply to update the DB.');
  }

  // ── Post-flight: verify final attribution ──────────────────────────
  const finalLayoCount = await Question.countDocuments({ uploadedBy: layo._id, isDraft: { $ne: true } });
  const finalFayeCount = await Question.countDocuments({ uploadedBy: faye._id, isDraft: { $ne: true } });
  const finalSosanyaCount = await Question.countDocuments({ uploadedBy: sosanya._id, isDraft: { $ne: true } });
  const finalNullCount = await Question.countDocuments({ uploadedBy: null, isDraft: { $ne: true } });
  const finalTotal = await Question.countDocuments({ isDraft: { $ne: true } });

  log('\n─'.repeat(60));
  log('FINAL ATTRIBUTION:');
  log(`  Total questions:   ${finalTotal}`);
  log(`  Layo:              ${finalLayoCount}  (target: 656)`);
  log(`  Faye:              ${finalFayeCount}  (target: 87)`);
  log(`  Sosanya:           ${finalSosanyaCount}  (target: 516)`);
  log(`  NULL:              ${finalNullCount}  (target: 0)`);
  log(`  Sum:               ${finalLayoCount + finalFayeCount + finalSosanyaCount}  (target: 1259)`);

  const sumCheck = finalLayoCount + finalFayeCount + finalSosanyaCount === 1259
    && finalFayeCount === 87
    && finalSosanyaCount === 516
    && finalLayoCount === 656;
  log(`\n  ${sumCheck ? '✅ ALL CHECKS PASSED' : '❌ CHECK FAILED — review numbers above'}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
