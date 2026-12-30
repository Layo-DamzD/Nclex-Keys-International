/**
 * Insert RN Standalone Bow-Tie: SVC Syndrome — The Client With Lung Cancer Whose Face Is Suddenly Swollen
 * 
 * Case Study 36 of 50 — Nursing Exam Keys platform
 * Standalone NGN bow-tie question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_SVCSyndrome_Bowtie.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_SVCSyndrome_Bowtie.js --apply       # insert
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

    scenario: `A 63-year-old client with recently diagnosed lung cancer is admitted for worsening shortness of breath. During the morning assessment, the client reports increasing pressure in the head and says, “My face looks swollen today.”

MEDICAL HISTORY
Primary diagnosis: Right-sided lung cancer
Tumor location: Right upper mediastinal/hilar region
Current treatment: Oncology treatment planning underway
Smoking history: 42 pack-years
Chronic conditions: Hypertension
Baseline oxygen: Room air
Anticoagulant therapy: None

NURSES' NOTES — 0800
Client reports increasing dyspnea, facial fullness, and pressure in the head. States symptoms are worse when lying flat or bending forward. Voice sounds slightly hoarse. Nurse notes swelling of the face and neck and prominent veins over the upper chest. Client becomes increasingly anxious when placed supine.

VITAL SIGNS — 0800
Temperature: 36.8°C (98.2°F)
Heart rate: 112/min
Respiratory rate: 26/min
Blood pressure: 138/82 mmHg
SpO2: 90% on room air

RESPIRATORY ASSESSMENT — 0800
Respiratory effort: Increased
Breath sounds: Diminished over right upper lung field
Facial appearance: Edematous; mild cyanotic discoloration
Neck: Edematous with venous distention
Upper extremities: Bilateral swelling, right greater than left
Chest: Dilated superficial veins
Voice: Hoarse
Stridor: Not currently present
Lower extremities: No edema
Mental status: Alert and oriented; reports headache

DIAGNOSTIC RESULTS
CT chest with contrast:
Large right hilar/mediastinal mass producing severe narrowing of the superior vena cava.
Extensive collateral venous vessels are present.
No large pulmonary embolus identified.`,

    questionText: `SVC Syndrome — The Client With Lung Cancer Whose Face Is Suddenly Swollen — Complete the bow-tie by selecting: 1 condition, 2 actions, 2 parameters the nurse should monitor`,

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'SVC Syndrome — The Client With Lung Cancer Whose Face Is Suddenly Swollen — Complete the bow-tie by selecting: 1 condition, 2 actions, 2 parameters the nurse should monitor',

        bowtieCondition: [
          'Superior vena cava syndrome',
          'Acute left-sided heart failure',
          'Tension pneumothorax',
          'Anaphylaxis'
        ],

        bowtieActions: [
          'Elevate the head of the bed and maintain the client in a position that facilitates breathing and venous drainage',
          'Notify the provider/oncology team promptly and prepare for urgent treatment of the underlying obstruction',
          'Place the client flat with the legs elevated',
          'Encourage vigorous ambulation to reduce venous congestion',
          'Apply a tight compression garment around the neck and upper chest',
          'Delay intervention because collateral circulation will completely correct the obstruction'
        ],

        bowtieParameters: [
          'Respiratory effort, SpO2, voice changes, and development of stridor',
          'Mental status, headache severity, and progression of facial/upper-extremity edema',
          'Bowel sounds and abdominal girth',
          'Pedal pulses only',
          'Stool frequency',
          'Visual acuity only'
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

The client has a mediastinal lung tumor compressing the superior vena cava (SVC). The SVC carries venous blood from the head, neck, upper extremities, and upper thorax back toward the right atrium. When that vessel becomes severely obstructed, venous blood cannot return normally, pressure builds upstream, and venous congestion develops in the upper body. That explains this client's highly characteristic pattern.

**Correct Condition — Superior Vena Cava Syndrome (index 0)**

The strongest cues are: Known mediastinal/hilar malignancy, facial and neck swelling, upper-extremity swelling, distended neck and chest veins, head pressure/headache, dyspnea, symptoms worsening while supine, and CT-confirmed severe SVC narrowing. This is superior vena cava syndrome. The CT provides direct evidence of the underlying mechanical obstruction.

**Why Does the Client's Face Swell?**

Normally, upper-body venous blood flows through the SVC into the right atrium. But now the tumor compresses the SVC. Blood encounters resistance, venous pressure rises above the obstruction, fluid moves into surrounding tissues, and the face, neck, and upper extremities become edematous. Collateral vessels may enlarge as the body attempts to create alternative pathways back to the heart. That is why prominent superficial veins can appear over the chest.

**Correct Actions**

**A. Elevate the Head of the Bed (index 0):** The client should be positioned to facilitate breathing and reduce upper-body venous congestion. Elevation of the head can also help reduce symptoms that worsen when the client lies flat. Notice the client's own clue: symptoms become worse when lying flat or bending forward. Positioning is therefore not simply a comfort measure. It addresses the physiology while definitive treatment is arranged.

**B. Promptly Notify the Provider/Oncology Team (index 1):** This is not routine dependent edema. The client has a major central venous obstruction caused by malignancy. The underlying obstruction requires urgent evaluation and treatment based on severity, cause, and oncology plan. Management may involve therapies directed at the tumor or obstruction. The nurse's role includes recognizing the syndrome, supporting oxygenation, positioning appropriately, escalating care, and preparing the client for prescribed diagnostic or therapeutic interventions.

**Incorrect — Place the Client Flat (index 2):** This can worsen symptoms. The client already reports increased head pressure and dyspnea when supine. The nurse should not force a position that aggravates the venous congestion and respiratory discomfort.

**Incorrect — Vigorous Ambulation (index 3):** This does not correct a central mechanical obstruction. The SVC is being compressed by a tumor. Walking harder does not reopen the vessel. The client is also hypoxemic and tachypneic.

**Incorrect — Tight Compression Around the Neck and Chest (index 4):** This is unsafe. The client already has impaired venous drainage from the upper body. External compression could further interfere with venous return and respiratory comfort.

**Incorrect — Wait for Collateral Circulation (index 5):** The presence of collateral veins means the body is attempting to bypass the obstruction. It does not mean the problem has resolved. The client remains symptomatic and has severe SVC narrowing. Collateral circulation is compensation. It is not definitive treatment.

**Incorrect — Condition: Acute Left-Sided Heart Failure (index 1):** Heart failure can cause dyspnea, hypoxemia, and pulmonary congestion. But it does not explain the regional venous pattern nearly as well. This client has face swelling, neck swelling, upper-extremity swelling, and dilated upper-chest veins, but no lower-extremity edema. That distribution should immediately make the nurse ask: Where is venous return being obstructed? The CT then answers the question directly: The SVC.

**Incorrect — Condition: Tension Pneumothorax (index 2):** Tension pneumothorax can cause severe respiratory distress and obstructive shock. But the expected pattern would include marked unilateral reduction or absence of breath sounds, severe acute respiratory compromise, hypotension, and possible tracheal displacement in advanced tension physiology. It does not explain progressive facial and upper-extremity venous congestion.

**Incorrect — Condition: Anaphylaxis (index 3):** Anaphylaxis can cause rapid facial or airway swelling. But the context and physical pattern are different. Anaphylaxis would raise concern for acute allergic manifestations such as urticaria, pruritus, wheezing, stridor, hypotension, or gastrointestinal manifestations. Here, the swelling is associated with venous distention, dilated collateral chest veins, known mediastinal malignancy, and direct CT evidence of SVC compression.

**Correct Parameters**

**A. Respiratory Effort, SpO2, Voice Changes, and Development of Stridor (index 0):** This client currently has dyspnea, hypoxemia, and hoarseness. The nurse must watch carefully for worsening airway or respiratory compromise. A new development such as increasing respiratory distress, progressive hoarseness, stridor, or severe hypoxemia would require immediate escalation. The airway can become a major priority if upper-airway edema or tumor-related compression progresses.

**B. Mental Status, Headache Severity, and Progression of Facial/Upper-Extremity Edema (index 1):** The client already reports a headache and head pressure. Increasing venous pressure involving the head and neck can produce concerning neurologic manifestations. The nurse should monitor for increasing headache, confusion, restlessness, decreased level of consciousness, and worsening facial or upper-body edema. A change in mental status is not something to dismiss as anxiety. It can signal worsening cerebral venous congestion or hypoxemia.

**Incorrect Parameters:** Bowel sounds and abdominal girth (index 2), pedal pulses only (index 3), stool frequency (index 4), and visual acuity only (index 5) do not assess the acute complications of SVC syndrome.

**Closest Distractor: Heart Failure**

Why is it tempting? The client has dyspnea, hypoxemia, edema, and visible venous distention. But look at where the edema is. SVC syndrome produces edema in the face, neck, upper chest, and upper extremities. Systemic venous congestion from heart failure produces dependent lower-extremity edema, possible abdominal congestion, JVD, and weight gain. The distribution tells you where the plumbing problem is.

**Nursing Exam Keys Reasoning**

Ask: What is the REAL problem? Do not stop at “The client has edema.” Ask: Where is the edema? The swelling is concentrated above the heart. Then ask: What vessel drains that territory? The superior vena cava. Now connect the next clue: What could obstruct it? A large mediastinal/hilar malignancy. The CT confirms exactly that.

**Nursing Exam Keys Anatomy Pearl**

Think geographically. The SVC drains the head, neck, arms, and upper thorax. So SVC obstruction produces congestion primarily in the head, neck, arms, and upper thorax. That is why the physical distribution is so useful. You do not need to memorize an isolated list if you understand the anatomy.

**Nursing Exam Keys Priority Trap**

The client's blood pressure is 138/82 mmHg. That does not mean the situation is harmless. SVC syndrome can become dangerous through progressive airway compromise, severe cerebral venous congestion, and worsening respiratory dysfunction. Do not wait for hypotension before recognizing serious deterioration.

**Nursing Exam Keys Final Takeaway**

Follow the chain: Mediastinal lung tumor compresses the SVC, upper-body venous return becomes obstructed, venous pressure rises, facial and neck edema develops, upper-extremity swelling occurs, distended neck/chest veins appear, headache and head pressure worsen, and dyspnea and possible airway compromise follow. When you see lung cancer plus swollen face plus distended upper-chest veins, think SUPERIOR VENA CAVA SYNDROME. Then ask the NCLEX priority question: Is the airway, breathing, or neurologic status beginning to deteriorate? Because that determines how urgently the client is moving from a serious complication toward a life-threatening emergency.`
      }
    ],

    rationale: `**Major Concept**

The client has a mediastinal lung tumor compressing the superior vena cava (SVC). The SVC carries venous blood from the head, neck, upper extremities, and upper thorax back toward the right atrium. When that vessel becomes severely obstructed, venous blood cannot return normally, pressure builds upstream, and venous congestion develops in the upper body. That explains this client's highly characteristic pattern.

**Correct Condition — Superior Vena Cava Syndrome (index 0)**

The strongest cues are: Known mediastinal/hilar malignancy, facial and neck swelling, upper-extremity swelling, distended neck and chest veins, head pressure/headache, dyspnea, symptoms worsening while supine, and CT-confirmed severe SVC narrowing. This is superior vena cava syndrome. The CT provides direct evidence of the underlying mechanical obstruction.

**Why Does the Client's Face Swell?**

Normally, upper-body venous blood flows through the SVC into the right atrium. But now the tumor compresses the SVC. Blood encounters resistance, venous pressure rises above the obstruction, fluid moves into surrounding tissues, and the face, neck, and upper extremities become edematous. Collateral vessels may enlarge as the body attempts to create alternative pathways back to the heart. That is why prominent superficial veins can appear over the chest.

**Correct Actions**

**A. Elevate the Head of the Bed (index 0):** The client should be positioned to facilitate breathing and reduce upper-body venous congestion. Elevation of the head can also help reduce symptoms that worsen when the client lies flat. Notice the client's own clue: symptoms become worse when lying flat or bending forward. Positioning is therefore not simply a comfort measure. It addresses the physiology while definitive treatment is arranged.

**B. Promptly Notify the Provider/Oncology Team (index 1):** This is not routine dependent edema. The client has a major central venous obstruction caused by malignancy. The underlying obstruction requires urgent evaluation and treatment based on severity, cause, and oncology plan. Management may involve therapies directed at the tumor or obstruction. The nurse's role includes recognizing the syndrome, supporting oxygenation, positioning appropriately, escalating care, and preparing the client for prescribed diagnostic or therapeutic interventions.

**Incorrect — Place the Client Flat (index 2):** This can worsen symptoms. The client already reports increased head pressure and dyspnea when supine. The nurse should not force a position that aggravates the venous congestion and respiratory discomfort.

**Incorrect — Vigorous Ambulation (index 3):** This does not correct a central mechanical obstruction. The SVC is being compressed by a tumor. Walking harder does not reopen the vessel. The client is also hypoxemic and tachypneic.

**Incorrect — Tight Compression Around the Neck and Chest (index 4):** This is unsafe. The client already has impaired venous drainage from the upper body. External compression could further interfere with venous return and respiratory comfort.

**Incorrect — Wait for Collateral Circulation (index 5):** The presence of collateral veins means the body is attempting to bypass the obstruction. It does not mean the problem has resolved. The client remains symptomatic and has severe SVC narrowing. Collateral circulation is compensation. It is not definitive treatment.

**Incorrect — Condition: Acute Left-Sided Heart Failure (index 1):** Heart failure can cause dyspnea, hypoxemia, and pulmonary congestion. But it does not explain the regional venous pattern nearly as well. This client has face swelling, neck swelling, upper-extremity swelling, and dilated upper-chest veins, but no lower-extremity edema. That distribution should immediately make the nurse ask: Where is venous return being obstructed? The CT then answers the question directly: The SVC.

**Incorrect — Condition: Tension Pneumothorax (index 2):** Tension pneumothorax can cause severe respiratory distress and obstructive shock. But the expected pattern would include marked unilateral reduction or absence of breath sounds, severe acute respiratory compromise, hypotension, and possible tracheal displacement in advanced tension physiology. It does not explain progressive facial and upper-extremity venous congestion.

**Incorrect — Condition: Anaphylaxis (index 3):** Anaphylaxis can cause rapid facial or airway swelling. But the context and physical pattern are different. Anaphylaxis would raise concern for acute allergic manifestations such as urticaria, pruritus, wheezing, stridor, hypotension, or gastrointestinal manifestations. Here, the swelling is associated with venous distention, dilated collateral chest veins, known mediastinal malignancy, and direct CT evidence of SVC compression.

**Correct Parameters**

**A. Respiratory Effort, SpO2, Voice Changes, and Development of Stridor (index 0):** This client currently has dyspnea, hypoxemia, and hoarseness. The nurse must watch carefully for worsening airway or respiratory compromise. A new development such as increasing respiratory distress, progressive hoarseness, stridor, or severe hypoxemia would require immediate escalation. The airway can become a major priority if upper-airway edema or tumor-related compression progresses.

**B. Mental Status, Headache Severity, and Progression of Facial/Upper-Extremity Edema (index 1):** The client already reports a headache and head pressure. Increasing venous pressure involving the head and neck can produce concerning neurologic manifestations. The nurse should monitor for increasing headache, confusion, restlessness, decreased level of consciousness, and worsening facial or upper-body edema. A change in mental status is not something to dismiss as anxiety. It can signal worsening cerebral venous congestion or hypoxemia.

**Incorrect Parameters:** Bowel sounds and abdominal girth (index 2), pedal pulses only (index 3), stool frequency (index 4), and visual acuity only (index 5) do not assess the acute complications of SVC syndrome.

**Closest Distractor: Heart Failure**

Why is it tempting? The client has dyspnea, hypoxemia, edema, and visible venous distention. But look at where the edema is. SVC syndrome produces edema in the face, neck, upper chest, and upper extremities. Systemic venous congestion from heart failure produces dependent lower-extremity edema, possible abdominal congestion, JVD, and weight gain. The distribution tells you where the plumbing problem is.

**Nursing Exam Keys Reasoning**

Ask: What is the REAL problem? Do not stop at “The client has edema.” Ask: Where is the edema? The swelling is concentrated above the heart. Then ask: What vessel drains that territory? The superior vena cava. Now connect the next clue: What could obstruct it? A large mediastinal/hilar malignancy. The CT confirms exactly that.

**Nursing Exam Keys Anatomy Pearl**

Think geographically. The SVC drains the head, neck, arms, and upper thorax. So SVC obstruction produces congestion primarily in the head, neck, arms, and upper thorax. That is why the physical distribution is so useful. You do not need to memorize an isolated list if you understand the anatomy.

**Nursing Exam Keys Priority Trap**

The client's blood pressure is 138/82 mmHg. That does not mean the situation is harmless. SVC syndrome can become dangerous through progressive airway compromise, severe cerebral venous congestion, and worsening respiratory dysfunction. Do not wait for hypotension before recognizing serious deterioration.

**Nursing Exam Keys Final Takeaway**

Follow the chain: Mediastinal lung tumor compresses the SVC, upper-body venous return becomes obstructed, venous pressure rises, facial and neck edema develops, upper-extremity swelling occurs, distended neck/chest veins appear, headache and head pressure worsen, and dyspnea and possible airway compromise follow. When you see lung cancer plus swollen face plus distended upper-chest veins, think SUPERIOR VENA CAVA SYNDROME. Then ask the NCLEX priority question: Is the airway, breathing, or neurologic status beginning to deteriorate? Because that determines how urgently the client is moving from a serious complication toward a life-threatening emergency.`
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
