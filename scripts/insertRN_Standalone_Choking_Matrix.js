/**
 * Insert RN Standalone Matrix: Case 27 — Choking / Airway Foreign-Body Obstruction
 * 
 * Case 27 of 50 — Nursing Exam Keys platform
 * Standalone NGN matrix question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Choking_Matrix.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Choking_Matrix.js --apply       # insert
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

    scenario: `Medical History: Ischemic stroke 8 days ago. Mild left facial weakness, impaired swallowing. HTN, atrial fibrillation. Alert, follows commands. Requires assistance with mobility.

Diet/Swallowing Plan: Soft bite-sized food, thickened liquids, upright for meals, supervision, small bites, slow rate, monitor for aspiration.

Nurses Notes: 1810 \u2014 Seated upright eating with supervision, coughs immediately after placing meat in mouth. 1812 \u2014 Cough becomes weak then stops. Grasps throat with both hands. Unable to speak. Mouth open with repeated attempts to inhale. Panicked. Bluish discoloration around lips.

Vitals: 1810: HR 82, RR 18, BP 132/74, SpO2 96% \u2192 1812: HR 118, ineffective respiratory attempts, BP 146/82, SpO2 84%.

Respiratory Assessment 1812: Unable to speak, cough ineffective/absent, air movement minimal to absent, chest movement ineffective, no wheezing, no effective stridor, awake but increasingly distressed, perioral cyanosis.`,

    questionText: `An older adult who had an ischemic stroke 8 days ago is eating dinner under supervision. The client suddenly grasps their throat with both hands, is unable to speak, and has minimal air movement with perioral cyanosis. SpO2 has dropped from 96% to 84%. The cough that initially followed placing food in the mouth has become weak and then stopped entirely.

For each action, indicate whether it is Appropriate or Inappropriate for this client's current condition.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Appropriate',
      'Inappropriate'
    ],

    matrixRows: [
      {
        rowText: 'Recognize the findings as severe complete or near-complete airway obstruction',
        correctColumns: [0]
      },
      {
        rowText: 'Activate emergency assistance while immediately initiating age-appropriate choking intervention',
        correctColumns: [0]
      },
      {
        rowText: 'Perform abdominal thrusts for a conscious adult when appropriate',
        correctColumns: [0]
      },
      {
        rowText: 'Encourage the client to drink water to wash the food down',
        correctColumns: [1]
      },
      {
        rowText: 'Perform a blind finger sweep of the mouth',
        correctColumns: [1]
      },
      {
        rowText: 'Continue interventions until the object is expelled or the client becomes unresponsive',
        correctColumns: [0]
      },
      {
        rowText: 'If the client becomes unresponsive, begin the appropriate resuscitation sequence',
        correctColumns: [0]
      },
      {
        rowText: 'After the obstruction is relieved, continue respiratory assessment and evaluate for complications',
        correctColumns: [0]
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

**Major Concept**
Client progressed from effective coughing \u2192 weak cough \u2192 silent \u2192 unable to speak \u2192 minimal air movement \u2192 cyanosis. The critical NCLEX concept: do not mistake silence for improvement. Less noise may mean less airflow, not less obstruction.

**Recognize the findings as severe complete or near-complete airway obstruction \u2192 Appropriate**
The universal choking sign (grasping the throat), inability to speak, ineffective or absent cough, minimal-to-absent air movement, and perioral cyanosis are classic indicators of severe or complete airway obstruction. The client has progressed through the spectrum: an initial effective cough weakened and stopped, signaling worsening obstruction. The nurse must immediately identify this as a life-threatening emergency.

**Activate emergency assistance while immediately initiating age-appropriate choking intervention \u2192 Appropriate**
Time-critical. The nurse activates emergency assistance (call for help, code team if available) and simultaneously begins choking intervention. These are not sequential \u2014 waiting for help to arrive before acting wastes critical seconds. The nurse asks the client \u201cAre you choking?\u201d and, upon confirmation, begins intervention immediately.

**Perform abdominal thrusts for a conscious adult when appropriate \u2192 Appropriate**
Abdominal thrusts (Heimlich maneuver) are the first-line intervention for a conscious adult with severe airway obstruction. For older adults, the same technique applies unless specific contraindications exist (e.g., advanced pregnancy, recent abdominal surgery). The nurse stands behind the client, places a fist just above the navel, and delivers quick inward and upward thrusts until the object is expelled or the client becomes unresponsive.

**Encourage the client to drink water to wash the food down \u2192 Inappropriate**
The airway is obstructed. Introducing water risks aspiration into the lungs around the obstructing object and provides no therapeutic benefit for a mechanical obstruction. This action wastes time and delays life-saving intervention. Water cannot dislodge an impacted foreign body in a severely obstructed airway.

**Perform a blind finger sweep of the mouth \u2192 Inappropriate**
Blind finger sweeps are contraindicated because they can push the object deeper into the airway, worsening the obstruction. A finger sweep is only appropriate if the object is visibly accessible in the mouth. No visible object means no blind sweep. This is a well-established BLS safety principle.

**Continue interventions until the object is expelled or the client becomes unresponsive \u2192 Appropriate**
The nurse does not stop after a set number of thrusts. Abdominal thrusts continue until the obstruction is relieved (object expelled, client can breathe/speak) or until the client loses consciousness, at which point the resuscitation sequence begins. Prematurely stopping interventions leaves the client with an unresolved, life-threatening obstruction.

**If the client becomes unresponsive, begin the appropriate resuscitation sequence \u2192 Appropriate**
When a choking client becomes unresponsive, the algorithm transitions: lower the client to a supine position, activate emergency response (if not already done), begin CPR starting with chest compressions. Each time the airway is opened for rescue breaths, the nurse looks for the object and removes it only if visible. This is the AHA BLS algorithm for an unresponsive choking victim.

**After the obstruction is relieved, continue respiratory assessment and evaluate for complications \u2192 Appropriate**
Even after the object is expelled, the client is at risk for aspiration pneumonia, airway edema, recurrent obstruction, and hypoxic injury. SpO2, breath sounds, vital signs, and mental status must be reassessed continuously. Given this client\'s post-stroke dysphagia, the swallowing safety plan must be reassessed before any further oral intake.

**Closest Distractor Analysis**
"Encourage the client to cough" is the most dangerous distractor not listed. It would be appropriate when the cough is strong and effective \u2014 but this client has progressed past that point. The intervention must change when the client\u2019s condition changes. NCLEX tests the nurse\u2019s ability to recognize that a previously appropriate action becomes inappropriate as the clinical picture evolves.

**Silence Trap**
Same principle as stridor becoming quieter in upper-airway obstruction, or wheezing disappearing in severe asthma. As obstruction worsens, air movement decreases and the sounds associated with partial obstruction diminish. Silence in this context is not improvement \u2014 it is a sign that airflow has nearly or completely stopped.

**Post-Stroke Connection**
Dysphagia is a known stroke complication, particularly with left facial weakness. After this choking event, swallowing safety must be fully reassessed (possibly with a formal swallowing evaluation) before oral intake resumes. The original diet/swallowing plan was insufficient to prevent this event.`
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
