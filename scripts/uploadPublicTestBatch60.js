/**
 * Upload Public Test Batch 1-3 (60 questions) into the Question bank,
 * attributed to the super admin account oluwalayomi2011@gmail.com
 * so the per-admin upload counter increases by 60.
 *
 * Source: scripts/public_test_batch_60.json (parsed from the content drop,
 * questions 1-60, house rationale structure).
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/uploadPublicTestBatch60.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/uploadPublicTestBatch60.js --apply    # insert
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');
const QUESTIONS = require('./public_test_batch_60.json');

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');
  console.log(`Loaded ${QUESTIONS.length} questions from public_test_batch_60.json`);

  const admin = await User.findOne({
    email: SUPERADMIN_EMAIL,
    role: { $in: ['admin', 'superadmin'] }
  });

  if (!admin) {
    console.error(`Admin not found: ${SUPERADMIN_EMAIL}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`Admin: ${admin.email} (${admin._id})`);

  // Before-count for this admin (same facets as the Admin Approval upload summary)
  const beforeTotal = await Question.countDocuments({ uploadedBy: admin._id, isDraft: { $ne: true } });
  console.log(`Current published questions for this admin: ${beforeTotal}`);

  // Duplicate check against the whole bank — a collision is the SAME stem
  // AND the same option set (generic stems like "Which client should the
  // nurse assess first?" repeat across the bank with different content).
  const existing = await Question.find({}).select('questionText options').lean();
  const keyOf = (q) =>
    String(q.questionText || '').trim().toLowerCase() +
    '||' +
    (Array.isArray(q.options) ? q.options.map((o) => String(o).trim().toLowerCase()).sort().join('~~') : '');
  const seen = new Set(existing.map(keyOf));
  console.log(`Bank size: ${existing.length} questions`);

  const duplicates = [];
  const docs = [];
  for (const q of QUESTIONS) {
    const key = String(q.questionText || '').trim().toLowerCase();
    if (seen.has(key)) {
      duplicates.push(q.number);
      continue;
    }
    seen.add(key);
    docs.push({
      type: q.type,
      programType: 'NCLEX-RN',
      category: q.category,
      clientNeed: q.clientNeed,
      difficulty: q.difficulty,
      isNextGen: false,
      isDraft: false,
      reviewed: true,
      reviewedAt: new Date(),
      reviewedBy: admin._id,
      uploadedBy: admin._id,
      questionText: q.questionText,
      options: q.options,
      // Schema pre-save hook converts full option text -> letters for MC/SATA
      correctAnswer: q.type === 'sata' ? q.correctAnswers : q.correctAnswers[0],
      rationale: q.rationale,
    });
  }

  if (duplicates.length > 0) {
    console.log(`Skipping ${duplicates.length} duplicate stem(s): questions ${duplicates.join(', ')}`);
  }
  console.log(`Questions to insert: ${docs.length}`);

  if (!APPLY) {
    console.log('\nDRY RUN — no changes written. Re-run with --apply to insert.');
    const sample = docs[0];
    console.log('\nSample doc (question', QUESTIONS.find((q) => !duplicates.includes(q.number)).number, '):');
    console.log(JSON.stringify({ ...sample, rationale: sample.rationale.slice(0, 300) + '…' }, null, 2));
    await mongoose.disconnect();
    return;
  }

  const insertedIds = [];
  let inserted = 0;
  for (const doc of docs) {
    try {
      const created = await Question.create(doc);
      insertedIds.push(String(created._id));
      inserted++;
    } catch (err) {
      console.error(`FAILED to insert (${doc.questionText.slice(0, 60)}…):`, err.message);
    }
  }

  const afterTotal = await Question.countDocuments({ uploadedBy: admin._id, isDraft: { $ne: true } });
  console.log(`\nInserted ${inserted}/${docs.length} questions.`);
  console.log(`Admin published counter: ${beforeTotal} -> ${afterTotal} (+${afterTotal - beforeTotal})`);

  // Persist inserted IDs for easy rollback
  const idFile = path.join(__dirname, 'public_test_batch_60_inserted_ids.json');
  fs.writeFileSync(idFile, JSON.stringify({ insertedAt: new Date().toISOString(), admin: SUPERADMIN_EMAIL, ids: insertedIds }, null, 2));
  console.log(`Inserted IDs saved to ${idFile}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
