/**
 * Load the full 85-question public test bank into the dedicated
 * PublicTestQuestion collection (NOT the normal Question bank),
 * attributed to oluwalayomi2011@gmail.com so the admin upload
 * counter reflects the public-test uploads.
 *
 * Source: client/src/data/publicTestQuestions.js (85 entries incl.
 * 5 layered NGN case studies, bow-tie Q84, cloze Q85).
 *
 * Idempotent: clears the collection before inserting (re-runnable).
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/loadPublicTestQuestions85.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/loadPublicTestQuestions85.js --apply    # write
 */

const mongoose = require('mongoose');
const PublicTestQuestion = require('../server/models/PublicTestQuestion');
const User = require('../server/models/user');

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// Raw content-drop category -> 13-enum (same mapping as the bank parser)
const CATEGORY_MAP = {
  'Adult Health': 'Adult Health',
  Cardiovascular: 'Adult Health',
  'Emergency and Critical Care': 'Critical Care',
  Endocrine: 'Adult Health',
  Fundamentals: 'Fundamentals',
  Gastrointestinal: 'Adult Health',
  Hematology: 'Adult Health',
  Integumentary: 'Adult Health',
  'Leadership and Management': 'Leadership & Management',
  Maternity: 'Maternal & Newborn Health',
  'Mental Health': 'Mental Health',
  Neurological: 'Adult Health',
  Oncology: 'Adult Health',
  Pediatrics: 'Pediatrics',
  Pharmacology: 'Pharmacology',
  Renal: 'Adult Health',
  Respiratory: 'Adult Health',
  'Management of Care': 'Leadership & Management',
};

const { PUBLIC_TEST_QUESTIONS } = require('../client/src/data/publicTestQuestions.js');

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');

  const admin = await User.findOne({
    email: SUPERADMIN_EMAIL,
    role: { $in: ['admin', 'superadmin'] },
  });
  if (!admin) {
    console.error(`Admin not found: ${SUPERADMIN_EMAIL}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`Admin: ${admin.email} (${admin._id})`);

  console.log(`Loaded ${PUBLIC_TEST_QUESTIONS.length} public test questions from client data module.`);

  const existing = await PublicTestQuestion.countDocuments({});
  console.log(`PublicTestQuestion collection currently holds: ${existing} doc(s)`);

  const counts = {};
  PUBLIC_TEST_QUESTIONS.forEach((q) => {
    counts[q.type] = (counts[q.type] || 0) + 1;
  });
  console.log('Type breakdown:', counts);
  const caseItems = PUBLIC_TEST_QUESTIONS.filter((q) => q.caseStudy).length;
  console.log(`Case-study items: ${caseItems}`);

  if (!APPLY) {
    console.log('Dry-run only. Re-run with --apply to replace the collection contents.');
    await mongoose.disconnect();
    return;
  }

  const del = await PublicTestQuestion.deleteMany({});
  console.log(`Removed ${del.deletedCount} existing doc(s) from PublicTestQuestion.`);

  const docs = PUBLIC_TEST_QUESTIONS.map((q, idx) => ({
    number: idx + 1,
    type: q.type || 'multiple-choice',
    programType: 'NCLEX-RN',
    category: CATEGORY_MAP[q.category] || '',
    categoryRaw: q.category || '',
    subcategory: q.subcategory || '',
    clientNeed: q.clientNeed || '',
    difficulty: q.difficulty || '',
    questionText: q.questionText,
    newInformation: q.newInformation || '',
    options: Array.isArray(q.options) ? q.options : [],
    bowtieGroups: Array.isArray(q.bowtieGroups) ? q.bowtieGroups : [],
    clozeInstruction: q.clozeInstruction || '',
    clozeTemplate: q.clozeTemplate || '',
    clozeBlanks: Array.isArray(q.clozeBlanks) ? q.clozeBlanks : [],
    correctAnswer: q.correctAnswer,
    rationale: q.rationale || '',
    caseStudy: q.caseStudy || null,
    uploadedBy: admin._id,
  }));

  const inserted = await PublicTestQuestion.insertMany(docs);
  console.log(`Inserted ${inserted.length} public test questions attributed to ${admin.email}.`);

  const perAdmin = await PublicTestQuestion.aggregate([
    { $group: { _id: '$uploadedBy', count: { $sum: 1 } } },
  ]);
  console.log('Per-admin public-test counts:', JSON.stringify(perAdmin));

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
