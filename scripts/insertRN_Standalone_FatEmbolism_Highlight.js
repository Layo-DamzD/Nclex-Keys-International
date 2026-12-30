/**
 * Insert RN Standalone Highlight: Fat Embolism Syndrome
 * 
 * Case 32 — Nursing Exam Keys platform
 * Standalone NGN highlight question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_FatEmbolism_Highlight.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_FatEmbolism_Highlight.js --apply       # insert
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
    type: 'highlight',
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

    questionText: `A 27-year-old client is hospitalized after surgical fixation of a femoral shaft fracture sustained in a motor vehicle crash. Thirty-six hours after the injury, the client develops increasing shortness of breath and unusual restlessness.

The nurse reviews the client's electronic health record.

Highlight the 7 findings that most strongly support the development of fat embolism syndrome.

Thirty-six hours after sustaining a femoral shaft fracture, the client develops new confusion and restlessness. The temperature is 38.3\u00B0C, heart rate is 126/min, and SpO2 has fallen to 84% on room air. Multiple nonblanching pinpoint reddish-purple spots are present across the upper chest and axillae. Laboratory results show the platelet count has decreased from 224,000/mm\u00B3 to 116,000/mm\u00B3 and hemoglobin has decreased from 13.1 g/dL to 10.9 g/dL without an obvious source of acute blood loss. ABG testing shows a PaO2 of 54 mmHg. Chest imaging demonstrates new diffuse bilateral pulmonary opacities.`,

    correctAnswer: 'Thirty-six hours after sustaining a femoral shaft fracture|new confusion and restlessness|SpO2 84% on room air|Nonblanching pinpoint reddish-purple spots across the upper chest and axillae|Platelets decreased from 224,000/mm\u00B3 to 116,000/mm\u00B3|PaO2 54 mmHg|New diffuse bilateral pulmonary opacities',

    options: [],

    rationale: `**Major Concept**

A fat embolism and fat embolism syndrome (FES) are not exactly the same thing. Microscopic fat embolization can occur after major orthopedic trauma without producing the full clinical syndrome. Fat embolism syndrome occurs when fat embolization produces significant organ dysfunction\u2014particularly involving the lungs, brain, and sometimes skin. The classic clinical pattern is respiratory deterioration, neurologic changes, and petechial rash. Not every client develops every feature, but this client has an especially concerning cluster.

**Correct \u2014 Thirty-Six Hours After Sustaining a Femoral Shaft Fracture**

The timing is extremely important. The client has a femoral shaft fracture, a major risk factor for FES. The deterioration occurs 36 hours after injury. FES classically develops after a delay following major long-bone trauma rather than necessarily producing dramatic symptoms at the exact moment of fracture. Therefore: femur fracture \u2192 initially stable \u2192 respiratory and neurologic deterioration 36 hours later is a major diagnostic clue.

**Correct \u2014 New Confusion and Restlessness**

Neurologic dysfunction is an important component of FES. The client was previously alert, oriented, and conversing normally. Now the client is restless, confused, and disoriented. This acute neurologic change should not automatically be dismissed as pain, anxiety, medication effect, or sleep deprivation. When neurologic deterioration accompanies hypoxemia after long-bone trauma, FES must move high on the hypothesis list.

**Correct \u2014 SpO2 84% on Room Air**

The client has developed significant acute hypoxemia. Pulmonary involvement is often one of the most clinically important manifestations of FES. Fat droplets and the resulting inflammatory response can impair the pulmonary microcirculation and damage the alveolar-capillary interface. The result can resemble acute inflammatory lung injury.

**Correct \u2014 Nonblanching Pinpoint Reddish-Purple Spots Across the Upper Chest and Axillae**

This is one of the most distinctive cues in the entire case. A petechial eruption in this distribution following long-bone trauma strongly supports FES when combined with respiratory and neurologic deterioration. The rash may also occur in areas such as the conjunctivae. Not every client with FES develops petechiae, so absence would not completely exclude the syndrome. But when present in this context, it is a powerful clue.

**Correct \u2014 Platelets Decreased From 224,000/mm\u00B3 to 116,000/mm\u00B3**

Thrombocytopenia can accompany FES. Platelet consumption and interaction with circulating fat and the inflammatory process can contribute to this finding. This becomes more meaningful because it occurs alongside the characteristic clinical picture. A low platelet count alone would not diagnose FES.

**Correct \u2014 PaO2 54 mmHg**

This objectively confirms substantial hypoxemia. The ABG also shows pH 7.47 and PaCO2 30 mmHg. The client is currently hyperventilating in response to respiratory distress, producing an acute respiratory alkalotic pattern. The critical issue is the severe oxygenation impairment.

**Correct \u2014 New Diffuse Bilateral Pulmonary Opacities**

Diffuse bilateral opacities can occur with the pulmonary inflammatory injury associated with FES. The imaging finding is not specific enough to diagnose FES by itself. Similar appearances may occur with ARDS, pulmonary edema, multifocal pneumonia, and other diffuse pulmonary processes. But in this client, the imaging must be interpreted with the rest of the chart: femur fracture, delayed onset, hypoxemia, neurologic change, petechiae, and thrombocytopenia. That combination is the key.

**Important Non-Highlighted Findings**

Temperature 38.3\u00B0C is compatible with FES and adds to the overall picture, but it is less specific than the seven selected cues. Fever can occur with infection, inflammation, postoperative stress, and numerous other conditions. Heart rate 126/min is concerning but nonspecific \u2014 it may result from hypoxemia, pain, fever, hypovolemia, anxiety, PE, or systemic stress. Again, use the cluster, not one isolated number. Hemoglobin decline from 13.1 to 10.9 g/dL can occur in FES and after major orthopedic trauma. However, postoperative blood loss and hemodilution can also decrease hemoglobin. The absence of obvious acute bleeding makes the change notable, but it remains less diagnostically powerful than the seven highlighted findings.

**Closest Distractor \u2014 Thrombotic Pulmonary Embolism**

This is the major NCLEX trap. The client has recent surgery, immobility, tachycardia, acute dyspnea, and hypoxemia. Those findings absolutely make thrombotic PE a reasonable competing hypothesis. But PE does not explain the entire pattern as well as FES. PE may produce sudden dyspnea, pleuritic chest pain, tachycardia, hypoxemia, possible DVT findings, and right-heart strain in severe cases. The petechiae, neurologic changes, long-bone fracture timing, and thrombocytopenia push this case strongly toward FES.

**Nursing Exam Keys Reasoning**

Do not reason: \u201CLow oxygen after surgery = PE.\u201D That is anchoring. Instead, collect the cues. What happened first? Major femur fracture. When did deterioration occur? 36 hours later. Which organs are affected? Lungs and brain. What unusual physical finding appeared? Petechiae. What laboratory trend supports the pattern? Platelets dropped substantially. Now the diagnosis becomes much clearer.

**Nursing Exam Keys Pathophysiology**

Two major mechanisms help explain FES. Mechanical component: Fat from injured marrow enters the circulation \u2192 fat reaches the pulmonary microvasculature \u2192 pulmonary perfusion and microvascular function are disrupted. Inflammatory/biochemical component: Fat breakdown and inflammatory mediators contribute to endothelial injury \u2192 pulmonary capillary permeability increases \u2192 interstitial and alveolar injury develops \u2192 gas exchange deteriorates \u2192 hypoxemia occurs. Systemic microvascular effects can also contribute to neurologic and cutaneous manifestations.

**Nursing Exam Keys Treatment Pearl**

Do not see the word embolism and automatically think: \u201CGive anticoagulation to dissolve the fat.\u201D Fat embolism syndrome is not the same process as a thrombotic pulmonary embolism. Management is primarily supportive, including rapid recognition and appropriate support of oxygenation, ventilation when necessary, hemodynamics, and associated organ dysfunction. Early stabilization of major fractures is also important in prevention and overall trauma management. The nurse should rapidly escalate care when respiratory or neurologic deterioration develops.

**Nursing Exam Keys Final Takeaway**

Remember this pattern: Long-bone fracture \u2192 24\u201372 hours later \u2192 respiratory distress and hypoxemia, neurologic deterioration, petechial rash \u2192 think FAT EMBOLISM SYNDROME. The petechiae are memorable, but do not depend on the rash alone. The strongest NCLEX reasoning comes from recognizing the multisystem pattern.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Correct Answer (pipe-joined phrases): ${questionData.correctAnswer}`);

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
