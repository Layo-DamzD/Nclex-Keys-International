/**
 * Insert RN Standalone Bow-Tie: Ventilated Client — Tension Pneumothorax
 * 
 * Case Study 8 of 50 — Nursing Exam Keys platform
 * Standalone NGN bow-tie question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Vent_Bowtie.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Vent_Bowtie.js --apply       # insert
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

    scenario: `A 46-year-old client mechanically ventilated in ICU for 3 days after severe aspiration pneumonia. PMH: GERD, obesity, HTN. No chronic lung disease or HF. Earlier: assist-control, FiO2 40%, PEEP 8, RR 18, TV 420mL, SpO2 96%. Has right IJ central venous catheter and indwelling urinary catheter. 30 min after repositioning and ETT suctioning, high-pressure ventilator alarm sounds intermittently. Thick secretions noted, suctioning performed, moderate thick secretions removed. Several min later, alarm sounds again. Client suddenly restless, breathing against ventilator. No kinks, ETT at documented depth. Suction catheter passes through ETT, only small amount of secretion obtained. Condition deteriorates. HR 136, RR 30 over ventilator, BP 78/44, SpO2 82% despite increased FiO2. Skin cool/clammy. Increasingly agitated. Right chest markedly reduced expansion vs left. Breath sounds ABSENT over right lung, present over left. Increasing JVD. Ventilator indicates elevated airway pressure.`,

    questionText: `Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take, 2 parameters the nurse should monitor`,

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take, 2 parameters the nurse should monitor',

        bowtieCondition: [
          'Acute mucus plugging of the endotracheal tube',
          'Tension pneumothorax',
          'Ventilator-associated pneumonia',
          'Acute pulmonary edema'
        ],

        bowtieActions: [
          'Disconnect the client from the ventilator and provide manual ventilation with 100% oxygen while rapidly assessing for equipment versus client-related causes',
          'Notify the appropriate emergency response/provider and prepare for immediate pleural decompression',
          'Increase the prescribed PEEP until the absent right-sided breath sounds return',
          'Instill normal saline routinely into the endotracheal tube and repeat suctioning',
          'Lower the head of the bed and administer a large oral fluid bolus',
          'Silence the ventilator alarm and observe for 15 minutes because secretions were recently removed'
        ],

        bowtieParameters: [
          'Bilateral breath sounds and chest expansion',
          'Blood pressure, oxygen saturation, and level of consciousness',
          'Serum sodium and chloride concentrations',
          'Bowel sounds and abdominal circumference',
          'Pupillary accommodation and visual acuity',
          'Urine specific gravity after every ventilator alarm'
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

        rationale: `NURSING EXAM KEYS REASONING

High-Pressure Alarm Is Not a Diagnosis

A high-pressure ventilator alarm indicates elevated resistance or reduced compliance within the ventilator circuit or the patient's respiratory system. Multiple causes are possible: secretions in the airway, kinked or occluded endotracheal tube, patient biting the tube, bronchospasm, reduced lung compliance (pneumonia, atelectasis, pneumothorax, pulmonary edema), or a tension pneumothorax. The nurse must never assume the first plausible explanation is the correct one. The alarm is a signal to assess, not a diagnosis.

Initial Secretions — Updating Clinical Judgment

Thick secretions were present initially, and suctioning removed a moderate amount. This created a plausible early explanation for the high-pressure alarm. However, several minutes later the alarm recurred, the client deteriorated rapidly, and repeat suctioning yielded only a small amount of additional secretion. The suction catheter passed through the ETT without resistance, ruling out significant mucus plugging. At this point, the nurse must update clinical judgment: the initial explanation no longer fits the evolving clinical picture. The client's condition has changed, and the nurse must consider a new, more dangerous cause.

Critical Pattern Recognition

The constellation of findings forms a classic pattern for tension pneumothorax in a mechanically ventilated client:

• Sudden clinical deterioration over minutes
• Persistently elevated airway pressures despite suctioning
• Unilateral ABSENT breath sounds over the right lung with sounds present on the left
• Markedly asymmetric chest expansion (right reduced, left preserved)
• Severe hypoxemia (SpO2 82%) unresponsive to increased FiO2
• Profound hypotension (BP 78/44) with cool, clammy skin
• Increasing jugular venous distension
• Tachycardia (HR 136) and agitation

No single finding is diagnostic alone. It is the combination that identifies tension pneumothorax as a life-threatening emergency requiring immediate action.

Why Tension Pneumothorax

Positive-pressure ventilation forces air through a pleural disruption (which may develop from barotrauma, subpleural bleb rupture, or central line placement). Air enters the pleural space during inspiration but cannot exit during expiration because the defect acts as a one-way valve. Intrathoracic pressure rises progressively on the affected side, the lung collapses completely, and the mediastinum shifts toward the contralateral side. This shift compresses the great vessels, reducing venous return to the heart and causing obstructive shock — the mechanism for the hypotension, JVD, and cool, clammy skin. This is a clinical diagnosis. The nurse must act before imaging is obtained.

Why NOT Mucus Plugging (Closest Distractor)

This is the most dangerous distractor because secretions were genuinely present at the onset, making it a plausible initial explanation. However: (1) the suction catheter passed through the ETT without resistance, which argues against significant plugging; (2) mucus plugging does not explain unilateral absent breath sounds with preserved sounds on the contralateral side — plugging would typically affect the ETT lumen and produce bilateral reductions; (3) mucus plugging does not cause jugular venous distension; (4) mucus plugging does not cause obstructive shock with profound hypotension. The nurse must recognize when a plausible first explanation no longer fits the evolving clinical picture.

Why NOT Ventilator-Associated Pneumonia

VAP develops over 48–96 hours of mechanical ventilation as a subacute process with fever, purulent sputum, infiltrates on imaging, and worsening oxygenation. It does not cause sudden, minutes-level deterioration with unilateral absent breath sounds, JVD, and obstructive shock. This client has been ventilated for 3 days, which places them at risk for VAP, but the acute presentation does not match.

Why NOT Acute Pulmonary Edema

Pulmonary edema (whether cardiogenic or non-cardiogenic) produces bilateral findings: bilateral crackles, bilateral radiographic infiltrates, and bilateral reductions in breath sounds. It does not cause dramatically unilateral absent breath sounds or asymmetric chest expansion. This client has no history of heart failure, and the unilateral presentation is inconsistent with pulmonary edema.

Correct Actions Explained

Action A — Disconnect the client from the ventilator and provide manual ventilation with 100% oxygen while rapidly assessing for equipment versus client-related causes

This is the immediate nursing response to any ventilator alarm with acute deterioration. Disconnecting provides two critical benefits: (1) manual ventilation with a bag-valve device delivers 100% oxygen while allowing the nurse to feel lung compliance directly — if the bag is difficult to compress, the problem is patient-related (reduced compliance or increased resistance); if the bag compresses easily, the problem is equipment-related (kinked circuit, blocked ETT). (2) It temporarily eliminates positive-pressure ventilation, which may slow the progression of the tension pneumothorax. This action is stabilizing and diagnostic, but it does not treat the tension pneumothorax itself.

Action B — Notify the appropriate emergency response/provider and prepare for immediate pleural decompression

Tension pneumothorax is a life-threatening emergency that requires immediate needle decompression (typically 2nd intercostal space midclavicular line, or 5th intercostal space midaxillary line) followed by chest tube insertion. The nurse must activate the emergency response and prepare equipment immediately. This action addresses the underlying cause. The nurse does not wait for a chest X-ray — tension pneumothorax is a clinical diagnosis requiring immediate intervention.

Why NOT Increase PEEP

Increasing PEEP would increase positive intrathoracic pressure, further worsening the tension pneumothorax by forcing more air through the pleural defect and increasing mediastinal shift. This action could be fatal and demonstrates failure to understand the mechanism of tension pneumothorax.

Why NOT Instill Saline and Repeat Suctioning

Saline instillation (normal saline lavage) is no longer recommended by evidence-based guidelines and can dislodge bacteria into the lower airway. More importantly, this action delays treatment of a life-threatening condition. Suctioning has already been performed with minimal yield. The problem is not secretions.

Why NOT Lower the Head of the Bed and Administer a Fluid Bolus

Lowering the head of the bed impairs diaphragmatic movement and ventilation, and is contraindicated in a mechanically ventilated client. A large oral fluid bolus is inappropriate: (1) this client is hypotensive from obstructive shock (reduced venous return), not hypovolemia; (2) an oral bolus cannot be safely given to a mechanically ventilated, agitated client; (3) it does not address the tension pneumothorax.

Why NOT Silence the Alarm and Observe

Silencing a ventilator alarm without identifying and resolving the cause is never appropriate. This client is deteriorating rapidly. A 15-minute observation period with a silenced alarm could result in cardiac arrest and death.

Correct Parameters Explained

Parameter A — Bilateral breath sounds and chest expansion

These are the primary indicators of whether pleural decompression is effective. After needle decompression or chest tube placement, the nurse should immediately reassess for return of breath sounds on the affected (right) side and improvement in symmetric chest expansion. This provides direct feedback on the intervention's success.

Parameter B — Blood pressure, oxygen saturation, and level of consciousness

These parameters reflect the hemodynamic and oxygenation consequences of the tension pneumothorax. BP should improve as venous return is restored following decompression. SpO2 should rise as the collapsed lung reinflates. Level of consciousness should improve as cerebral perfusion and oxygenation are restored. Together, these confirm that the underlying pathophysiology is resolving.

Irrelevant Parameters

Serum sodium and chloride concentrations are not relevant to the acute management of tension pneumothorax. Bowel sounds and abdominal circumference assess gastrointestinal function, not a thoracic emergency. Pupillary accommodation and visual acuity are cranial nerve assessments with no application here. Urine specific gravity reflects hydration status and renal concentrating ability — it has no role in the acute management or monitoring of a tension pneumothorax.

The most dangerous sentence in this scenario is the initial finding of thick secretions, which creates a plausible but ultimately incorrect explanation that can delay recognition of a more dangerous evolving diagnosis.

Never allow a plausible first explanation to prevent recognition of a more dangerous evolving diagnosis.`
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

High-Pressure Alarm Is Not a Diagnosis

A high-pressure ventilator alarm indicates elevated resistance or reduced compliance within the ventilator circuit or the patient's respiratory system. Multiple causes are possible: secretions in the airway, kinked or occluded endotracheal tube, patient biting the tube, bronchospasm, reduced lung compliance (pneumonia, atelectasis, pneumothorax, pulmonary edema), or a tension pneumothorax. The nurse must never assume the first plausible explanation is the correct one. The alarm is a signal to assess, not a diagnosis.

Initial Secretions — Updating Clinical Judgment

Thick secretions were present initially, and suctioning removed a moderate amount. This created a plausible early explanation for the high-pressure alarm. However, several minutes later the alarm recurred, the client deteriorated rapidly, and repeat suctioning yielded only a small amount of additional secretion. The suction catheter passed through the ETT without resistance, ruling out significant mucus plugging. At this point, the nurse must update clinical judgment: the initial explanation no longer fits the evolving clinical picture. The client's condition has changed, and the nurse must consider a new, more dangerous cause.

Critical Pattern Recognition

The constellation of findings forms a classic pattern for tension pneumothorax in a mechanically ventilated client:

• Sudden clinical deterioration over minutes
• Persistently elevated airway pressures despite suctioning
• Unilateral ABSENT breath sounds over the right lung with sounds present on the left
• Markedly asymmetric chest expansion (right reduced, left preserved)
• Severe hypoxemia (SpO2 82%) unresponsive to increased FiO2
• Profound hypotension (BP 78/44) with cool, clammy skin
• Increasing jugular venous distension
• Tachycardia (HR 136) and agitation

No single finding is diagnostic alone. It is the combination that identifies tension pneumothorax as a life-threatening emergency requiring immediate action.

Why Tension Pneumothorax

Positive-pressure ventilation forces air through a pleural disruption (which may develop from barotrauma, subpleural bleb rupture, or central line placement). Air enters the pleural space during inspiration but cannot exit during expiration because the defect acts as a one-way valve. Intrathoracic pressure rises progressively on the affected side, the lung collapses completely, and the mediastinum shifts toward the contralateral side. This shift compresses the great vessels, reducing venous return to the heart and causing obstructive shock — the mechanism for the hypotension, JVD, and cool, clammy skin. This is a clinical diagnosis. The nurse must act before imaging is obtained.

Why NOT Mucus Plugging (Closest Distractor)

This is the most dangerous distractor because secretions were genuinely present at the onset, making it a plausible initial explanation. However: (1) the suction catheter passed through the ETT without resistance, which argues against significant plugging; (2) mucus plugging does not explain unilateral absent breath sounds with preserved sounds on the contralateral side — plugging would typically affect the ETT lumen and produce bilateral reductions; (3) mucus plugging does not cause jugular venous distension; (4) mucus plugging does not cause obstructive shock with profound hypotension. The nurse must recognize when a plausible first explanation no longer fits the evolving clinical picture.

Why NOT Ventilator-Associated Pneumonia

VAP develops over 48–96 hours of mechanical ventilation as a subacute process with fever, purulent sputum, infiltrates on imaging, and worsening oxygenation. It does not cause sudden, minutes-level deterioration with unilateral absent breath sounds, JVD, and obstructive shock. This client has been ventilated for 3 days, which places them at risk for VAP, but the acute presentation does not match.

Why NOT Acute Pulmonary Edema

Pulmonary edema (whether cardiogenic or non-cardiogenic) produces bilateral findings: bilateral crackles, bilateral radiographic infiltrates, and bilateral reductions in breath sounds. It does not cause dramatically unilateral absent breath sounds or asymmetric chest expansion. This client has no history of heart failure, and the unilateral presentation is inconsistent with pulmonary edema.

Correct Actions Explained

Action A — Disconnect the client from the ventilator and provide manual ventilation with 100% oxygen while rapidly assessing for equipment versus client-related causes

This is the immediate nursing response to any ventilator alarm with acute deterioration. Disconnecting provides two critical benefits: (1) manual ventilation with a bag-valve device delivers 100% oxygen while allowing the nurse to feel lung compliance directly — if the bag is difficult to compress, the problem is patient-related (reduced compliance or increased resistance); if the bag compresses easily, the problem is equipment-related (kinked circuit, blocked ETT). (2) It temporarily eliminates positive-pressure ventilation, which may slow the progression of the tension pneumothorax. This action is stabilizing and diagnostic, but it does not treat the tension pneumothorax itself.

Action B — Notify the appropriate emergency response/provider and prepare for immediate pleural decompression

Tension pneumothorax is a life-threatening emergency that requires immediate needle decompression (typically 2nd intercostal space midclavicular line, or 5th intercostal space midaxillary line) followed by chest tube insertion. The nurse must activate the emergency response and prepare equipment immediately. This action addresses the underlying cause. The nurse does not wait for a chest X-ray — tension pneumothorax is a clinical diagnosis requiring immediate intervention.

Why NOT Increase PEEP

Increasing PEEP would increase positive intrathoracic pressure, further worsening the tension pneumothorax by forcing more air through the pleural defect and increasing mediastinal shift. This action could be fatal and demonstrates failure to understand the mechanism of tension pneumothorax.

Why NOT Instill Saline and Repeat Suctioning

Saline instillation (normal saline lavage) is no longer recommended by evidence-based guidelines and can dislodge bacteria into the lower airway. More importantly, this action delays treatment of a life-threatening condition. Suctioning has already been performed with minimal yield. The problem is not secretions.

Why NOT Lower the Head of the Bed and Administer a Fluid Bolus

Lowering the head of the bed impairs diaphragmatic movement and ventilation, and is contraindicated in a mechanically ventilated client. A large oral fluid bolus is inappropriate: (1) this client is hypotensive from obstructive shock (reduced venous return), not hypovolemia; (2) an oral bolus cannot be safely given to a mechanically ventilated, agitated client; (3) it does not address the tension pneumothorax.

Why NOT Silence the Alarm and Observe

Silencing a ventilator alarm without identifying and resolving the cause is never appropriate. This client is deteriorating rapidly. A 15-minute observation period with a silenced alarm could result in cardiac arrest and death.

Correct Parameters Explained

Parameter A — Bilateral breath sounds and chest expansion

These are the primary indicators of whether pleural decompression is effective. After needle decompression or chest tube placement, the nurse should immediately reassess for return of breath sounds on the affected (right) side and improvement in symmetric chest expansion. This provides direct feedback on the intervention's success.

Parameter B — Blood pressure, oxygen saturation, and level of consciousness

These parameters reflect the hemodynamic and oxygenation consequences of the tension pneumothorax. BP should improve as venous return is restored following decompression. SpO2 should rise as the collapsed lung reinflates. Level of consciousness should improve as cerebral perfusion and oxygenation are restored. Together, these confirm that the underlying pathophysiology is resolving.

Irrelevant Parameters

Serum sodium and chloride concentrations are not relevant to the acute management of tension pneumothorax. Bowel sounds and abdominal circumference assess gastrointestinal function, not a thoracic emergency. Pupillary accommodation and visual acuity are cranial nerve assessments with no application here. Urine specific gravity reflects hydration status and renal concentrating ability — it has no role in the acute management or monitoring of a tension pneumothorax.

The most dangerous sentence in this scenario is the initial finding of thick secretions, which creates a plausible but ultimately incorrect explanation that can delay recognition of a more dangerous evolving diagnosis.

Never allow a plausible first explanation to prevent recognition of a more dangerous evolving diagnosis.`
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
