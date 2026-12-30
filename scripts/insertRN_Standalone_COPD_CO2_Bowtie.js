/**
 * Insert RN Standalone Bow-Tie: COPD / Oxygen Therapy / Carbon Dioxide Retention
 * 
 * Case Study 15 of 50 — Nursing Exam Keys platform
 * Standalone NGN bow-tie question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_COPD_CO2_Bowtie.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_COPD_CO2_Bowtie.js --apply       # insert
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

    scenario: `A 74-year-old client is admitted to the medical unit with an acute exacerbation of chronic obstructive pulmonary disease. The client's history includes emphysema, hypertension, and chronic respiratory failure requiring oxygen at 2 L/min by nasal cannula at home. The client's daughter reports that during the past 3 days, the client has developed increased dyspnea, a productive cough with yellow-green sputum, and reduced appetite. The daughter adds, "Dad normally gets winded walking around the house, but he is usually completely alert. Yesterday he was even doing his crossword puzzle." On arrival to the emergency department, the client was sitting upright, visibly anxious, and using accessory muscles to breathe.

INITIAL FINDINGS:
Temperature: 38.0°C (100.4°F)
Heart rate: 112/min
Respiratory rate: 30/min
Blood pressure: 148/84 mmHg
SpO2: 82% on room air
Breath sounds: diminished bilaterally with diffuse expiratory wheezing
The client was alert and answered questions appropriately.

INITIAL ABG:
pH: 7.34
PaCO2: 58 mmHg
PaO2: 52 mmHg
HCO3: 31 mEq/L

The client receives prescribed oxygen, nebulized bronchodilators, systemic corticosteroid therapy, and antimicrobial therapy. Several hours later, the nurse receives handoff report that the client's oxygen saturation has \u201Cfinally improved.\u201D The nurse enters the room and finds the client lying back in bed with the eyes closed. The client no longer appears anxious. The daughter says, \u201CHe's finally resting. He hasn't slept much for two nights.\u201D The bedside monitor displays an SpO2 of 95% while the client is receiving oxygen by nasal cannula. When the nurse calls the client's name, the client briefly opens the eyes. The nurse asks where the client is. The client responds, \u201CAt home.\u201D The client then closes the eyes again.

CURRENT ASSESSMENT:
Heart rate: 98/min
Respiratory rate: 16/min
Breathing is shallow.
SpO2: 95% on supplemental oxygen
Breath sounds remain markedly diminished bilaterally.
Wheezing is less prominent than earlier.
The client requires repeated verbal and tactile stimulation to remain awake.
No facial droop or unilateral weakness is present.
Bedside glucose: 126 mg/dL

REPEAT ABG:
pH: 7.25
PaCO2: 76 mmHg
PaO2: 72 mmHg
HCO3: 32 mEq/L`,

    questionText: `The COPD Client Who Looks Better but Is Harder to Wake — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take, 2 parameters the nurse should monitor`,

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'The COPD Client Who Looks Better but Is Harder to Wake — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take, 2 parameters the nurse should monitor',

        bowtieCondition: [
          'Acute-on-chronic hypercapnic respiratory failure',
          'Acute ischemic stroke',
          'Hypoglycemia causing altered mental status',
          'Resolution of the COPD exacerbation with normal sleep'
        ],

        bowtieActions: [
          'Immediately escalate care and prepare for prescribed ventilatory support',
          'Continue close respiratory monitoring and administer oxygen according to the prescribed target while ventilation is addressed',
          'Increase oxygen to the maximum available flow and delay reassessment until SpO2 reaches 100%',
          'Allow the client to sleep because the respiratory rate has decreased',
          'Administer oral carbohydrates immediately',
          'Place the client flat to reduce oxygen consumption'
        ],

        bowtieParameters: [
          'Level of consciousness and respiratory effort',
          'PaCO2, pH, and oxygenation trend',
          'Bowel sounds and stool frequency',
          'Serum sodium every 15 minutes',
          'Visual acuity and pupillary accommodation',
          'Calf circumference'
        ],

        correctAnswer: {
          condition: 0,
          actions: [0, 1],
          parameters: [0, 1]
        },

        options: [],
        difficulty: 'hard',
        clientNeed: 'Physiological Adaptation',
        category: 'Adult Health',

        rationale: `NURSING EXAM KEYS REASONING

Major Concept: This case contains several findings that superficially look reassuring. The oxygen saturation has increased. The heart rate has decreased. The respiratory rate has fallen. The client is less anxious. The wheezing is quieter. The client appears to be sleeping. But the nurse must ask a much more important question: Is the client improving, or is the client losing the ability to ventilate?

The ABG trend provides the answer. Initially: pH 7.34, PaCO2 58 mmHg, HCO3 31 mEq/L. Later: pH 7.25, PaCO2 76 mmHg, HCO3 32 mEq/L. The initial elevated bicarbonate suggests chronic renal compensation for chronic carbon dioxide retention. However, PaCO2 then rises sharply while pH falls significantly. The bicarbonate changes very little because the kidneys cannot provide rapid compensation for an acute deterioration occurring over hours. The client has therefore developed acute respiratory acidosis superimposed on chronic carbon dioxide retention. When this ABG deterioration is combined with shallow respirations and decreasing level of consciousness, the nurse should recognize acute-on-chronic hypercapnic respiratory failure.

Correct \u2014 Acute-on-Chronic Hypercapnic Respiratory Failure (Condition index 0)
The diagnosis is supported by both the clinical findings and the ABG trend. The client likely had chronic CO2 retention before the acute deterioration, suggested by PaCO2 58 mmHg with HCO3 31 mEq/L. Over time, chronic respiratory acidosis stimulates renal compensation. But now the PaCO2 has increased rapidly to 76 mmHg and pH has fallen to 7.25. This indicates ventilation has worsened faster than renal compensation can respond. The client is also developing neurologic manifestations \u2014 hypercapnia can cause headache, confusion, drowsiness, reduced responsiveness, and eventually coma. The daughter provides an important baseline clue: the client is normally completely alert. Therefore, the current somnolence should not be dismissed as normal behavior for an older client with COPD.

Incorrect \u2014 Acute Ischemic Stroke (index 1): Stroke must be considered with acute neurologic change, but this client has no new facial droop or unilateral weakness. More importantly, there is a direct physiologic explanation for the altered mental status: PaCO2 has risen to 76 mmHg while pH has fallen to 7.25. The complete clinical pattern favors hypercapnia.

Incorrect \u2014 Hypoglycemia (index 2): The bedside glucose is 126 mg/dL. Hypoglycemia does not explain the presentation.

Incorrect \u2014 Resolution with Normal Sleep (index 3): This is the MOST DANGEROUS DISTRACTOR. The client has been sleep deprived, the daughter thinks the client is finally resting, the respiratory rate has decreased, and SpO2 is 95%. But a recovering client should not simultaneously develop new confusion, difficulty remaining awake, shallow breathing, PaCO2 of 76 mmHg, and pH of 7.25. The apparent calmness reflects physiologic deterioration, not recovery.

Correct Actions:
A. Immediately Escalate Care and Prepare for Ventilatory Support (index 0): This client has evidence of failing ventilation. Depending on clinical condition, ability to protect the airway, and provider evaluation, ventilatory support may include noninvasive positive-pressure ventilation or invasive mechanical ventilation. The key principle: Do not wait for respiratory arrest before escalating care.

B. Continue Respiratory Monitoring and Administer Oxygen According to Prescribed Target (index 1): The client is hypercapnic, but that does not mean the nurse should discontinue oxygen. The client also has significant underlying hypoxemia. Oxygen should be titrated according to the prescribed target while the ventilation problem is urgently corrected. The nurse must distinguish oxygenation from ventilation. Supplemental oxygen can improve PaO2 and SpO2 but does not necessarily improve carbon dioxide elimination. This explains how the client can simultaneously have SpO2 95% and PaCO2 76 mmHg.

Incorrect Actions: Increase O2 to maximum flow (index 2) focuses on the wrong problem. Allow the client to sleep (index 3) is unsafe \u2014 decreasing alertness is a neurologic warning sign. Administer oral carbohydrates (index 4) \u2014 glucose is normal and giving oral substances to a client with decreased consciousness increases aspiration risk. Place the client flat (index 5) impairs diaphragmatic excursion.

Correct Parameters:
A. Level of Consciousness and Respiratory Effort (index 0): As hypercapnia worsens, the client may progress from restlessness to confusion to somnolence to markedly reduced responsiveness. Respiratory effort must also be interpreted carefully \u2014 earlier distress produces rapid breathing with accessory muscle use; later, decreased effort may represent fatigue rather than improvement. In this case, shallow respirations plus worsening hypercapnia and somnolence indicate that decreased respiratory activity is dangerous.

B. PaCO2, pH, and Oxygenation Trend (index 1): PaCO2 provides critical information about alveolar ventilation. pH shows the physiologic impact of carbon dioxide accumulation. SpO2 and PaO2 help determine whether oxygenation is adequate, but oxygenation values should never be interpreted without considering ventilation.

Nursing Exam Keys CLINICAL JUDGMENT POINT: Do not use any one of these findings alone to declare that a COPD client is improving: lower respiratory rate, less wheezing, less anxiety, higher SpO2, sleeping. Instead ask: What is happening to ventilation? The dangerous combination is: Rising PaCO2 + falling pH + shallow breathing + decreasing consciousness. And remember: Pulse oximetry measures oxygen saturation. It does not measure carbon dioxide clearance. A client can have an apparently acceptable SpO2 while progressing toward hypercapnic respiratory arrest.`
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

Major Concept: This case contains several findings that superficially look reassuring. The oxygen saturation has increased. The heart rate has decreased. The respiratory rate has fallen. The client is less anxious. The wheezing is quieter. The client appears to be sleeping. But the nurse must ask a much more important question: Is the client improving, or is the client losing the ability to ventilate?

The ABG trend provides the answer. Initially: pH 7.34, PaCO2 58 mmHg, HCO3 31 mEq/L. Later: pH 7.25, PaCO2 76 mmHg, HCO3 32 mEq/L. The initial elevated bicarbonate suggests chronic renal compensation for chronic carbon dioxide retention. However, PaCO2 then rises sharply while pH falls significantly. The bicarbonate changes very little because the kidneys cannot provide rapid compensation for an acute deterioration occurring over hours. The client has therefore developed acute respiratory acidosis superimposed on chronic carbon dioxide retention. When this ABG deterioration is combined with shallow respirations and decreasing level of consciousness, the nurse should recognize acute-on-chronic hypercapnic respiratory failure.

Correct \u2014 Acute-on-Chronic Hypercapnic Respiratory Failure (Condition index 0)
The diagnosis is supported by both the clinical findings and the ABG trend. The client likely had chronic CO2 retention before the acute deterioration, suggested by PaCO2 58 mmHg with HCO3 31 mEq/L. Over time, chronic respiratory acidosis stimulates renal compensation. But now the PaCO2 has increased rapidly to 76 mmHg and pH has fallen to 7.25. This indicates ventilation has worsened faster than renal compensation can respond. The client is also developing neurologic manifestations \u2014 hypercapnia can cause headache, confusion, drowsiness, reduced responsiveness, and eventually coma. The daughter provides an important baseline clue: the client is normally completely alert. Therefore, the current somnolence should not be dismissed as normal behavior for an older client with COPD.

Incorrect \u2014 Acute Ischemic Stroke (index 1): Stroke must be considered with acute neurologic change, but this client has no new facial droop or unilateral weakness. More importantly, there is a direct physiologic explanation for the altered mental status: PaCO2 has risen to 76 mmHg while pH has fallen to 7.25. The complete clinical pattern favors hypercapnia.

Incorrect \u2014 Hypoglycemia (index 2): The bedside glucose is 126 mg/dL. Hypoglycemia does not explain the presentation.

Incorrect \u2014 Resolution with Normal Sleep (index 3): This is the MOST DANGEROUS DISTRACTOR. The client has been sleep deprived, the daughter thinks the client is finally resting, the respiratory rate has decreased, and SpO2 is 95%. But a recovering client should not simultaneously develop new confusion, difficulty remaining awake, shallow breathing, PaCO2 of 76 mmHg, and pH of 7.25. The apparent calmness reflects physiologic deterioration, not recovery.

Correct Actions:
A. Immediately Escalate Care and Prepare for Ventilatory Support (index 0): This client has evidence of failing ventilation. Depending on clinical condition, ability to protect the airway, and provider evaluation, ventilatory support may include noninvasive positive-pressure ventilation or invasive mechanical ventilation. The key principle: Do not wait for respiratory arrest before escalating care.

B. Continue Respiratory Monitoring and Administer Oxygen According to Prescribed Target (index 1): The client is hypercapnic, but that does not mean the nurse should discontinue oxygen. The client also has significant underlying hypoxemia. Oxygen should be titrated according to the prescribed target while the ventilation problem is urgently corrected. The nurse must distinguish oxygenation from ventilation. Supplemental oxygen can improve PaO2 and SpO2 but does not necessarily improve carbon dioxide elimination. This explains how the client can simultaneously have SpO2 95% and PaCO2 76 mmHg.

Incorrect Actions: Increase O2 to maximum flow (index 2) focuses on the wrong problem. Allow the client to sleep (index 3) is unsafe \u2014 decreasing alertness is a neurologic warning sign. Administer oral carbohydrates (index 4) \u2014 glucose is normal and giving oral substances to a client with decreased consciousness increases aspiration risk. Place the client flat (index 5) impairs diaphragmatic excursion.

Correct Parameters:
A. Level of Consciousness and Respiratory Effort (index 0): As hypercapnia worsens, the client may progress from restlessness to confusion to somnolence to markedly reduced responsiveness. Respiratory effort must also be interpreted carefully \u2014 earlier distress produces rapid breathing with accessory muscle use; later, decreased effort may represent fatigue rather than improvement. In this case, shallow respirations plus worsening hypercapnia and somnolence indicate that decreased respiratory activity is dangerous.

B. PaCO2, pH, and Oxygenation Trend (index 1): PaCO2 provides critical information about alveolar ventilation. pH shows the physiologic impact of carbon dioxide accumulation. SpO2 and PaO2 help determine whether oxygenation is adequate, but oxygenation values should never be interpreted without considering ventilation.

Nursing Exam Keys CLINICAL JUDGMENT POINT: Do not use any one of these findings alone to declare that a COPD client is improving: lower respiratory rate, less wheezing, less anxiety, higher SpO2, sleeping. Instead ask: What is happening to ventilation? The dangerous combination is: Rising PaCO2 + falling pH + shallow breathing + decreasing consciousness. And remember: Pulse oximetry measures oxygen saturation. It does not measure carbon dioxide clearance. A client can have an apparently acceptable SpO2 while progressing toward hypercapnic respiratory arrest.`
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

  // Update admin question count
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
