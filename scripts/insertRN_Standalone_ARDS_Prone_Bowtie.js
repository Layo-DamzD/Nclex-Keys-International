/**
 * Insert RN Standalone Bow-Tie: ARDS / Prone Positioning / ETT Displacement
 * 
 * Case Study 29 of 50 — Nursing Exam Keys platform
 * Standalone NGN bow-tie question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ARDS_Prone_Bowtie.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ARDS_Prone_Bowtie.js --apply       # insert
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

    scenario: `MEDICAL HISTORY
Severe ARDS secondary to bacterial pneumonia. Endotracheal tube in place. Mechanical ventilation. Current therapy: prone positioning. Continuous prescribed sedation. Right internal jugular central venous catheter. Orogastric tube.

NURSES NOTES
1400 — Turned supine to prone with team. ETT secured at 23 cm at teeth after repositioning. Bilateral breath sounds present. SpO2 stabilized at 93%. All lines and tubes assessed and confirmed patent.
1610 — High-pressure ventilator alarm. SpO2 falls rapidly. Client appears asynchronous with ventilator. ETT now secured at 21 cm at teeth. Breath sounds markedly diminished on left.

VITALS
1400: HR 102, ventilator-supported, BP 118/70, SpO2 93%
1610: HR 126, ventilator-supported, BP 110/66, SpO2 82%

VENTILATOR SETTINGS AND PARAMETERS
1400: FiO2 70%, PEEP 12, Peak pressure 31, Exhaled TV 430 mL, Alarm: none
1610: FiO2 70%, PEEP 12, Peak pressure 46, Exhaled TV 270 mL, Alarm: high pressure

RESPIRATORY ASSESSMENT 1610
ETT at 21 cm (was 23 cm). Breath sounds markedly diminished on left. Chest movement asymmetric. Small secretions suctioned. Poor ventilator synchrony. SpO2 82%. Blood pressure maintained. Tachycardic.`,

    questionText: `The Ventilated Client Whose Oxygenation Suddenly Worsens While Prone — Complete the bow-tie by selecting: 1 most likely condition, 2 immediate nursing actions, 2 parameters to monitor`,

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'The Ventilated Client Whose Oxygenation Suddenly Worsens While Prone — Complete the bow-tie by selecting: 1 most likely condition, 2 immediate nursing actions, 2 parameters to monitor',

        bowtieCondition: [
          'Partial displacement of the endotracheal tube with inadequate ventilation',
          'Expected improvement from prone positioning',
          'Acute cardiogenic pulmonary edema',
          'Pulmonary embolism as the most likely immediate cause'
        ],

        bowtieActions: [
          'Call for immediate airway/respiratory assistance and assess the endotracheal tube and ventilator circuit',
          'Provide 100% oxygen and assist ventilation with a manual resuscitation device if necessary while the airway problem is rapidly evaluated',
          'Advance the endotracheal tube back to 23 cm independently without an order or airway assessment',
          'Increase enteral feeding because prone positioning increases caloric requirements',
          'Silence the alarm and reassess in 30 minutes',
          'Lower PEEP immediately to zero'
        ],

        bowtieParameters: [
          'SpO2, chest movement, bilateral breath sounds, and exhaled tidal volume',
          'Endotracheal tube position and response after airway intervention',
          'Bowel sounds and stool frequency',
          'Calf circumference',
          'Urinary ketones',
          'Visual acuity'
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

        rationale: `**Major Concept**
Ventilator emergency — sudden deterioration after repositioning. The nurse must ask not "which ventilator setting to change" but "what mechanical problem occurred." When a client on mechanical ventilation develops acute hypoxemia, rising peak pressures, falling tidal volumes, and unilateral breath sound loss after being turned prone, the priority is identifying a structural airway problem.

**Correct Condition — Partial Displacement of the Endotracheal Tube (index 0)**
The ETT moved from 23 cm to 21 cm at the teeth — a 2 cm outward migration. Combined with: high-pressure ventilator alarm, falling exhaled tidal volume (430 → 270 mL), severe hypoxemia (93% → 82%), asymmetric chest movement, and markedly diminished left breath sounds, this confirms ETT displacement. When the tube migrates outward, the tip may advance into the right mainstem bronchus or partially withdraw, producing unilateral ventilation and airway obstruction. In the prone position, the weight of the face and chest can displace the tube during turning. This is a recognized complication of prone repositioning.

**Incorrect — Expected Improvement from Prone Positioning (index 1)**
Prone positioning improves oxygenation in ARDS by recruiting dorsal lung regions, but this takes time and produces gradual improvement, not acute deterioration with alarms.

**Incorrect — Acute Cardiogenic Pulmonary Edema (index 2)**
There is no evidence of fluid overload, crackles, or cardiovascular decompensation. Blood pressure is maintained. The unilateral findings and ETT depth change point to a mechanical problem.

**Incorrect — Pulmonary Embolism (index 3)**
This is the closest distractor. PE can cause sudden hypoxemia, tachycardia, and respiratory distress in a critically ill, immobile client. However, the ETT depth change from 23 → 21 cm, asymmetric chest movement, unilateral breath sound reduction, falling exhaled tidal volume, and high-pressure alarm collectively indicate a mechanical airway problem. PE would not explain the ETT migration or the unilateral ventilation pattern.

**Correct Action A — Call for Immediate Airway/Respiratory Assistance and Assess ETT and Circuit (index 0)**
Use the systematic approach: Client → ETT → Circuit → Ventilator. In prone position, airway access is harder and requires a coordinated team. The nurse must immediately summon help while beginning assessment of the tube position, securing device, and circuit integrity.

**Correct Action B — Provide 100% Oxygen and Assist Ventilation with a Manual Resuscitation Device if Necessary (index 1)**
If the ventilator cannot effectively ventilate the client, disconnect from the circuit and provide manual ventilation with 100% O2. This supports oxygenation while the airway problem is rapidly evaluated. Manual ventilation also allows the nurse to feel compliance and confirm air movement.

**Incorrect Action C — Advance the Tube Back to 23 cm Independently (index 2)**
The nurse must not blindly advance the tube. Without direct visualization or an order, repositioning could advance the tube into a mainstem bronchus, cause airway trauma, or delay proper airway rescue. The provider or respiratory therapist should direct tube repositioning after assessment.

**Incorrect Action D — Increase Enteral Feeding (index 3)**
Feeding is irrelevant during an acute ventilator emergency. In prone positioning, enteral feeding is typically held or reduced during turning to prevent aspiration.

**Incorrect Action E — Silence the Alarm and Reassess in 30 Minutes (index 4)**
Never silence a ventilator alarm without identifying the cause. The client is rapidly desaturating. Delaying assessment could result in hypoxic cardiac arrest.

**Incorrect Action F — Lower PEEP to Zero (index 5)**
PEEP maintains alveolar recruitment in ARDS. Abrupt removal causes alveolar collapse and further worsens oxygenation. PEEP adjustments require a provider order.

**Correct Parameter A — SpO2, Chest Movement, Bilateral Breath Sounds, and Exhaled Tidal Volume (index 0)**
These parameters directly assess the effectiveness of ventilation and the impact of the airway intervention. Improvement in bilateral breath sounds, symmetric chest rise, increased tidal volume, and rising SpO2 indicate the problem is resolving.

**Correct Parameter B — Endotracheal Tube Position and Response After Airway Intervention (index 1)**
Confirming tube depth at the teeth, bilateral breath sounds, and chest x-ray verification after repositioning ensures the tube is correctly placed. Monitoring response to intervention determines whether further action is needed.

**Incorrect Parameters**
Bowel sounds and stool frequency (index 2), calf circumference (index 3), urinary ketones (index 4), and visual acuity (index 5) are unrelated to this acute airway emergency.

**Prone Positioning Safety**
Turning a ventilated client to prone is a high-risk procedure. The team must protect the airway, vascular access, drains, feeding tubes, eyes, and skin. ETT migration is a known complication. After every turn, verify ETT depth, bilateral breath sounds, and ventilator parameters.`
      }
    ],

    rationale: `**Major Concept**
Ventilator emergency — sudden deterioration after repositioning. The nurse must ask not "which ventilator setting to change" but "what mechanical problem occurred." When a client on mechanical ventilation develops acute hypoxemia, rising peak pressures, falling tidal volumes, and unilateral breath sound loss after being turned prone, the priority is identifying a structural airway problem.

**Correct Condition — Partial Displacement of the Endotracheal Tube (index 0)**
The ETT moved from 23 cm to 21 cm at the teeth — a 2 cm outward migration. Combined with: high-pressure ventilator alarm, falling exhaled tidal volume (430 → 270 mL), severe hypoxemia (93% → 82%), asymmetric chest movement, and markedly diminished left breath sounds, this confirms ETT displacement. When the tube migrates outward, the tip may advance into the right mainstem bronchus or partially withdraw, producing unilateral ventilation and airway obstruction. In the prone position, the weight of the face and chest can displace the tube during turning. This is a recognized complication of prone repositioning.

**Incorrect — Expected Improvement from Prone Positioning (index 1)**
Prone positioning improves oxygenation in ARDS by recruiting dorsal lung regions, but this takes time and produces gradual improvement, not acute deterioration with alarms.

**Incorrect — Acute Cardiogenic Pulmonary Edema (index 2)**
There is no evidence of fluid overload, crackles, or cardiovascular decompensation. Blood pressure is maintained. The unilateral findings and ETT depth change point to a mechanical problem.

**Incorrect — Pulmonary Embolism (index 3)**
This is the closest distractor. PE can cause sudden hypoxemia, tachycardia, and respiratory distress in a critically ill, immobile client. However, the ETT depth change from 23 → 21 cm, asymmetric chest movement, unilateral breath sound reduction, falling exhaled tidal volume, and high-pressure alarm collectively indicate a mechanical airway problem. PE would not explain the ETT migration or the unilateral ventilation pattern.

**Correct Action A — Call for Immediate Airway/Respiratory Assistance and Assess ETT and Circuit (index 0)**
Use the systematic approach: Client → ETT → Circuit → Ventilator. In prone position, airway access is harder and requires a coordinated team. The nurse must immediately summon help while beginning assessment of the tube position, securing device, and circuit integrity.

**Correct Action B — Provide 100% Oxygen and Assist Ventilation with a Manual Resuscitation Device if Necessary (index 1)**
If the ventilator cannot effectively ventilate the client, disconnect from the circuit and provide manual ventilation with 100% O2. This supports oxygenation while the airway problem is rapidly evaluated. Manual ventilation also allows the nurse to feel compliance and confirm air movement.

**Incorrect Action C — Advance the Tube Back to 23 cm Independently (index 2)**
The nurse must not blindly advance the tube. Without direct visualization or an order, repositioning could advance the tube into a mainstem bronchus, cause airway trauma, or delay proper airway rescue. The provider or respiratory therapist should direct tube repositioning after assessment.

**Incorrect Action D — Increase Enteral Feeding (index 3)**
Feeding is irrelevant during an acute ventilator emergency. In prone positioning, enteral feeding is typically held or reduced during turning to prevent aspiration.

**Incorrect Action E — Silence the Alarm and Reassess in 30 Minutes (index 4)**
Never silence a ventilator alarm without identifying the cause. The client is rapidly desaturating. Delaying assessment could result in hypoxic cardiac arrest.

**Incorrect Action F — Lower PEEP to Zero (index 5)**
PEEP maintains alveolar recruitment in ARDS. Abrupt removal causes alveolar collapse and further worsens oxygenation. PEEP adjustments require a provider order.

**Correct Parameter A — SpO2, Chest Movement, Bilateral Breath Sounds, and Exhaled Tidal Volume (index 0)**
These parameters directly assess the effectiveness of ventilation and the impact of the airway intervention. Improvement in bilateral breath sounds, symmetric chest rise, increased tidal volume, and rising SpO2 indicate the problem is resolving.

**Correct Parameter B — Endotracheal Tube Position and Response After Airway Intervention (index 1)**
Confirming tube depth at the teeth, bilateral breath sounds, and chest x-ray verification after repositioning ensures the tube is correctly placed. Monitoring response to intervention determines whether further action is needed.

**Incorrect Parameters**
Bowel sounds and stool frequency (index 2), calf circumference (index 3), urinary ketones (index 4), and visual acuity (index 5) are unrelated to this acute airway emergency.

**Prone Positioning Safety**
Turning a ventilated client to prone is a high-risk procedure. The team must protect the airway, vascular access, drains, feeding tubes, eyes, and skin. ETT migration is a known complication. After every turn, verify ETT depth, bilateral breath sounds, and ventilator parameters.`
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
