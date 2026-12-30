/**
 * Insert RN Standalone Cloze Drop-Down: Myasthenic Crisis / Respiratory Failure
 * 
 * Case 30 of 50 — Nursing Exam Keys platform
 * Standalone NGN cloze-dropdown question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_MyasthenicCrisis_Cloze.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_MyasthenicCrisis_Cloze.js --apply       # insert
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

    scenario: `A client with myasthenia gravis is admitted with a suspected lower respiratory infection. No chronic lung disease. History of a previous myasthenic crisis 2 years ago requiring mechanical ventilation. Baseline: independent, speaks and swallows normally. No drug allergies.

Medication Administration Record: Pyridostigmine prescribed. Prednisone prescribed. IV antimicrobial prescribed. Supplemental O2 initiated. No sedatives ordered.

Nurses Notes:
1800 — Awake and oriented. Increasing generalized weakness. Speech clear initially but softer after prolonged conversation.
1930 — Unable to finish longer sentences without pausing. Voice progressively weaker while speaking. Cough weak. Difficulty clearing oral secretions, requires suctioning. When asked to count aloud after one full inspiration, reaches only "six" before needing another breath.

Vital Signs:
1800: T 38.4 °C | HR 106 bpm | RR 22/min | BP 132/78 mmHg | SpO2 93% on room air
1930: T 38.2 °C | HR 114 bpm | RR 28/min | BP 136/80 mmHg | SpO2 96% with supplemental O2

Respiratory Assessment 1930: Rapid, increasingly shallow breathing. Short phrases only. Voice weakens with continued use. Weak cough. Impaired secretion clearance. Coughs with oral secretions (swallowing difficulty). Increasing accessory muscle use. Scattered coarse sounds, no diffuse wheezing. Alert but anxious.

Labs: WBC 16,800/μL | K 4.1 mEq/L | Na 138 mEq/L | Glucose 126 mg/dL | Cr 0.9 mg/dL.`,

    questionText: 'The Client With Myasthenia Gravis Who Can No Longer Count to Ten — Complete the sentences by selecting the most appropriate options for each blank.',

    clozeTemplate: "The client's findings are most concerning for {{blank1}}. The immediate physiologic threat is {{blank2}}. The nurse should prioritize {{blank3}}. The finding that should not falsely reassure the nurse is {{blank4}}.",

    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'myasthenic crisis',
          'cholinergic excess',
          'isolated bacterial pneumonia without neuromuscular deterioration'
        ],
        correctAnswer: 'myasthenic crisis'
      },
      {
        key: 'blank2',
        options: [
          'progressive respiratory muscle weakness with impaired airway protection',
          'excessive pulmonary capillary hydrostatic pressure',
          'acute pulmonary arterial obstruction'
        ],
        correctAnswer: 'progressive respiratory muscle weakness with impaired airway protection'
      },
      {
        key: 'blank3',
        options: [
          'urgent respiratory/critical-care escalation with preparation for ventilatory support',
          'increasing oral fluids and encouraging ambulation',
          'waiting for SpO2 to fall despite oxygen before escalating care'
        ],
        correctAnswer: 'urgent respiratory/critical-care escalation with preparation for ventilatory support'
      },
      {
        key: 'blank4',
        options: [
          'SpO2 96% while receiving supplemental oxygen',
          'weak cough with impaired secretion clearance',
          'progressively shorter speaking phrases'
        ],
        correctAnswer: 'SpO2 96% while receiving supplemental oxygen'
      }
    ],

    correctAnswer: {
      blank1: 'myasthenic crisis',
      blank2: 'progressive respiratory muscle weakness with impaired airway protection',
      blank3: 'urgent respiratory/critical-care escalation with preparation for ventilatory support',
      blank4: 'SpO2 96% while receiving supplemental oxygen'
    },

    options: [],

    rationale: `NURSING EXAM KEYS REASONING

**Major Concept**: Infection triggers myasthenia gravis exacerbation → neuromuscular transmission fails → respiratory and bulbar muscles weaken → ventilation and airway protection threatened simultaneously.

**Blank 1: Myasthenic Crisis**

Myasthenic crisis is a severe MG exacerbation with respiratory muscle weakness that threatens or causes respiratory failure. This client's deterioration follows the classic pattern: previously independent with myasthenia gravis → infection develops → weakness progressively worsens → voice fatigues with continued use → speech shortens from sentences to phrases → cough becomes mechanically weak → unable to clear oral secretions → swallowing deteriorates → breathing becomes rapid and shallow with increasing accessory muscle use.

The hallmark is **fatigable weakness that worsens with use**. This client's voice was clear initially but became softer with prolonged conversation. By 1930, they could not finish longer sentences, and counting to six exhausted their respiratory reserve. This is not a static weakness — it is a progressive, use-dependent failure of neuromuscular transmission, which is the signature of myasthenic crisis.

**Cholinergic excess** (cholinergic crisis) can also produce weakness, but it is characterized by muscarinic findings: excessive salivation, lacrimation, diarrhea, abdominal cramping, bradycardia, and miosis. This client has none of these. The trigger is infection (a known MG exacerbation precipitant), and the pattern is purely fatigable weakness with bulbar dysfunction — all favoring myasthenic crisis.

**Isolated bacterial pneumonia** is supported by fever (T 38.4 °C), elevated WBC (16,800), and respiratory symptoms. However, pneumonia alone does not explain the progressive fatigable weakness, the fading voice, the inability to count past six on one breath, the mechanically weak cough, or the deterioration in swallowing. The infection is the trigger, not the primary problem.

**Blank 2: Progressive Respiratory Muscle Weakness with Impaired Airway Protection**

This client faces two simultaneous threats: **ventilatory failure** (diaphragm and accessory muscles too weak to sustain adequate tidal volume) AND **airway protection failure** (bulbar weakness impairs swallowing, coughing, and secretion clearance). Both are consequences of the same underlying process — neuromuscular transmission failure at the nicotinic receptors of respiratory and bulbar muscles.

The respiratory assessment captures both threats: rapid shallow breathing and accessory muscle use signal ventilatory compromise, while the weak cough, pooled oral secretions, and coughing with swallowing signal airway protection failure. The client is at risk of both hypoxic respiratory failure and aspiration simultaneously.

**Excessive pulmonary capillary hydrostatic pressure** describes cardiogenic pulmonary edema, for which there is no evidence (no crackles, no JVD, no fluid overload). **Acute pulmonary arterial obstruction** describes pulmonary embolism, which presents with abrupt onset, pleuritic pain, and clear lung fields — a completely different clinical picture.

**Blank 3: Urgent Respiratory/Critical-Care Escalation with Preparation for Ventilatory Support**

The nurse must recognize that this client is deteriorating toward respiratory failure and act before the crisis becomes irreversible. Escalation includes: notifying the provider immediately, preparing for ABG analysis, ensuring intubation equipment is at the bedside, and arranging transfer to a monitored or critical-care setting where ventilatory support is immediately available. Myasthenic crisis often requires intubation and mechanical ventilation — this client's history of a prior crisis requiring ventilation makes this even more urgent.

**Increasing oral fluids and encouraging ambulation** is dangerous. The client has impaired swallowing and worsening weakness — oral fluids create aspiration risk, and ambulation increases oxygen demand that weakened respiratory muscles cannot meet.

**Waiting for SpO2 to fall despite oxygen before escalating care** is the most dangerous distractor. This client has clear clinical signs of deteriorating respiratory function (progressively shorter speech, weak cough, accessory muscle use) despite a "reassuring" SpO2 of 96% on supplemental O2. Waiting for the monitor to confirm what the bedside assessment already reveals can be fatal.

**Blank 4: SpO2 96% While Receiving Supplemental Oxygen**

This is the **biggest trap** in the scenario. Supplemental oxygen improves SpO2 but does **not** restore neuromuscular strength. The client's respiratory muscles continue to weaken regardless of FiO2. CO2 retention can develop before SpO2 signals severity, especially when the client's breathing is shallow and accessory muscles are failing. A normal-appearing SpO2 on oxygen can create a false sense of security while the client quietly approaches ventilatory failure.

The nurse must assess the **client**, not just the monitor. Progressive weakness, fatigable speech, impaired secretion clearance, and increasing work of breathing are bedside findings that indicate impending respiratory failure regardless of the pulse oximetry reading.

**Assessment Pearl**: Speech assessment reveals respiratory reserve. A person with normal respiratory function can speak in full sentences with minimal effort. As ventilatory reserve declines, speech shortens: full sentences → short phrases → single words → unable to speak. This client went from clear speech at 1800 to being unable to count past six at 1930 — a rapid, measurable decline in respiratory reserve. However, speech alone is insufficient — it must be combined with cough effectiveness, secretion clearance, bulbar function, mental status, and ABG trends to form a complete clinical picture.`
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
