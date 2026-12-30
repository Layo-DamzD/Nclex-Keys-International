/**
 * Insert RN Standalone Bow-Tie: Bronchiectasis / Massive Hemoptysis
 * 
 * Case 21 of 50 — Nursing Exam Keys platform
 * Standalone NGN bow-tie question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Hemoptysis_Bowtie.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Hemoptysis_Bowtie.js --apply       # insert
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

    scenario: `A 57-year-old client with severe bronchiectasis is brought to the emergency department after suddenly coughing up a large amount of bright-red blood at home. The client's history includes recurrent pulmonary infections and chronic daily production of thick sputum. During the previous week, the client experienced increasing cough, fatigue, and purulent sputum.

The spouse states, \"There have been little streaks of blood before, but nothing like this. Tonight the bathroom sink was covered in blood.\"

The client is sitting upright, coughing forcefully into a basin. Approximately 150 mL of bright-red, frothy blood mixed with sputum is present. The client says, \"I feel like I'm choking on it.\" The bleeding continues.

INITIAL ASSESSMENT:
Temperature: 38.2°C (100.8°F)
Heart rate: 132/min
Respiratory rate: 34/min
Blood pressure: 104/64 mmHg
SpO2: 83% despite supplemental oxygen
Mental status: Anxious, increasingly restless
Bright-red blood continues entering the mouth during coughing
Breath sounds: Coarse bilaterally but markedly reduced over the right lower lung field
CT report: Most severe bronchiectatic disease in the right lower lobe

TWO MINUTES LATER:
The client is less responsive.
SpO2: 78%
Coarse gurgling respirations are present.`,

    questionText: `The Client Coughing Up Blood Who Suddenly Cannot Maintain Oxygenation — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take immediately, 2 parameters the nurse should monitor`,

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'The Client Coughing Up Blood Who Suddenly Cannot Maintain Oxygenation — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take immediately, 2 parameters the nurse should monitor',

        bowtieCondition: [
          'Life-threatening hemoptysis causing airway and gas-exchange compromise',
          'Upper gastrointestinal hemorrhage',
          'Acute cardiogenic pulmonary edema',
          'Spontaneous pneumothorax'
        ],

        bowtieActions: [
          'Activate emergency airway/critical-care assistance and prepare for suction and advanced airway management',
          'Position the client with the suspected bleeding right lung dependent while supporting oxygenation',
          'Place the client flat and encourage swallowing of blood',
          'Delay airway intervention until the exact volume of blood loss is measured',
          'Position the left lung dependent because the healthier lung should always be placed down',
          'Encourage forceful ambulation to mobilize pulmonary secretions'
        ],

        bowtieParameters: [
          'Level of consciousness, airway patency, and respiratory effort',
          'SpO2, hemodynamic status, and amount/rate of ongoing bleeding',
          'Bowel sounds and stool frequency',
          'Visual acuity',
          'Calf circumference',
          'Urinary ketones'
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

**Major Concept**: Severe hemoptysis kills through airway obstruction and asphyxiation, not only blood loss. Blood in the tracheobronchial tree obstructs airways, fills lung regions, and prevents ventilation. Even a moderate volume of blood can be fatal if it compromises the airway. The nurse must recognize that the immediate threat is loss of the airway and gas exchange, not hemorrhagic shock.

**Correct Condition (index 0) — Life-Threatening Hemoptysis Causing Airway and Gas-Exchange Compromise**: The client has large-volume bright-red frothy blood coughed from the respiratory tract, falling SpO2 (83% → 78%), gurgling respirations indicating blood in the airway, and decreasing consciousness. Known severe bronchiectasis in the right lower lobe explains the bleeding source. The combination of ongoing pulmonary hemorrhage with worsening hypoxemia and decreasing responsiveness defines life-threatening hemoptysis with airway compromise.

**Incorrect Condition — Upper Gastrointestinal Hemorrhage (index 1)**: Hematemesis is vomited blood, not coughed blood. The blood is bright-red and frothy (pulmonary), not dark or coffee-ground (GI). The client's bronchiectasis provides a direct respiratory explanation.

**Incorrect Condition — Acute Cardiogenic Pulmonary Edema (index 2)**: Cardiogenic edema produces pink frothy sputum, but not this volume of bright-red blood. There is no history of heart failure, jugular venous distention, or S3 gallop. The known bronchiectasis and hemoptysis pattern point to pulmonary hemorrhage.

**Incorrect Condition — Spontaneous Pneumothorax (index 3)**: Pneumothorax causes sudden dyspnea and decreased breath sounds, but does not explain bright-red blood from the airway. Breath sounds are reduced only over the right lower lobe (consistent with the known bronchiectasis), not absent with hyperresonance.

**Correct Actions:**

**A. Activate Emergency Airway/Critical-Care Assistance and Prepare for Suction and Advanced Airway Management (index 0)**: The client is becoming less responsive with coarse gurgling respirations and SpO2 of 78%. Blood is actively filling the airway. This client cannot protect the airway and needs immediate suction, advanced airway placement, and critical-care intervention. The nurse must call for help now — this cannot wait.

**B. Position the Client with the Suspected Bleeding Right Lung Dependent While Supporting Oxygenation (index 1)**: The bleeding source is the right lower lobe (confirmed by CT and reduced breath sounds). Placing the bleeding lung dependent prevents blood from draining into the healthy left lung. This is the single most important positioning intervention in massive hemoptysis.

**Incorrect Action — Place Flat and Encourage Swallowing (index 2)**: Swallowing blood is dangerous — it can cause aspiration and does not address the airway. Flat positioning worsens airway protection and increases aspiration risk.

**Incorrect Action — Delay Airway Intervention Until Volume Is Measured (index 3)**: The client is actively losing airway patency. Measuring blood volume is irrelevant when the airway is compromised. This is a lethal delay.

**Incorrect Action — Position Left Lung Dependent (index 5)**: This is the **CLOSEST DISTRACTOR** and the central NCLEX trap. The \"good lung down\" principle optimizes V/Q matching in conditions like unilateral pneumonia or atelectasis. However, in active hemoptysis, placing the healthy lung down causes blood to drain into it, destroying the one functioning lung. In hemoptysis, the BLEEDING lung goes down to protect the healthy lung. This is a critical distinction that NCLEX tests repeatedly.

**Incorrect Action — Encourage Forceful Ambulation (index 6)**: Ambulation increases oxygen demand, risks falls in an unstable client, and does nothing to address airway compromise from blood.

**Correct Parameters:**

**A. Level of Consciousness, Airway Patency, and Respiratory Effort (index 0)**: This is the most critical parameter set. As hypoxemia worsens from airway blood, the client progresses through a predictable sequence: anxiety → restlessness → confusion → decreased responsiveness → unresponsiveness. The nurse is already seeing this progression (anxious and restless → less responsive). Respiratory effort changes are equally important — gurgling indicates blood in the airway; decreasing effort may signal fatigue or respiratory depression.

**B. SpO2, Hemodynamic Status, and Amount/Rate of Ongoing Bleeding (index 1)**: SpO2 tracks oxygenation adequacy. Hemodynamic status (HR, BP) monitors for both shock from blood loss and compensatory tachycardia. The amount and rate of bleeding guide the urgency of intervention — ongoing large-volume bleeding requires more aggressive management than slowing bleeding.

Nursing Exam Keys CLINICAL JUDGMENT POINT: The most important NCLEX distinction in this case is the positioning principle. \"Good lung down\" applies to V/Q mismatch conditions. \"Bleeding lung down\" applies to hemoptysis. If you place the healthy lung dependent during massive hemoptysis, blood drains into it and the client loses the only functioning lung. Additionally, recognize that the immediate cause of death in massive hemoptysis is asphyxiation from airway obstruction, not exsanguination. The nurse's first priority is the airway.`
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

**Major Concept**: Severe hemoptysis kills through airway obstruction and asphyxiation, not only blood loss. Blood in the tracheobronchial tree obstructs airways, fills lung regions, and prevents ventilation. Even a moderate volume of blood can be fatal if it compromises the airway. The nurse must recognize that the immediate threat is loss of the airway and gas exchange, not hemorrhagic shock.

**Correct Condition (index 0) — Life-Threatening Hemoptysis Causing Airway and Gas-Exchange Compromise**: The client has large-volume bright-red frothy blood coughed from the respiratory tract, falling SpO2 (83% → 78%), gurgling respirations indicating blood in the airway, and decreasing consciousness. Known severe bronchiectasis in the right lower lobe explains the bleeding source. The combination of ongoing pulmonary hemorrhage with worsening hypoxemia and decreasing responsiveness defines life-threatening hemoptysis with airway compromise.

**Incorrect Condition — Upper Gastrointestinal Hemorrhage (index 1)**: Hematemesis is vomited blood, not coughed blood. The blood is bright-red and frothy (pulmonary), not dark or coffee-ground (GI). The client's bronchiectasis provides a direct respiratory explanation.

**Incorrect Condition — Acute Cardiogenic Pulmonary Edema (index 2)**: Cardiogenic edema produces pink frothy sputum, but not this volume of bright-red blood. There is no history of heart failure, jugular venous distention, or S3 gallop. The known bronchiectasis and hemoptysis pattern point to pulmonary hemorrhage.

**Incorrect Condition — Spontaneous Pneumothorax (index 3)**: Pneumothorax causes sudden dyspnea and decreased breath sounds, but does not explain bright-red blood from the airway. Breath sounds are reduced only over the right lower lobe (consistent with the known bronchiectasis), not absent with hyperresonance.

**Correct Actions:**

**A. Activate Emergency Airway/Critical-Care Assistance and Prepare for Suction and Advanced Airway Management (index 0)**: The client is becoming less responsive with coarse gurgling respirations and SpO2 of 78%. Blood is actively filling the airway. This client cannot protect the airway and needs immediate suction, advanced airway placement, and critical-care intervention. The nurse must call for help now — this cannot wait.

**B. Position the Client with the Suspected Bleeding Right Lung Dependent While Supporting Oxygenation (index 1)**: The bleeding source is the right lower lobe (confirmed by CT and reduced breath sounds). Placing the bleeding lung dependent prevents blood from draining into the healthy left lung. This is the single most important positioning intervention in massive hemoptysis.

**Incorrect Action — Place Flat and Encourage Swallowing (index 2)**: Swallowing blood is dangerous — it can cause aspiration and does not address the airway. Flat positioning worsens airway protection and increases aspiration risk.

**Incorrect Action — Delay Airway Intervention Until Volume Is Measured (index 3)**: The client is actively losing airway patency. Measuring blood volume is irrelevant when the airway is compromised. This is a lethal delay.

**Incorrect Action — Position Left Lung Dependent (index 5)**: This is the **CLOSEST DISTRACTOR** and the central NCLEX trap. The \"good lung down\" principle optimizes V/Q matching in conditions like unilateral pneumonia or atelectasis. However, in active hemoptysis, placing the healthy lung down causes blood to drain into it, destroying the one functioning lung. In hemoptysis, the BLEEDING lung goes down to protect the healthy lung. This is a critical distinction that NCLEX tests repeatedly.

**Incorrect Action — Encourage Forceful Ambulation (index 6)**: Ambulation increases oxygen demand, risks falls in an unstable client, and does nothing to address airway compromise from blood.

**Correct Parameters:**

**A. Level of Consciousness, Airway Patency, and Respiratory Effort (index 0)**: This is the most critical parameter set. As hypoxemia worsens from airway blood, the client progresses through a predictable sequence: anxiety → restlessness → confusion → decreased responsiveness → unresponsiveness. The nurse is already seeing this progression (anxious and restless → less responsive). Respiratory effort changes are equally important — gurgling indicates blood in the airway; decreasing effort may signal fatigue or respiratory depression.

**B. SpO2, Hemodynamic Status, and Amount/Rate of Ongoing Bleeding (index 1)**: SpO2 tracks oxygenation adequacy. Hemodynamic status (HR, BP) monitors for both shock from blood loss and compensatory tachycardia. The amount and rate of bleeding guide the urgency of intervention — ongoing large-volume bleeding requires more aggressive management than slowing bleeding.

Nursing Exam Keys CLINICAL JUDGMENT POINT: The most important NCLEX distinction in this case is the positioning principle. \"Good lung down\" applies to V/Q mismatch conditions. \"Bleeding lung down\" applies to hemoptysis. If you place the healthy lung dependent during massive hemoptysis, blood drains into it and the client loses the only functioning lung. Additionally, recognize that the immediate cause of death in massive hemoptysis is asphyxiation from airway obstruction, not exsanguination. The nurse's first priority is the airway.`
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
