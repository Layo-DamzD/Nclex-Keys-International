/**
 * Insert RN Standalone Bow-Tie: High-Altitude Pulmonary Edema (HAPE)
 * 
 * Case Study 50 of 50 — Nursing Exam Keys platform
 * Standalone NGN bow-tie question.
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_HAPE.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_HAPE.js --apply       # insert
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
    type: 'case-study',
    caseStudyType: 'bowtie',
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

    scenario: `High-Altitude Pulmonary Edema — Life-Threatening Noncardiogenic Pulmonary Edema

A 31-year-old client with no known cardiac or pulmonary disease rapidly ascended from near sea level to approximately 3,600 meters within 24 hours and is now at a mountain lodge. Increasing shortness of breath began overnight. The client can no longer walk across the room without stopping. Reports chest tightness and extreme weakness. Cough was initially dry and is now productive of pink-tinged frothy sputum.

Vital Signs:
Temperature: 37.1°C (98.8°F) | HR: 126/min | RR: 34/min | BP: 132/78 mm Hg | SpO₂: 74% on room air

Respiratory Assessment:
Severe dyspnea at rest. Diffuse crackles. Cyanosis of lips. Marked activity intolerance. No jugular venous distention. No peripheral edema.`,

    questionText: 'High-Altitude Pulmonary Edema — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 priority actions, 2 parameters to monitor for improvement',

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'High-Altitude Pulmonary Edema — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 priority actions the nurse should take, 2 parameters to monitor for improvement',

        bowtieCondition: [
          'Acute cardiogenic pulmonary edema',
          'High-altitude pulmonary edema',
          'Acute bacterial bronchitis',
          'Spontaneous hyperventilation syndrome'
        ],

        bowtieActions: [
          'Begin immediate descent to a lower altitude.',
          'Administer supplemental oxygen.',
          'Encourage strenuous walking to accelerate acclimatization.',
          'Keep the client at the current altitude until symptoms resolve spontaneously.',
          'Restrict oxygen because hypoxic drive is required at high altitude.'
        ],

        bowtieParameters: [
          'Increasing oxygen saturation',
          'Decreasing respiratory distress',
          'Development of orange urine',
          'Increasing abdominal girth',
          'Increasing serum glucose'
        ],

        correctAnswer: {
          condition: 1,
          actions: [0, 1],
          parameters: [0, 1]
        },

        options: [],
        difficulty: 'hard',
        clientNeed: 'Physiological Adaptation',
        category: 'Adult Health',

        rationale: `MAJOR CONCEPT
Rapid ascent to 3,600 m + severe hypoxemia (SpO\u2082 74%) + dyspnea at rest + diffuse crackles + cyanosis + pink frothy sputum + no cardiac history + no JVD/edema = HAPE, a life-threatening noncardiogenic pulmonary edema caused by hypoxic pulmonary vasoconstriction and capillary leakage.

CORRECT OPTIONS
\u2022 Condition: High-altitude pulmonary edema (index 1)
\u2022 Actions: Begin immediate descent (index 0) — increases ambient oxygen pressure, removes the physiologic trigger.
\u2022 Actions: Administer supplemental oxygen (index 1) — improves arterial oxygenation and reduces hypoxic pulmonary vasoconstriction.
\u2022 Parameters: Increasing oxygen saturation (index 0) — directly assesses whether intervention is working.
\u2022 Parameters: Decreasing respiratory distress (index 1) — directly assesses clinical improvement.

INCORRECT OPTIONS
\u2022 Actions: Encourage strenuous walking to accelerate acclimatization — increases oxygen demand in a client already profoundly hypoxemic.
\u2022 Actions: Keep the client at the current altitude until symptoms resolve spontaneously — allows the process to continue worsening.
\u2022 Actions: Restrict oxygen because hypoxic drive is required at high altitude — dangerous in a client with SpO\u2082 74%; inappropriate application of the hypoxic drive concept.
\u2022 Parameters: Development of orange urine — does not assess the acute pulmonary emergency.
\u2022 Parameters: Increasing abdominal girth — does not assess the acute pulmonary emergency.
\u2022 Parameters: Increasing serum glucose — does not assess the acute pulmonary emergency.

CLOSEST DISTRACTOR
Acute cardiogenic pulmonary edema — both produce crackles, hypoxemia, and frothy sputum. However, no cardiac disease, no JVD, no edema, and deterioration directly after rapid ascent to altitude point to HAPE. The environmental clue is diagnostic, not decorative.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Hypobaric hypoxia at altitude causes pulmonary vasoconstriction, which increases capillary hydrostatic pressure and forces fluid into the alveoli. The result is noncardiogenic pulmonary edema — the heart is normal, but the lungs fill with fluid from pressure generated in the pulmonary vasculature. TRAPS: The hypoxic drive concept applies to COPD patients at baseline, NOT to an acutely hypoxemic client at altitude with SpO\u2082 74%. Restricting oxygen here would be fatal.`
      }
    ],

    rationale: `MAJOR CONCEPT
Rapid ascent to 3,600 m + severe hypoxemia (SpO\u2082 74%) + dyspnea at rest + diffuse crackles + cyanosis + pink frothy sputum + no cardiac history + no JVD/edema = HAPE, a life-threatening noncardiogenic pulmonary edema caused by hypoxic pulmonary vasoconstriction and capillary leakage.

CORRECT OPTIONS
\u2022 Condition: High-altitude pulmonary edema (index 1)
\u2022 Actions: Begin immediate descent (index 0) — increases ambient oxygen pressure, removes the physiologic trigger.
\u2022 Actions: Administer supplemental oxygen (index 1) — improves arterial oxygenation and reduces hypoxic pulmonary vasoconstriction.
\u2022 Parameters: Increasing oxygen saturation (index 0) — directly assesses whether intervention is working.
\u2022 Parameters: Decreasing respiratory distress (index 1) — directly assesses clinical improvement.

INCORRECT OPTIONS
\u2022 Actions: Encourage strenuous walking to accelerate acclimatization — increases oxygen demand in a client already profoundly hypoxemic.
\u2022 Actions: Keep the client at the current altitude until symptoms resolve spontaneously — allows the process to continue worsening.
\u2022 Actions: Restrict oxygen because hypoxic drive is required at high altitude — dangerous in a client with SpO\u2082 74%; inappropriate application of the hypoxic drive concept.
\u2022 Parameters: Development of orange urine — does not assess the acute pulmonary emergency.
\u2022 Parameters: Increasing abdominal girth — does not assess the acute pulmonary emergency.
\u2022 Parameters: Increasing serum glucose — does not assess the acute pulmonary emergency.

CLOSEST DISTRACTOR
Acute cardiogenic pulmonary edema — both produce crackles, hypoxemia, and frothy sputum. However, no cardiac disease, no JVD, no edema, and deterioration directly after rapid ascent to altitude point to HAPE. The environmental clue is diagnostic, not decorative.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Hypobaric hypoxia at altitude causes pulmonary vasoconstriction, which increases capillary hydrostatic pressure and forces fluid into the alveoli. The result is noncardiogenic pulmonary edema — the heart is normal, but the lungs fill with fluid from pressure generated in the pulmonary vasculature. TRAPS: The hypoxic drive concept applies to COPD patients at baseline, NOT to an acutely hypoxemic client at altitude with SpO\u2082 74%. Restricting oxygen here would be fatal.`
  };

  const bowtieQ = questionData.questions[0];

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Case Study Type: ${questionData.caseStudyType}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Bow-Tie Condition options: ${bowtieQ.bowtieCondition.length} (correct index: ${bowtieQ.correctAnswer.condition})`);
  console.log(`Bow-Tie Action options: ${bowtieQ.bowtieActions.length} (correct indices: [${bowtieQ.correctAnswer.actions}])`);
  console.log(`Bow-Tie Parameter options: ${bowtieQ.bowtieParameters.length} (correct indices: [${bowtieQ.correctAnswer.parameters}])`);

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
