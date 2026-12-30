/**
 * Insert RN Standalone Drag-Drop (Ordered Response): Chest Tube Drainage — Impaired Drainage
 * 
 * Case Study 14 of 50 — Nursing Exam Keys platform
 * Standalone NGN drag-drop / ordered response question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ChestTube_DragDrop.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ChestTube_DragDrop.js --apply       # insert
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
    type: 'drag-drop',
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

    questionText: `A 71-year-old client is recovering in the cardiothoracic step-down unit following a right upper lobectomy for non-small cell lung cancer. The client's medical history includes hypertension, emphysema, and a 45-pack-year smoking history. A right pleural chest tube is connected to a closed drainage system with prescribed suction. During handoff at 0700, the night nurse reports that the client has remained hemodynamically stable. Overnight chest-tube drainage totaled 210 mL of serosanguineous fluid. Tidaling was observed in the water-seal chamber. Intermittent bubbling occurred when the client coughed but stopped afterward. At 0830, the nurse assists the client into a chair and administers prescribed analgesia. The client performs coughing and deep-breathing exercises with assistance. At 0910, the client tells the nurse, "My chest suddenly feels tighter. I can't seem to get a deep breath." The nurse notices that the client has become restless. The pulse oximetry alarm sounds.

CURRENT ASSESSMENT:
Temperature: 37.1\u00B0C (98.8\u00B0F)
Heart rate: 118/min
Respiratory rate: 30/min
Blood pressure: 136/78 mmHg
SpO2: 88% on prescribed oxygen; previously 95%
The client has increased work of breathing. Right-sided breath sounds are markedly diminished compared with the previous assessment. The chest tube remains secured at the insertion site. The occlusive dressing is intact. No obvious subcutaneous emphysema is present. The nurse examines the drainage system. Chest-tube drainage, previously averaging approximately 25 to 35 mL/hr, has abruptly stopped. Tidaling is no longer visible in the water-seal chamber. No bubbling is present. The tubing is looped beneath the client's chair. A dependent portion of the tubing contains a visible column of dark fluid. The tubing is not disconnected. The drainage unit remains upright and below chest level.

The nurse suspects impaired chest-tube drainage. Place the nursing actions in the order they should be performed.`,

    options: [
      'A. Reassess the client\'s respiratory status, oxygen saturation, and chest-tube function after correcting the tubing problem.',
      'B. Inspect the entire chest-tube system from the client\'s chest to the drainage unit for kinking, compression, dependent loops, or disconnection.',
      'C. Notify the provider promptly if drainage and respiratory status do not improve or if the client continues to deteriorate.',
      'D. Maintain prescribed oxygen and position the client to support ventilation while performing an immediate respiratory assessment.',
      'E. Straighten the dependent tubing and remove the obstruction to gravity drainage without aggressively stripping the tube.',
      'F. Prepare for urgent escalation if the client develops severe hypoxemia, hemodynamic instability, or findings suggesting a rapidly expanding pneumothorax.'
    ],

    correctAnswer: 'Maintain prescribed oxygen and position the client to support ventilation while performing an immediate respiratory assessment.|Inspect the entire chest-tube system from the client\'s chest to the drainage unit for kinking, compression, dependent loops, or disconnection.|Straighten the dependent tubing and remove the obstruction to gravity drainage without aggressively stripping the tube.|Reassess the client\'s respiratory status, oxygen saturation, and chest-tube function after correcting the tubing problem.|Notify the provider promptly if drainage and respiratory status do not improve or if the client continues to deteriorate.|Prepare for urgent escalation if the client develops severe hypoxemia, hemodynamic instability, or findings suggesting a rapidly expanding pneumothorax.',

    rationale: `NURSING EXAM KEYS REASONING

Major Concept: A sudden cessation of chest-tube drainage is not automatically reassuring. It can mean that the pleural problem has resolved and there is simply nothing left to drain. But it can also mean that the drainage pathway has become obstructed. The nurse must interpret the drainage change in relation to the client's clinical condition. This client simultaneously develops: Sudden dyspnea, Restlessness, Increasing respiratory effort, SpO2 decrease from 95% to 88%, Markedly diminished right-sided breath sounds, Abrupt cessation of previously active drainage, Loss of tidaling, A dependent tubing loop containing fluid. That combination strongly suggests impaired chest-tube function rather than normal resolution.

Correct Priority Sequence:

1st (D) \u2014 Maintain Oxygen, Optimize Positioning, and Assess Respiratory Status: The first priority is the client, not the drainage system. The client is acutely dyspneic and hypoxemic. The nurse should immediately assess airway patency, respiratory rate and pattern, work of breathing, breath sounds, chest expansion, SpO2, level of consciousness, and hemodynamic status. Supplemental oxygen should be maintained or adjusted while the cause of deterioration is investigated. An important NCLEX principle: Never become so focused on equipment that you stop assessing the person attached to it.

2nd (B) \u2014 Inspect the Entire Chest-Tube System: Once immediate respiratory support and assessment are underway, the nurse should rapidly inspect the system from the client toward the drainage device. Look for kinks, compression, dependent loops, clots, loose connections, disconnection, tube position, and drainage-unit position. In this case, the tube is looped beneath the chair and a dependent segment contains fluid \u2014 a correctable explanation for impaired drainage.

3rd (E) \u2014 Straighten the Dependent Tubing: The nurse should remove dependent loops and ensure that the tubing travels as directly as possible from the client's chest toward the drainage unit. The drainage system should remain below chest level to promote gravity drainage. The nurse should NOT aggressively strip the chest tube. Forceful stripping can create substantial negative intrathoracic pressure and may injure tissue. The important distinction is: correct the external mechanical obstruction; do not perform aggressive tube manipulation merely because drainage has stopped.

4th (A) \u2014 Reassess the Client and Drainage System: Intervention is incomplete until the nurse evaluates the response. After correcting the dependent loop, reassess SpO2, respiratory rate, work of breathing, breath sounds, chest expansion, pain, mental status, drainage, and water-seal activity. If drainage resumes and the client's respiratory status improves, the mechanical problem was likely contributing significantly. Context determines meaning: loss of tidaling accompanied by acute respiratory deterioration and abrupt cessation of drainage suggests obstruction rather than normal resolution.

5th (C) \u2014 Notify the Provider if Problem Does Not Resolve: If correcting the obvious tubing problem does not restore function or the client remains dyspneic and hypoxemic, further evaluation is required. Possible causes include intraluminal clot, tube malposition, tube obstruction, recurrent or enlarging pneumothorax, retained pleural fluid, postoperative bleeding complications, or other acute pulmonary pathology.

6th (F) \u2014 Prepare for Urgent Escalation if Severe Deterioration Develops: This action is placed last because it is conditional on continued or worsening deterioration. If at any point the client develops rapidly worsening hypoxemia, profound hypotension, severe respiratory distress, altered consciousness, marked unilateral loss of breath sounds, jugular venous distention, or other evidence of tension physiology, the sequence immediately changes. The nurse must escalate emergency care without waiting to complete routine troubleshooting.

Closest Distractor: "No Tidaling Means the Lung Has Re-Expanded." Tidaling may diminish or stop when the lung has fully re-expanded. But it may also stop when the tubing is kinked, compressed, occluded, or dependent. The key question is: What is happening to the client at the same time? If the client is comfortable and oxygenation is stable, absent tidaling may be expected. If the client suddenly becomes hypoxemic and dyspneic with diminished unilateral breath sounds and drainage abruptly stops, obstruction must be considered.

Nursing Exam Keys CLINICAL JUDGMENT POINT: Chest-tube questions become much easier when you stop memorizing isolated chamber rules and ask three questions: What changed in the client? What changed in the drainage system? Did those changes happen together? A chest-tube abnormality plus acute respiratory deterioration requires immediate assessment and troubleshooting. Never routinely clamp a chest tube simply because drainage has stopped. Clamping can trap air inside the pleural space and potentially contribute to tension physiology if an air leak is present.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Options: ${questionData.options.length}`);
  console.log(`Correct answer segments: ${questionData.correctAnswer.split('|').length}`);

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
