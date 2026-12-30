/**
 * TEMPLATE — insertNCLEX_PN_Batch.js
 * ────────────────────────────────────
 * Reusable template for inserting NCLEX-PN question batches.
 *
 * Copy this file → rename to insertNCLEX_PN_<Topic>_Batch<N>.js
 * Replace the `questions` array with the new batch's questions.
 * Each question follows the structured rationale format:
 *   MAJOR CONCEPT → CORRECT OPTION → INCORRECT OPTIONS → CLOSEST DISTRACTOR → NURSING EXAM KEYS REASONING
 *
 * All questions are auto-attributed to the super admin account
 * (oluwalayomi2011@gmail.com by default) so uploads count toward
 * the payment metric. Override via SUPERADMIN_EMAIL env var.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_<Topic>_Batch<N>.js              # dry-run
 *   node scripts/insertNCLEX_PN_<Topic>_Batch<N>.js --apply       # insert
 *
 * Idempotent: re-running skips duplicates (matched by questionText).
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

// Change this for each batch file (e.g. 'insert-pn-batch2', 'insert-pn-cardiac', etc.)
const SCRIPT_TAG = 'insert-pn-template';
const log = (...args) => console.log(`[${SCRIPT_TAG}]`, ...args);

// ── Super admin attribution ────────────────────────────────────────────
// Every inserted question is attributed to this super admin so uploads
// count toward their payment metric.
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2011@gmail.com';

// ── Rationale composer ─────────────────────────────────────────────────
// Composes the structured rationale as a single string.
function composeRationale({
  majorConcept,
  correctOption,       // single letter, e.g. 'd'
  correctExplanation,  // string — what the correct option is + why it's right
  incorrectOptions,    // array of { letter, text, explanation }
  closestDistractor,   // { letter, text, explanation }
  nclexKeysReasoning,  // array of strings (bullet points)
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push(majorConcept);
  lines.push('');
  lines.push(`**CORRECT OPTION: ${correctOption.toUpperCase()}**`);
  lines.push(correctExplanation);
  lines.push('');
  lines.push('**INCORRECT OPTIONS**');
  for (const opt of incorrectOptions) {
    lines.push(`${opt.letter.toUpperCase()}. ${opt.text}`);
    lines.push(opt.explanation);
    lines.push('');
  }
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push(`${closestDistractor.letter.toUpperCase()}. ${closestDistractor.text}`);
  lines.push(closestDistractor.explanation);
  lines.push('');
  lines.push('**NURSING EXAM KEYS REASONING**');
  for (const point of nclexKeysReasoning) {
    lines.push(`• ${point}`);
  }
  return lines.join('\n');
}

// ── The questions ──────────────────────────────────────────────────────
// Replace this array with the new batch's questions.
// Valid `category` values (13 NCLEX subject areas):
//   'Adult Health', 'Critical Care', 'Dosage Calculations', 'EKG/Cardiac Monitoring',
//   'Emergency Nursing', 'Fundamentals', 'Health Promotion & Maintenance',
//   'Lab Values & Diagnostics', 'Leadership & Management',
//   'Maternal & Newborn Health', 'Mental Health', 'Pediatrics', 'Pharmacology'
//
// Valid `clientNeed` values (15 NCLEX client needs):
//   'Management of Care', 'Safety and Infection Control',
//   'Health Promotion and Maintenance', 'Psychosocial Integrity',
//   'Basic Care and Comfort', 'Pharmacological and Parenteral Therapies',
//   'Reduction of Risk Potential', 'Physiological Adaptation',
//   'Clinical Judgment', 'Recognize Cues', 'Analyze Cues',
//   'Prioritize Hypotheses', 'Generate Solutions', 'Take Actions',
//   'Evaluate Outcomes'
//
// Valid `difficulty` values: 'easy', 'medium', 'hard'
const questions = [
  // ─── EXAMPLE TEMPLATE — copy & fill in ────────────────────────────
  /*
  {
    category: 'Adult Health',                          // required, from enum above
    clientNeed: 'Physiological Adaptation',             // required, from enum above
    difficulty: 'medium',                               // 'easy' | 'medium' | 'hard'
    questionText: 'The LPN/LVN is caring for four clients. Which client should be assessed first?',
    options: [
      'Option A text here.',
      'Option B text here.',
      'Option C text here.',
      'Option D text here.',
    ],
    correctAnswer: 'D',                                 // single letter for MC, array of letters for SATA
    rationale: composeRationale({
      majorConcept: 'The unifying clinical concept and why it matters for prioritization.',
      correctOption: 'd',
      correctExplanation: 'Restate the correct option and explain WHY it is the priority.',
      incorrectOptions: [
        { letter: 'a', text: 'Option A text here.', explanation: 'Why this is not the priority.' },
        { letter: 'b', text: 'Option B text here.', explanation: 'Why this is not the priority.' },
        { letter: 'c', text: 'Option C text here.', explanation: 'Why this is not the priority.' },
      ],
      closestDistractor: {
        letter: 'a',
        text: 'Option A text here.',
        explanation: 'Why this is the second-best answer but still not the priority.',
      },
      nclexKeysReasoning: [
        'Bullet point 1 — the key clinical pattern.',
        'Bullet point 2 — how to recognize it.',
        'Bullet point 3 — the priority principle.',
      ],
    }),
  },
  */
];

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);
  log(`Questions to insert: ${questions.length}`);

  if (questions.length === 0) {
    log('No questions defined. Edit this file and add questions to the `questions` array.');
    process.exit(0);
  }

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  log('Connected to MongoDB.');
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  // Look up the super admin user for attribution
  const superAdmin = await User.findOne({
    email: SUPERADMIN_EMAIL,
    role: 'superadmin',
  }).select('_id email').lean();
  if (!superAdmin) {
    log(`✖ No super admin found with email "${SUPERADMIN_EMAIL}". Aborting.`);
    log(`  Set SUPERADMIN_EMAIL env var to override, or check the user exists.`);
    await mongoose.disconnect();
    process.exit(1);
  }
  log(`Attributing uploads to: ${superAdmin.email} (${superAdmin._id})`);

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    // Idempotency check: skip if a question with the same text already exists
    const existing = await Question.findOne({ questionText: q.questionText });
    if (existing) {
      log(`  [${i + 1}/${questions.length}] SKIP (already exists): ${q.questionText.substring(0, 60)}...`);
      skipped++;
      continue;
    }

    if (APPLY) {
      const doc = await Question.create({
        type: 'multiple-choice',
        programType: 'NCLEX-PN',
        category: q.category,
        clientNeed: q.clientNeed,
        difficulty: q.difficulty,
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.correctAnswer,
        rationale: q.rationale,
        isDraft: false,
        reviewed: true,
        reviewedAt: new Date(),
        isNextGen: false,
        uploadedBy: superAdmin._id,  // ← attributes the upload for payment
      });
      log(`  [${i + 1}/${questions.length}] INSERTED (${doc._id}): ${q.questionText.substring(0, 60)}...`);
      inserted++;
    } else {
      log(`  [${i + 1}/${questions.length}] WOULD INSERT: ${q.questionText.substring(0, 60)}...`);
      inserted++;
    }
  }

  log('─'.repeat(60));
  log(`Done. ${APPLY ? 'Inserted' : 'Would insert'}: ${inserted}, skipped: ${skipped}`);

  // Show PN question count for verification
  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  // Show super admin's total upload count
  const adminCount = await Question.countDocuments({ uploadedBy: superAdmin._id });
  log(`Total questions attributed to ${superAdmin.email}: ${adminCount}`);

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(`[${SCRIPT_TAG}][ERROR]`, e);
  process.exit(1);
});
