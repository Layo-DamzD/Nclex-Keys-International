/**
 * Remove the 60 public-test questions from the NORMAL Question bank.
 *
 * The public-test batch (questions 1-60 of the content drop) was inserted
 * into the Question collection to bump the per-admin upload counter. That
 * made them visible to students inside the normal bank — wrong. They now
 * live ONLY in the dedicated PublicTestQuestion collection (public test
 * is served client-side), so this script removes the bank copies.
 *
 * Safety: every saved _id is verified against the parsed source stem
 * before deletion. Rollback would require re-running the original
 * uploadPublicTestBatch60.js script.
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/removePublicTestBatchFromBank.js            # verify only
 *   cd server && NODE_PATH=./node_modules node ../scripts/removePublicTestBatchFromBank.js --apply    # delete
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');
const IDS_PATH = path.join(__dirname, 'public_test_batch_60_inserted_ids.json');
const SOURCE_PATH = path.join(__dirname, 'public_test_batch_60.json');

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');

  const { ids, admin } = JSON.parse(fs.readFileSync(IDS_PATH, 'utf-8'));
  const source = JSON.parse(fs.readFileSync(SOURCE_PATH, 'utf-8'));
  console.log(`Saved inserted ids: ${ids.length} (admin ${admin})`);
  console.log(`Source questions: ${source.length}`);
  if (ids.length !== source.length) {
    console.error('ID count != source count — aborting.');
    await mongoose.disconnect();
    process.exit(1);
  }

  const adminUser = await User.findOne({ email: SUPERADMIN_EMAIL });
  const before = await Question.countDocuments({
    uploadedBy: adminUser._id,
    isDraft: { $ne: true },
  });
  console.log(`Bank questions for ${SUPERADMIN_EMAIL} before: ${before}`);

  // Verify each doc matches the source stem
  let matched = 0;
  const verifiedIds = [];
  for (let i = 0; i < ids.length; i += 1) {
    const doc = await Question.findById(ids[i]).select('questionText uploadedBy').lean();
    if (!doc) {
      console.warn(`  [${i + 1}] id ${ids[i]} NOT FOUND (already removed?)`);
      continue;
    }
    const expected = String(source[i].questionText || '').trim().toLowerCase();
    const actual = String(doc.questionText || '').trim().toLowerCase();
    const sameStem = expected.slice(0, 60) === actual.slice(0, 60);
    const sameOwner = String(doc.uploadedBy || '') === String(adminUser._id);
    if (!sameStem || !sameOwner) {
      console.error(`  [${i + 1}] id ${ids[i]} MISMATCH (stem=${sameStem} owner=${sameOwner}) — NOT deleting this one.`);
      console.error(`      expected: ${expected.slice(0, 60)}`);
      console.error(`      actual  : ${actual.slice(0, 60)}`);
      continue;
    }
    matched += 1;
    verifiedIds.push(ids[i]);
  }
  console.log(`Verified ${matched}/${ids.length} docs against source stems.`);

  if (!APPLY) {
    console.log('Dry-run only. Re-run with --apply to delete the verified docs.');
    await mongoose.disconnect();
    return;
  }

  const res = await Question.deleteMany({ _id: { $in: verifiedIds } });
  console.log(`Deleted ${res.deletedCount} doc(s) from the normal Question bank.`);

  const after = await Question.countDocuments({
    uploadedBy: adminUser._id,
    isDraft: { $ne: true },
  });
  console.log(`Bank questions for ${SUPERADMIN_EMAIL} after: ${after}`);

  const leaked = await Question.countDocuments({
    $or: verifiedIds.map((id) => ({ _id: id })),
  });
  console.log(`Remaining public-test ids still in bank: ${leaked}`);

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
