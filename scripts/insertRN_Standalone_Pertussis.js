/**
 * Insert RN Standalone Matrix: Pertussis in a Young Infant — Apnea and Transmission Precautions
 * 
 * Case Study 49 of 50 — Nursing Exam Keys platform
 * Standalone NGN matrix question.
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Pertussis.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Pertussis.js --apply       # insert
 */

const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');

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

  const questionData = {
    type: 'matrix',
    programType: 'NCLEX-RN',
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,
    reviewedAt: new Date(),
    reviewedBy: admin._id,
    uploadedBy: admin._id,

    questionText: `Pertussis in a Young Infant — Apnea and Transmission Precautions

A 7-week-old infant (full term, has not yet received first DTaP dose) is evaluated. Older sibling has had persistent cough for 2 weeks.

Parent reports: Nasal congestion began 8 days ago. Cough has become more frequent. Infant occasionally turns red during coughing. Feeding has decreased. Today the infant had a period during which "the baby stopped breathing for a few seconds."

Vital Signs:
Temperature: 37.4°C (99.3°F) | HR: 164/min | RR: 48/min | SpO₂: 93% on room air

Respiratory Assessment:
Recurrent coughing episodes. Intermittent cyanosis around lips during prolonged coughing. One witnessed apnea episode lasting 12 seconds. Mild intercostal retractions after coughing. Breath sounds otherwise clear between episodes.

Diagnostic Results:
Nasopharyngeal PCR positive for Bordetella pertussis.

For each nursing action, indicate whether it is Appropriate or Not Appropriate for this infant.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Appropriate',
      'Not Appropriate'
    ],

    matrixRows: [
      { rowText: 'Initiate droplet precautions', correctColumns: [0] },
      { rowText: 'Closely monitor for apnea and oxygen desaturation', correctColumns: [0] },
      { rowText: 'Suction secretions gently when needed', correctColumns: [0] },
      { rowText: 'Encourage the infant to complete large-volume feedings rapidly', correctColumns: [1] },
      { rowText: 'Administer prescribed macrolide antibiotic therapy', correctColumns: [0] },
      { rowText: 'Assume the absence of high fever means the infection is mild', correctColumns: [1] }
    ],

    rationale: `MAJOR CONCEPT
Pertussis is especially dangerous in young infants because the classic "whoop" may be absent. The dominant manifestation can be apnea, cyanosis, and respiratory compromise. This infant's witnessed 12-second apnea episode is the most important danger signal and the primary reason for hospitalization and close monitoring.

CORRECT OPTIONS
\u2022 Initiate droplet precautions — pertussis is highly transmissible through respiratory droplets.
\u2022 Closely monitor for apnea and oxygen desaturation — young infants can develop apnea even without dramatic coughing.
\u2022 Suction secretions gently when needed — maintains airway patency when secretions contribute to difficulty.
\u2022 Administer prescribed macrolide antibiotic therapy — treats the infection and reduces transmission.

INCORRECT OPTIONS
\u2022 Encourage the infant to complete large-volume feedings rapidly — increases fatigue, provokes coughing, and creates aspiration risk in an infant with intermittent respiratory compromise. Smaller, carefully monitored feedings are better tolerated.
\u2022 Assume the absence of high fever means the infection is mild — pertussis does not require high fever to be life-threatening. In a young infant, apnea is the red flag, not temperature.

CLOSEST DISTRACTOR
Assuming no fever means mild infection — students may find the normal temperature reassuring, but a 7-week-old with confirmed pertussis and witnessed apnea is not "mild" by any clinical standard.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Bordetella pertussis produces toxins that paralyze cilia and cause airway inflammation. In young infants, this manifests as apnea rather than the classic whoop. The infant's immature respiratory control center makes apnea the primary threat. TRAPS: Priority is determined by threat to airway and breathing, not by which vital sign looks most abnormal.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Matrix Columns: ${questionData.matrixColumns.length}`);
  console.log(`Matrix Rows: ${questionData.matrixRows.length}`);
  questionData.matrixRows.forEach((r, i) => {
    console.log(`  Row ${i + 1}: ${r.rowText} → col [${r.correctColumns}]`);
  });

  // Check duplicate
  const existing = await Question.findOne({
    questionText: questionData.questionText,
    type: questionData.type
  });
  if (existing) {
    console.log('');
    console.log(`ALREADY EXISTS: ${existing._id}`);
    await mongoose.disconnect();
    return;
  }

  if (!APPLY) {
    console.log('');
    console.log('Dry-run complete. Use --apply to insert.');
    await mongoose.disconnect();
    return;
  }

  // Insert
  const saved = await Question.create(questionData);
  console.log('');
  console.log(`INSERTED! Question ID: ${saved._id}`);

  await User.updateOne(
    { _id: admin._id },
    { $inc: { questionsUploaded: 1 } }
  );
  console.log('Admin question count incremented by 1.');

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(err => {
  console.error('FATAL:', err);
  mongoose.disconnect();
  process.exit(1);
});
