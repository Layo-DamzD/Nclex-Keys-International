/**
 * Insert RN Standalone Matrix: COPD Exacerbation / Acute Hypercapnic Respiratory Failure
 * 
 * Case Study 7 of 50 — Nursing Exam Keys platform
 * Standalone NGN matrix question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_COPD_Matrix.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_COPD_Matrix.js --apply       # insert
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

    questionText: `A 69-year-old client admitted with COPD exacerbation. 12-year COPD history, uses tiotropium daily and albuterol PRN. HTN and HFpEF. Smokes half pack daily. Usual morning cough became \u201cmuch wetter\u201d for 3 days. Spouse reports client barely slept, ate very little. In ED received nebulized albuterol/ipratropium, IV methylprednisolone, supplemental O2. Two hours after admission, client is lying back with eyes closed, says \u201cI think I'm finally calming down. I'm just really tired now.\u201d No longer appears restless. Temp 38.1\u00B0C, HR 108, RR 24, BP 146/82, SpO2 95% on supplemental O2. Breathing shallow. Diffuse expiratory wheezes. Breath sounds diminished bilaterally. Requires repeated verbal prompting to stay awake. Oriented to name and location but incorrectly states it is morning.

ABG Results:
ED: pH 7.33, PaCO2 55 mmHg, PaO2 61 mmHg, HCO3 29 mEq/L
Current (2 hours post-admission): pH 7.25, PaCO2 72 mmHg, PaO2 76 mmHg, HCO3 31 mEq/L

For each finding, indicate whether it is most consistent with Expected Chronic COPD/Exacerbation Findings, Acute Respiratory Deterioration Requiring Immediate Follow-Up, or Not Specifically Indicative of Respiratory Deterioration.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Expected COPD/Exacerbation',
      'Acute Deterioration',
      'Not Specifically Indicative'
    ],

    matrixRows: [
      {
        rowText: 'HCO3 31 mEq/L',
        correctColumns: [0]
      },
      {
        rowText: 'PaCO2 increased from 55 to 72 mmHg',
        correctColumns: [1]
      },
      {
        rowText: 'Client requires repeated prompting to remain awake',
        correctColumns: [1]
      },
      {
        rowText: 'Diffuse expiratory wheezing',
        correctColumns: [0]
      },
      {
        rowText: 'pH decreased from 7.33 to 7.25',
        correctColumns: [1]
      },
      {
        rowText: 'Temperature 38.1\u00B0C',
        correctColumns: [2]
      },
      {
        rowText: 'Shallow respirations',
        correctColumns: [1]
      },
      {
        rowText: 'PaO2 increased from 61 to 76 mmHg',
        correctColumns: [2]
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

Major Concept: Differentiating chronic compensated respiratory acidosis from acute hypercapnic respiratory failure in a COPD exacerbation \u2014 and recognizing that clinical improvement in appearance can mask life-threatening deterioration in ventilation.

This question tests the nurse\u2019s ability to classify clinical and laboratory findings into three categories: expected chronic/exacerbation findings, signs of acute deterioration requiring immediate intervention, and findings that are clinically relevant but not specific to respiratory failure. The critical NCLEX concept is the ability to separate oxygenation from ventilation \u2014 a client can have improving oxygen levels while simultaneously developing dangerous CO2 retention.

Correct Classifications:

1. HCO3 31 mEq/L \u2192 Expected COPD/Exacerbation
A bicarbonate of 31 mEq/L reflects chronic renal compensation for sustained CO2 retention. In a client with a 12-year COPD history, the kidneys have been retaining bicarbonate for weeks to months to maintain pH near normal despite chronically elevated PaCO2. This is an expected finding in chronic COPD. However, compensation has limits \u2014 when an acute rise in PaCO2 outpaces the kidneys\u2019 ability to compensate, pH drops rapidly. The HCO3 itself is not worsening acutely (29 \u2192 31 is a minor shift), confirming the chronic nature. The danger is assuming that because compensation exists, the client is \u201cprotected.\u201d

2. PaCO2 increased from 55 to 72 mmHg \u2192 Acute Deterioration
This is the single most alarming laboratory trend. A rise of 17 mmHg in PaCO2 within two hours represents acute-on-chronic respiratory acidosis. The chronically elevated baseline of 55 mmHg reflects compensated chronic CO2 retention, but the jump to 72 mmHg means ventilation is acutely failing. The client\u2019s respiratory muscles are fatiguing and alveolar ventilation is dropping despite a respiratory rate of 24. This finding alone warrants immediate escalation \u2014 preparation for possible BiPAP or intubation, notifying the provider, and continuous monitoring. On NCLEX, a rising PaCO2 trend in a COPD client is always a cue for acute deterioration.

3. Client requires repeated prompting to remain awake \u2192 Acute Deterioration
This is a clinical manifestation of hypercapnia (CO2 narcosis) affecting neurologic function. As PaCO2 rises above 60-65 mmHg, CO2 crosses the blood-brain barrier and causes cerebral vasodilation, increased intracranial pressure, and progressive CNS depression. The client\u2019s drowsiness is NOT simply fatigue from poor sleep or the natural calmness of recovery \u2014 it is a direct neurologic effect of rising CO2. The spouse\u2019s report of the client barely sleeping and eating very little creates a plausible distractor narrative (\u201cthey\u2019re just tired\u201d), which is the trap. NCLEX rewards nurses who connect altered level of consciousness in a COPD client to hypercapnia rather than attributing it to benign causes. This client is progressing toward CO2 narcosis and needs immediate intervention.

4. Diffuse expiratory wheezing \u2192 Expected COPD/Exacerbation
Wheezing is a hallmark finding of COPD exacerbation caused by bronchoconstriction, inflammation, and increased mucus production. It is expected in this scenario and does not, by itself, indicate deterioration. A critical NCLEX concept: the loudness of wheezing does NOT correlate with severity. In fact, as airway obstruction worsens, wheezing may actually diminish or disappear (\u201csilent chest\u201d) because airflow becomes too weak to produce audible sounds. The presence of wheezing confirms bronchospasm but cannot be used to measure the severity of the exacerbation.

5. pH decreased from 7.33 to 7.25 \u2192 Acute Deterioration
The pH has dropped from 7.33 (already on the acidemic side, partially compensated) to 7.25 (significant acute acidemia). This confirms acute respiratory acidosis on top of the chronic compensated state. The kidneys cannot adjust bicarbonate quickly enough to buffer this rapid rise in CO2. A pH below 7.30 in a COPD client with a falling trend indicates that the body\u2019s compensatory mechanisms are being overwhelmed. This is a laboratory emergency that correlates with the clinical picture of worsening hypercapnia.

6. Temperature 38.1\u00B0C \u2192 Not Specifically Indicative
A low-grade fever of 38.1\u00B0C is clinically important \u2014 it may indicate infection as a trigger for the COPD exacerbation, and the nurse should continue to monitor and report it. However, fever is not specific to respiratory deterioration. It does not directly indicate worsening ventilation, rising CO2, or impending respiratory failure. Infection (pneumonia, bronchitis) may have precipitated this exacerbation, but the fever itself is a separate clinical finding that requires its own evaluation and does not classify as a sign of acute respiratory deterioration in this matrix framework.

7. Shallow respirations \u2192 Acute Deterioration
This is one of the most important clinical findings. The client has a respiratory rate of 24, which might initially appear adequate or even mildly elevated. However, shallow respirations with a normal or high rate indicate inadequate tidal volume and poor alveolar ventilation. The client is breathing frequently but not effectively \u2014 each breath moves insufficient air. This is the classic respiratory muscle fatigue trap: the respiratory muscles are tiring out, so each breath becomes shallower even as the rate is maintained or increases. This finding, combined with the rising PaCO2 and decreasing level of consciousness, indicates the client is approaching respiratory failure. The nurse must recognize that respiratory rate alone is an insufficient indicator of ventilation quality.

8. PaO2 increased from 61 to 76 mmHg \u2192 Not Specifically Indicative
This is the KEY TRAP of the entire question and the finding most likely to be misclassified. The PaO2 has improved with supplemental oxygen therapy, which is the expected therapeutic response. However, improved oxygenation does NOT mean improved ventilation. This is the critical distinction NCLEX tests repeatedly: oxygenation (PaO2, SpO2) measures how well oxygen gets into the blood; ventilation (PaCO2) measures how effectively CO2 is removed. Supplemental oxygen corrects hypoxemia without improving the client\u2019s ability to exhale CO2. In fact, excessive supplemental oxygen in a COPD client can further suppress the hypoxic respiratory drive, worsening hypercapnia. The improved PaO2 creates a false sense of security \u2014 the client \u201clooks better\u201d on paper while simultaneously developing life-threatening CO2 retention. Classifying this as \u201cexpected\u201d or \u201cimprovement\u201d misses the entire point: oxygenation and ventilation are separate physiological processes, and only ventilation is acutely failing here.

Closest Distractor Analysis:

The most dangerous distractor is PaO2 increased from 61 to 76 mmHg. Many test-takers will classify this as \u201cExpected COPD/Exacerbation\u201d or even as a sign of improvement. The NCLEX is specifically testing whether the nurse understands that improved oxygenation on supplemental O2 does not reflect improved clinical status when ventilation is simultaneously worsening. This is the central teaching point: never use oxygenation parameters alone to assess a COPD client\u2019s respiratory status.

The second dangerous distractor is \u201cClient requires repeated prompting to remain awake.\u201d The spouse\u2019s history of poor sleep creates a compelling alternative explanation (\u201cthe client is just exhausted from not sleeping\u201d). The nurse must resist this narrative and connect the altered consciousness to hypercapnia.

The scenario\u2019s most deceptive element is the client\u2019s statement: \u201cI think I'm finally calming down. I'm just really tired now.\u201d The loss of restlessness and the client\u2019s self-reported calmness mimic clinical improvement. In reality, the client is transitioning from the agitated phase of hypercapnia (restlessness, anxiety) to the CNS-depressed phase (lethargy, confusion, somnolence) as CO2 rises. The \u201ccalming down\u201d is not therapeutic improvement \u2014 it is neurologic deterioration.

The most dangerous sentence is: \u201cI think I'm finally calming down.\u201d`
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
    console.log(`  Row ${i + 1}: ${r.rowText} \u2192 col [${r.correctColumns}]`);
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