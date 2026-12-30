/**
 * Insert RN Standalone Highlight: Lung Abscess / Aspiration-Associated Pulmonary Infection
 *
 * Case 40 — Nursing Exam Keys platform
 * Standalone NGN highlight question (no CaseStudy document, no linked question).
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_LungAbscess_Highlight.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_LungAbscess_Highlight.js --apply       # insert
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

    questionText: `A 69-year-old client is admitted with several weeks of fever, worsening cough, fatigue, and weight loss. The client reports producing increasing amounts of sputum with an unusually foul odor.

MEDICAL HISTORY

Chronic conditions: Hypertension and previous ischemic stroke. Swallowing: Chronic dysphagia since the stroke with several episodes of coughing during meals. Dental history: Poor dentition. Pulmonary history: No known COPD or bronchiectasis. Current illness: Approximately 3 weeks of fever, productive cough, night sweats, fatigue, and reduced appetite. Recent hospitalization: None.

NURSES' NOTES — 0800

Client is awake and oriented but appears fatigued. Reports coughing up approximately half a cup of thick sputum since awakening. Sputum is yellow-brown with a distinctly foul odor. Client reports intermittent right-sided chest discomfort with coughing and an unintentional 4-kg weight loss during the current illness.

VITAL SIGNS — 0800

T: 38.4°C, HR: 108/min, RR: 26/min, BP: 118/70 mmHg, SpO2: 91% on room air.

RESPIRATORY ASSESSMENT — 0800

Breath sounds: Coarse crackles over the right posterior lower lung field. Cough: Productive. Sputum: Copious, thick, yellow-brown, foul smelling. Work of breathing: Mildly increased. Hemoptysis: Small blood streaks occasionally present. Chest expansion: Symmetric.

LABORATORY RESULTS

WBC: 17,800/mm³. Neutrophils: 86%. Hemoglobin: 11.0 g/dL. Platelets: 334,000/mm³. Lactate: 1.5 mmol/L.

DIAGNOSTIC RESULTS

Chest CT: 5.1-cm thick-walled cavitary lesion in the dependent posterior segment of the right lower lobe containing an air-fluid level and surrounding inflammatory consolidation. No pneumothorax or pleural effusion is identified.

Highlight the 7 findings that most strongly support a lung abscess associated with aspiration risk.

A 69-year-old client with chronic dysphagia following stroke and poor dentition has a three-week progressive illness with fever, fatigue, and weight loss. The client is producing copious foul-smelling sputum. Assessment reveals right posterior lower-lung crackles. Laboratory results show WBC 17,800/mm³ with neutrophilia. Chest CT demonstrates a thick-walled cavitary lesion with an air-fluid level. Blood pressure is 118/70 mmHg. Chest expansion is symmetric. Platelet count is 334,000/mm³.`,

    correctAnswer: 'Chronic dysphagia following stroke|poor dentition|three-week progressive illness|copious foul-smelling sputum|right posterior lower-lung crackles|WBC 17,800/mm³ with neutrophilia|thick-walled cavitary lesion with an air-fluid level',

    options: [],

    rationale: `**Major Concept**

A lung abscess is a localized area of pulmonary infection associated with tissue necrosis and cavity formation. The pathophysiologic chain in this client is: aspiration risk → inoculation of dependent lung tissue → pulmonary infection → necrosis → cavity formation → accumulation of infected material → copious, foul-smelling sputum. The CT finding of a thick-walled cavity containing an air-fluid level is the strongest diagnostic imaging clue.

**Correct — Chronic Dysphagia Following Stroke**

The client's previous stroke has left chronic swallowing dysfunction, creating an important aspiration risk. Material from the oropharynx can enter the lower respiratory tract rather than traveling safely through the esophagus. Repeated aspiration can introduce organisms into dependent areas of the lung. This history gives the nurse a plausible mechanism for the infection.

**Correct — Poor Dentition**

Poor oral health can increase the burden of organisms in oral secretions. When a client with impaired swallowing aspirates those secretions, organisms may reach the lower respiratory tract. The combination of poor dentition, impaired swallowing, and pulmonary infection forms a critical risk pattern. Do not interpret poor dentition as an isolated cosmetic finding — in this context, it directly contributes to the infectious risk.

**Correct — Three-Week Progressive Illness**

The time course matters. The client has not developed sudden respiratory distress over minutes. Instead, there has been a progressive illness involving fever, productive cough, fatigue, reduced appetite, night sweats, and weight loss. This prolonged infectious pattern supports a destructive pulmonary process rather than an acute self-limited event.

**Correct — Copious Foul-Smelling Sputum**

This is a major clinical clue. The client is producing large amounts of thick, yellow-brown, foul-smelling sputum. A foul odor can occur with infections involving anaerobic organisms, particularly when aspiration is part of the clinical context. However, odor alone does not identify a specific organism. The nurse should connect the sputum characteristics with the history and imaging.

**Correct — Right Posterior Lower-Lung Crackles**

The abnormal breath sounds are located over the same general region in which imaging identifies the lesion. The location is clinically meaningful because aspirated material tends to settle into dependent lung regions depending on body position during the aspiration event. The key is the pattern — matching the auscultation finding with the imaging location and the aspiration mechanism.

**Correct — WBC 17,800/mm³ With Neutrophilia**

This supports an active inflammatory and infectious process. The WBC count alone cannot diagnose a lung abscess, but combined with fever, purulent sputum, focal respiratory findings, and cavitary imaging, it significantly strengthens the infectious hypothesis. Neutrophilia in particular points toward a bacterial process.

**Correct — Thick-Walled Cavitary Lesion With an Air-Fluid Level**

This is the strongest diagnostic clue in the chart. A pulmonary cavity has formed containing both air and fluid/infected material, producing the characteristic air-fluid appearance. When this imaging finding occurs alongside fever, leukocytosis, foul sputum, and aspiration risk, lung abscess becomes the leading concern.

**Incorrect — Blood Pressure 118/70 mmHg**

The blood pressure provides information about hemodynamic stability but does not specifically support lung abscess. The client is currently not hypotensive, which is reassuring but not diagnostic.

**Incorrect — Symmetric Chest Expansion**

This is not a defining feature of lung abscess. It is relatively reassuring regarding major asymmetric mechanical impairment, but it does not help identify the underlying cavitary infection.

**Incorrect — Platelet Count 334,000/mm³**

The platelet count is within an expected range and does not specifically support the diagnosis of lung abscess or help differentiate it from other conditions.

**Closest Distractor — Pulmonary Tuberculosis**

TB can produce weight loss, night sweats, fever, cough, and cavitary pulmonary disease, making it an important competing hypothesis. However, examine the complete pattern. This client has chronic dysphagia, poor dentition, copious foul-smelling sputum, a dependent pulmonary cavitary lesion with an air-fluid level, and neutrophilic leukocytosis. That cluster more strongly supports an aspiration-associated lung abscess. The nurse should still follow prescribed diagnostic and infection-control evaluation if tuberculosis is clinically suspected; one pattern does not eliminate every competing diagnosis.

**Nursing Exam Keys Reasoning**

Ask: What is the real problem? Do not stop at "the client has pneumonia." The CT shows something more destructive — pulmonary tissue necrosis with cavity formation. Then ask: Why did this happen? Look backward through the chart. Previous stroke → dysphagia → aspiration risk. Poor dentition → contaminated oropharyngeal material enters the lungs → infection progresses → tissue destruction → abscess formation. That is clinical reasoning.

**Nursing Exam Keys Imaging Pearl**

When NCLEX gives you a cavitary lesion, do not automatically choose one diagnosis. A pulmonary cavity has a differential, and the surrounding cues determine what is most likely. Lung abscess pattern: aspiration risk, fever, copious purulent or foul sputum, leukocytosis, cavity with air-fluid level. Tuberculosis pattern: chronic constitutional symptoms with imaging and epidemiologic or exposure findings guiding suspicion. Cavitating malignancy: cancer risk factors, persistent lesion, and other imaging characteristics. The imaging finding is important; the clinical context interprets it.

**Nursing Exam Keys Safety Priority**

The client currently has SpO2 91%, RR 26/min, fever, and significant pulmonary infection. The nurse should monitor closely for deterioration such as increasing oxygen requirement, increasing respiratory distress, new confusion, hypotension, rapidly increasing respiratory rate, or worsening hemoptysis. A localized infection can become a systemic emergency.

**Nursing Exam Keys Treatment Connection**

Management commonly includes prolonged prescribed antimicrobial therapy directed at the infectious process, along with respiratory support and management of the underlying aspiration risk. But there is another major nursing issue: Why is the client aspirating? Treating the infection without addressing dysphagia leaves the client vulnerable to another aspiration event. The care plan may therefore involve swallowing evaluation and aspiration-prevention strategies in addition to treatment of the pulmonary infection.

**Nursing Exam Keys Final Takeaway**

Recognize the chain: Stroke → dysphagia → aspiration risk → pulmonary infection → tissue necrosis → cavitary lesion → air-fluid level → copious foul-smelling sputum → think lung abscess. The strongest questions are not only "What does the CT show?" but also "What caused this pulmonary process?" That is how you move from recognizing a finding to understanding the whole client.`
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
