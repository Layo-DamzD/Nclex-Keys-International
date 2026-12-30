/**
 * Insert RN Standalone Cloze Drop-Down: Pulmonary Embolism
 * 
 * Case Study 9 of 50 — Nursing Exam Keys platform
 * Standalone NGN cloze-dropdown question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PE_Cloze.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PE_Cloze.js --apply       # insert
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
    type: 'cloze-dropdown',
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

    questionText: 'Complete the following statements by selecting the most appropriate option for each blank.',

    clozeTemplate: "The client's sudden respiratory deterioration is most consistent with {{blank1}}. The arterial blood gas demonstrates {{blank2}}. The physiologic process primarily responsible for the client's hypoxemia is {{blank3}}. The nurse's priority is to {{blank4}}.",

    clozeBlanks: [
      {
        key: 'blank1',
        options: ['pulmonary embolism', 'postoperative atelectasis', 'acute bronchospasm'],
        correctAnswer: 'pulmonary embolism'
      },
      {
        key: 'blank2',
        options: ['acute respiratory alkalosis with hypoxemia', 'acute respiratory acidosis with hypoxemia', 'metabolic alkalosis with respiratory compensation'],
        correctAnswer: 'acute respiratory alkalosis with hypoxemia'
      },
      {
        key: 'blank3',
        options: [
          'ventilation-perfusion mismatch caused by obstructed pulmonary blood flow',
          'generalized alveolar hypoventilation caused by respiratory muscle fatigue',
          'excessive diffusion of carbon dioxide across the alveolar membrane'
        ],
        correctAnswer: 'ventilation-perfusion mismatch caused by obstructed pulmonary blood flow'
      },
      {
        key: 'blank4',
        options: [
          'support oxygenation and immediately escalate care for suspected pulmonary embolism',
          'encourage ambulation to mobilize the suspected venous thrombus',
          'administer an oral bronchodilator and reassess in 30 minutes'
        ],
        correctAnswer: 'support oxygenation and immediately escalate care for suspected pulmonary embolism'
      }
    ],

    correctAnswer: {
      blank1: 'pulmonary embolism',
      blank2: 'acute respiratory alkalosis with hypoxemia',
      blank3: 'ventilation-perfusion mismatch caused by obstructed pulmonary blood flow',
      blank4: 'support oxygenation and immediately escalate care for suspected pulmonary embolism'
    },

    options: [],

    rationale: `NURSING EXAM KEYS REASONING

Major Concept: Recognizing pulmonary embolism in a postoperative client by synthesizing risk factors, clinical presentation, and ABG interpretation — and understanding why clear lung sounds do not rule out life-threatening hypoxemia.

This question tests the nurse's ability to connect individual postoperative findings that, in isolation, are common and easily dismissed, into a cohesive clinical picture of pulmonary embolism. The difficulty lies not in knowing what PE is, but in recognizing it when the findings mimic routine postoperative complaints.

Blank 1: Pulmonary Embolism

Each individual finding can be dismissed as a common postoperative problem. Incisional pain, tachycardia, mild tachypnea, and anxiety are expected after orthopedic surgery. This is the central trap — the nurse must recognize the pattern, not rely on any single finding.

The risk factors are overwhelming. This client has every element of Virchow's triad for venous thrombus formation: venous stasis from prolonged immobility (repeatedly declined ambulation, remained in bed), endothelial injury from the femoral fracture and surgical repair, and hypercoagulability from the postoperative inflammatory state. Pharmacologic VTE prophylaxis was held due to persistent surgical site drainage, removing the primary defense against clot propagation. Sequential compression devices (SCDs) provide only mechanical prophylaxis while the client is in bed and were presumably removed or ineffective when the client sat at the edge of the bed.

The sudden onset is the major clinical clue. Postoperative atelectasis develops gradually. Bronchospasm has audible wheezing. Pulmonary embolism strikes abruptly — the client was sitting at the bedside, then suddenly could not breathe and gripped the bedrail. This abrupt transition from stable to critically dyspneic is characteristic of PE, where a fragment of venous thrombus dislodges, travels through the right heart, and lodges in the pulmonary arterial circulation.

The left calf is slightly larger than the right and tender deep in the calf — the client dismissed this as related to the surgery, but deep calf tenderness with unilateral swelling is a classic presentation of deep vein thrombosis (DVT). A DVT in the left leg is the source of the embolus. The nurse who noticed and dismissed this finding missed the key to the entire diagnosis.

Pleuritic chest pain (sharp, worse with inspiration) further supports PE. The embolus causes pulmonary infarction of lung tissue adjacent to the pleura, creating inflammation that produces pleuritic pain. This distinguishes PE from most other postoperative respiratory complications.

Blank 2: Acute Respiratory Alkalosis with Hypoxemia

ABG interpretation must be systematic. Step 1: pH 7.48 is alkalemic (above 7.45). Step 2: PaCO2 30 mmHg is low (below 35-45 mmHg normal). A low PaCO2 in an alkalemic direction indicates a respiratory process. Step 3: HCO3 22 mEq/L is normal (22-26 mEq/L). Because the bicarbonate has not yet had time to compensate, this is an acute process. Step 4: PaO2 58 mmHg is severely hypoxemic (below 60 mmHg indicates significant hypoxemia; normal is 80-100 mmHg).

Putting it together: acute respiratory alkalosis (low PaCO2 driving pH up, with no metabolic compensation yet) with hypoxemia (low PaO2). The ABG shows both hypoxemia and hyperventilation simultaneously, which is the classic ABG pattern of pulmonary embolism.

Why does PE cause respiratory alkalosis rather than acidosis? The hypoxemia from the embolus stimulates peripheral chemoreceptors, triggering tachypnea. The client hyperventilates (RR 32) and blows off excessive CO2, driving PaCO2 down. The result is low PaO2 and low PaCO2 at the same time — a pattern the NCLEX frequently tests. The body is attempting to compensate for the hypoxemia by breathing faster, but because the problem is perfusion (blocked blood flow to alveoli), no amount of increased ventilation can fix the underlying issue.

The distractor "acute respiratory acidosis with hypoxemia" would require a high PaCO2, which is the opposite of what is seen here. The distractor "metabolic alkalosis with respiratory compensation" would require an elevated HCO3 as the primary disturbance, which is not present.

Blank 3: Ventilation-Perfusion Mismatch Caused by Obstructed Pulmonary Blood Flow

This is the core pathophysiology of pulmonary embolism. The embolus physically obstructs blood flow through one or more pulmonary arteries. Downstream alveoli continue to be ventilated (the airways are open — breath sounds are clear), but they receive no blood flow. This creates areas of high ventilation with no perfusion — increased dead space. The ventilated but unperfused alveoli cannot participate in gas exchange, and the blood returning from the body bypasses these alveoli, remaining unoxygenated. This is the definition of ventilation-perfusion (V/Q) mismatch.

This directly explains why breath sounds are clear bilaterally despite an SpO2 of 86% and a PaO2 of 58 mmHg. The airways are open. Air is moving in and out. The problem is not airflow — it is blood flow. This is a subtle but critically important clinical distinction. Clear lung sounds indicate that the airway is patent and ventilation is occurring. They do not indicate that perfusion is intact. A nurse who dismisses severe hypoxemia because the lungs sound clear has made a dangerous clinical error.

The distractor "generalized alveolar hypoventilation caused by respiratory muscle fatigue" would produce a high PaCO2 (the client would be retaining CO2 from inadequate breathing). This client has a low PaCO2, proving that ventilation is actually increased, not decreased. The distractor "excessive diffusion of carbon dioxide across the alveolar membrane" describes a physiologic process that would not cause hypoxemia and is not a recognized pathophysiologic mechanism for respiratory deterioration.

Blank 4: Support Oxygenation and Immediately Escalate Care for Suspected Pulmonary Embolism

The nurse's priority is to stabilize oxygenation and escalate immediately. Supplemental O2 has already been initiated, and the nurse must ensure it is delivering the maximum appropriate concentration, keep the client on bed rest, prepare for potential anticoagulation (the provider will need to order heparin), and notify the provider urgently. PE can deteriorate rapidly to hemodynamic collapse, cardiac arrest, or massive PE — this is not a situation where the nurse waits to reassess.

The distractor "encourage ambulation to mobilize the suspected venous thrombus" is dangerous. Once a PE is suspected in a symptomatic, hypoxemic client, ambulation can dislodge additional thrombus fragments and worsen the embolism. Ambulation is a prevention strategy, not a treatment for active PE. The distractor "administer an oral bronchodilator and reassess in 30 minutes" is wrong for multiple reasons: there is no wheezing or bronchospasm to treat (breath sounds are clear), oral bronchodilators are not the correct route for acute respiratory distress, and waiting 30 minutes to reassess a client with an SpO2 of 86%, PaO2 of 58, and suspected PE could be fatal.

Closest Distractor Analysis:

The most dangerous distractor across all four blanks is "postoperative atelectasis" (blank 1). Postoperative atelectasis is extremely common after orthopedic surgery, produces tachycardia and tachypnea, and is a familiar diagnosis for nurses. However, it cannot explain the sudden onset (atelectasis develops insidiously), the pleuritic chest pain (atelectasis does not typically cause pleuritic pain), the HR of 126 (disproportionate to atelectasis), the clear lung sounds (atelectasis often produces diminished sounds in affected areas), or the calf findings (DVT is the source of the embolus, not a finding associated with atelectasis). The NCLEX is specifically testing whether the nurse can differentiate a common, benign postoperative finding from a life-threatening emergency when the presentations share overlapping features.

The most dangerous sentence in the entire scenario is the client's statement about the calf: "I thought that was just from the surgery." This reflects a common clinical pitfall — both clients and nurses attribute leg findings to the surgery or injury itself, delaying recognition of DVT and allowing progression to PE.

Do not dismiss severe hypoxemia because the lungs sound clear. Auscultation tells you about airflow. It does not tell you whether pulmonary blood flow is intact.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Cloze Blanks: ${questionData.clozeBlanks.length}`);
  questionData.clozeBlanks.forEach((b, i) => {
    console.log(`  ${b.key}: ${b.correctAnswer} (from ${b.options.length} options)`);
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
