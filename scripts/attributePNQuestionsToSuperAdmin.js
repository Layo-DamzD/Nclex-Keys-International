/**
 * attributePNQuestionsToSuperAdmin.js
 * ─────────────────────────────────────
 * Updates the 5 NCLEX-PN questions inserted by insertNCLEX_PN_Prioritization_Batch1.js
 * to set uploadedBy = <super admin user id>, so the upload counts toward the
 * super admin's payment metric.
 *
 * USAGE:
 *   node scripts/attributePNQuestionsToSuperAdmin.js              # dry-run
 *   node scripts/attributePNQuestionsToSuperAdmin.js --apply       # actually update
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[attribute-pn]`, ...args);

async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  log('Connected to MongoDB.');

  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  // 1. Find the super admin user(s)
  const superAdmins = await User.find({ role: 'superadmin' }).select('_id email firstName lastName role').lean();
  if (superAdmins.length === 0) {
    log('No super admin user found! Aborting.');
    await mongoose.disconnect();
    return;
  }
  log(`Found ${superAdmins.length} super admin(s):`);
  for (const sa of superAdmins) {
    log(`  - ${sa._id} | ${sa.email} | ${sa.firstName || ''} ${sa.lastName || ''}`.trim());
  }

  // If multiple, use the first one (or allow override via env SUPERADMIN_EMAIL)
  let superAdmin = superAdmins[0];
  if (process.env.SUPERADMIN_EMAIL) {
    const match = superAdmins.find((s) => s.email.toLowerCase() === process.env.SUPERADMIN_EMAIL.toLowerCase());
    if (match) superAdmin = match;
  }
  log(`Using super admin: ${superAdmin.email} (${superAdmin._id})`);

  // 2. Find the 5 questions inserted by the batch-1 script (no uploadedBy set)
  //    We identify them by the exact questionText strings.
  const questionTexts = [
    'The LPN/LVN is caring for four clients on a medical-surgical unit. Which client should the LPN/LVN assess first?',
    'The LPN/LVN receives reports about four clients after morning medications. Which client should the nurse assess first?',
    'The LPN/LVN is assisting with care of four postpartum clients. Which client should be assessed first?',
    'The LPN/LVN is caring for four pediatric clients. Which child should the nurse assess first?',
    'The LPN/LVN receives reports about four clients on an inpatient mental health unit. Which client should the nurse assess first?',
  ];

  const questions = await Question.find({
    questionText: { $in: questionTexts },
    programType: 'NCLEX-PN',
  }).select('_id questionText uploadedBy');

  log(`Found ${questions.length} matching question(s) out of ${questionTexts.length} expected.`);
  if (questions.length === 0) {
    log('Nothing to update. Exiting.');
    await mongoose.disconnect();
    return;
  }

  // 3. Show current state + what would change
  let toUpdate = 0;
  let alreadySet = 0;
  for (const q of questions) {
    const shortText = q.questionText.substring(0, 60) + '...';
    if (q.uploadedBy && q.uploadedBy.toString() === superAdmin._id.toString()) {
      log(`  ✓ already set to super admin: ${shortText}`);
      alreadySet++;
    } else if (q.uploadedBy) {
      log(`  ↻ re-attribute from ${q.uploadedBy} → super admin: ${shortText}`);
      toUpdate++;
    } else {
      log(`  + set uploadedBy (was null): ${shortText}`);
      toUpdate++;
    }
  }

  log('─'.repeat(60));
  log(`Summary: ${toUpdate} to update, ${alreadySet} already correct.`);

  // 4. Apply the update
  if (APPLY && toUpdate > 0) {
    const result = await Question.updateMany(
      { _id: { $in: questions.map((q) => q._id) } },
      { $set: { uploadedBy: superAdmin._id } }
    );
    log(`Updated ${result.modifiedCount} question(s). All now attributed to ${superAdmin.email}.`);
  } else if (APPLY && toUpdate === 0) {
    log('Nothing to update — all questions are already attributed correctly.');
  } else {
    log('Dry-run — no writes made. Re-run with --apply to update.');
  }

  await mongoose.disconnect();
  log('Done.');
}

main().catch((e) => {
  console.error('[attribute-pn][ERROR]', e);
  process.exit(1);
});
