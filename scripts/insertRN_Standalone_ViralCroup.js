/**
 * Insert RN Standalone Priority: Viral Croup — Impending Upper Airway Obstruction
 * 
 * Case Study 48 of 50 — Nursing Exam Keys platform
 * Standalone NGN multiple-choice question.
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ViralCroup.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ViralCroup.js --apply       # insert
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
    type: 'multiple-choice',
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

    questionText: `Viral Croup — Impending Upper Airway Obstruction

A 2-year-old child (12 kg) with no chronic illness and current immunizations presents with rhinorrhea and low-grade fever for 2 days. During the night, symptoms became much worse.

Nurses' Notes — 0215:
Barking cough. Hoarse voice. Inspiratory stridor. Child sitting upright on parent's lap. Becomes increasingly distressed when staff attempt examination. Parent reports symptoms became much worse during the night.

Vital Signs:
Temperature: 38.0°C (100.4°F) | HR: 148/min | RR: 38/min | SpO₂: 91% on room air

Respiratory Assessment:
Inspiratory stridor at rest. Moderate suprasternal and intercostal retractions. Nasal flaring. Barking cough. Decreased air movement. No drooling. No tripod positioning. Child is anxious but responsive.

Which action should the nurse take first?`,

    options: [
      'A. Use a tongue depressor to examine the posterior pharynx for swelling.',
      'B. Keep the child calm with the parent, provide prescribed oxygen as tolerated, and prepare to administer nebulized epinephrine.',
      'C. Encourage vigorous coughing and chest percussion to loosen airway secretions.',
      'D. Place the child supine and obtain a throat culture before initiating treatment.'
    ],

    correctAnswer: 'B',

    rationale: `MAJOR CONCEPT
This child has moderate-to-severe croup with significant upper-airway narrowing. Stridor at rest, retractions, decreased air movement, and hypoxemia indicate the subglottic airway is dangerously narrowed. The priority is keeping the child calm while treating the airway — agitation, crying, and struggling increase oxygen demand and worsen airflow through an already narrowed airway.

CORRECT OPTION
\u2022 B — Keep the child calm with the parent, provide prescribed oxygen, and prepare nebulized epinephrine. Addresses both the child's distress and the airway obstruction simultaneously.

INCORRECT OPTIONS
\u2022 A (Tongue depressor) — unnecessary and can provoke intense crying that worsens obstruction.
\u2022 C (Vigorous coughing/chest percussion) — does not relieve subglottic swelling; agitating the child worsens distress.
\u2022 D (Supine positioning + throat culture) — supine positioning compromises breathing in upper-airway obstruction; diagnostic testing must not delay stabilization.

CLOSEST DISTRACTOR
A — students may want to visualize the airway, but NCLEX asks whether that information is worth the physiologic cost in a child who already has significant obstruction. Do not provoke unnecessary distress when the clinical diagnosis is clear and the airway is at risk.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Croup causes subglottic mucosal edema that narrows the upper airway. Nebulized epinephrine reduces this edema and improves airflow. Keeping the child calm minimizes oxygen consumption and prevents further airway narrowing from agitation. TRAPS: If drooling, tripod positioning, and toxic appearance were present, think epiglottitis — but those findings are absent here. Supine positioning is never the answer for a child with upper-airway obstruction.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Options: ${questionData.options.length}`);
  console.log(`Correct: ${questionData.correctAnswer}`);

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
