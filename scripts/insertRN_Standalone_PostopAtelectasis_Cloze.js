/**
 * Insert RN Standalone Cloze Drop-Down: Postoperative Atelectasis
 * 
 * Case Study 38 of 50 — Nursing Exam Keys platform
 * Standalone NGN cloze-dropdown question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PostopAtelectasis_Cloze.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PostopAtelectasis_Cloze.js --apply       # insert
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

    questionText: `A 71-year-old client is on postoperative day 1 following an open abdominal procedure. The client reports incisional pain and says, \u201cIt hurts too much to take a deep breath.\u201d

**Medical History**
\u2022 Procedure: Open abdominal surgery yesterday
\u2022 Anesthesia: General anesthesia
\u2022 Pulmonary history: No COPD or asthma
\u2022 Smoking history: 18 pack-years; quit 10 years ago
\u2022 Mobility: Has remained primarily in bed since surgery
\u2022 Postoperative respiratory therapy: Incentive spirometer at bedside
\u2022 VTE prophylaxis: Prescribed

**Nurses\u2019 Notes**
\u2022 0600 \u2014 Client reports incisional pain 7/10 with coughing or deep breathing. States, \u201cI'm trying not to cough because it hurts.\u201d
\u2022 1000 \u2014 Client has used incentive spirometer only once since beginning of shift. Frequently takes shallow breaths and declines ambulation because of pain. No productive cough.

**Vital Signs**
| Time | Temp | HR | RR | BP | SpO2 |
|------|-------|--------|--------|-------------|----------|
| 0600 | 37.1\u00b0C | 82/min | 18/min | 128/74 mmHg | 95% RA |
| 1000 | 37.8\u00b0C | 96/min | 24/min | 126/72 mmHg | 89% RA |

**Respiratory Assessment (1000)**
\u2022 Respiratory pattern: Shallow
\u2022 Breath sounds: Diminished at both bases, right greater than left
\u2022 Crackles: Fine inspiratory crackles at right base
\u2022 Cough: Weak due to pain
\u2022 Sputum: None
\u2022 Chest expansion: Reduced at bases
\u2022 Calves: No unilateral swelling, warmth, or tenderness
\u2022 Mental status: Alert and oriented

**Laboratory Results (1000)**
\u2022 WBC: 10,400/mm\u00b3
\u2022 Hemoglobin: 11.2 g/dL
\u2022 Platelets: 208,000/mm\u00b3

**Diagnostic Results (1030)**
Portable chest x-ray: Low lung volumes with bibasilar linear/plate-like opacities, greater on the right. No focal dense lobar consolidation. No pleural effusion. No pneumothorax.

**Medication Administration Record**
\u2022 Multimodal postoperative analgesia: Prescribed
\u2022 PRN analgesic: Available
\u2022 Incentive spirometry: Prescribed while awake
\u2022 Early ambulation: Prescribed
\u2022 Supplemental oxygen: Available/titrate as prescribed

Complete the sentences using the most appropriate options.`,

    clozeTemplate: 'The client\u2019s findings are most consistent with {{blank1}}. The primary mechanism contributing to this complication is {{blank2}}. The nurse should prioritize {{blank3}}. Improvement would be best demonstrated by {{blank4}}.',

    clozeBlanks: [
      {
        key: 'blank1',
        options: ['postoperative atelectasis', 'bacterial lobar pneumonia', 'acute pulmonary embolism'],
        correctAnswer: 'postoperative atelectasis'
      },
      {
        key: 'blank2',
        options: ['shallow ventilation with inadequate alveolar expansion', 'acute pulmonary arterial obstruction by thrombus', 'bacterial filling of a pulmonary lobe'],
        correctAnswer: 'shallow ventilation with inadequate alveolar expansion'
      },
      {
        key: 'blank3',
        options: [
          'adequate pain control followed by deep breathing, incentive spirometry, coughing, repositioning, and early mobilization',
          'strict bed rest with suppression of coughing',
          'immediate therapeutic anticoagulation without further evaluation'
        ],
        correctAnswer: 'adequate pain control followed by deep breathing, incentive spirometry, coughing, repositioning, and early mobilization'
      },
      {
        key: 'blank4',
        options: [
          'increasing SpO2 with deeper respirations and improved basilar aeration',
          'development of purulent sputum and increasing temperature',
          'increasing respiratory rate with persistent shallow breathing'
        ],
        correctAnswer: 'increasing SpO2 with deeper respirations and improved basilar aeration'
      }
    ],

    correctAnswer: [],
    options: [],

    rationale: `**Major Concept**

This client has several classic risk factors for postoperative atelectatic lung changes: general anesthesia, abdominal surgery, incisional pain, shallow breathing, weak cough, immobility, and poor participation in lung-expansion exercises. The immediate respiratory problem is inadequate expansion of dependent alveoli.

---

**Correct \u2014 Postoperative Atelectasis**

The timing and assessment findings strongly support atelectasis. The client is only one day after major abdominal surgery. The nurse observes shallow breathing, reduced basilar expansion, diminished basilar breath sounds, poor coughing, limited mobility, poor incentive-spirometer use, and new hypoxemia. Chest imaging shows low lung volumes with bibasilar linear/plate-like opacities. That pattern fits postoperative atelectatic change.

---

**Correct \u2014 Shallow Ventilation With Inadequate Alveolar Expansion**

After general anesthesia and abdominal surgery, several factors promote alveolar collapse. Pain causes the client to splint \u2192 deep inspiration is avoided \u2192 tidal volumes decrease \u2192 dependent lung regions receive less ventilation \u2192 alveoli become poorly expanded or collapse \u2192 ventilation-perfusion mismatch develops \u2192 oxygenation deteriorates.

This client's own statement reveals the mechanism: \u201cIt hurts too much to take a deep breath.\u201d That sentence is not just about comfort \u2014 it is a respiratory cue.

---

**Correct \u2014 Pain Control + Lung Expansion + Mobility**

The nurse needs to break the cycle: Pain \u2192 splinting \u2192 shallow breathing \u2192 poor lung expansion \u2192 atelectatic change \u2192 hypoxemia.

Appropriate analgesia can help the client participate in respiratory interventions. Then reinforce prescribed measures: deep breathing, incentive spirometry, effective coughing, frequent repositioning, and early ambulation. Supplemental oxygen may be required for hypoxemia, but oxygen alone does not reopen poorly ventilated alveoli.

---

**Correct \u2014 Improved SpO2, Deeper Respirations, and Better Aeration**

Effective intervention should improve the underlying physiology. The nurse wants to see: respiratory depth improve \u2192 basilar expansion improve \u2192 air entry improve \u2192 SpO2 rise \u2192 activity tolerance improve.

Do not evaluate treatment success using the incentive-spirometer number alone. Assess the client's respiratory response.

---

**Incorrect \u2014 Bacterial Lobar Pneumonia**

Pneumonia is a reasonable competing diagnosis in a postoperative client, but this chart does not strongly support it. The client has no purulent sputum, no dense focal lobar consolidation, no marked leukocytosis, and a strong mechanical explanation for reduced ventilation. The imaging instead demonstrates low volumes with bibasilar linear opacities.

A mildly elevated temperature by itself does not prove bacterial pneumonia. Do not reason: postoperative client + temperature 37.8\u00b0C = pneumonia. Use the entire cue cluster.

---

**Incorrect \u2014 Acute Pulmonary Embolism**

PE is another important postoperative threat. Recent surgery and immobility increase VTE risk, so PE should never be casually dismissed. However, this client's current pattern fits atelectasis more coherently. There is a direct progression: pain \u2192 avoidance of deep breathing/coughing \u2192 shallow respirations \u2192 reduced basilar ventilation \u2192 bibasilar atelectatic changes.

The chart also lacks several findings that would increase suspicion for PE: sudden unexplained onset, pleuritic chest pain, hemoptysis, or evidence of DVT. Absence of those findings does not completely rule out PE, but they make it a less likely explanation for this particular cue cluster.

---

**Closest Distractor**

Pneumonia is the most tempting wrong answer. The client has low-grade temperature elevation, tachypnea, hypoxemia, crackles, and abnormal chest imaging. But ask: what does the imaging actually show? Not dense lobar consolidation \u2014 low lung volumes with bibasilar plate-like opacities. Then ask: what behavior is driving the problem? The client refuses deep breathing, coughing, and ambulation because of pain. That makes atelectasis the better-supported hypothesis.

---

**Nursing Exam Keys Reasoning**

What is the REAL problem? Do not stop at \u201cSpO2 is 89%.\u201d Ask why. This client is barely expanding the dependent lungs. The clue is pain \u2192 splinting \u2192 shallow breathing. Simply increasing oxygen may improve the monitor while leaving the underlying problem untouched. Treat the cause: improve lung expansion.

---

**Nursing Exam Keys Pain-Management Pearl**

Pain control is part of respiratory care after abdominal or thoracic surgery. A client who cannot deep breathe, cough, reposition, or ambulate because of severe pain is at greater risk for postoperative pulmonary complications. But there is a balance \u2014 excessive sedation, especially from opioids, can also suppress respiratory drive. The goal is enough analgesia to permit effective breathing and mobility without producing dangerous oversedation.

---

**Nursing Exam Keys Incentive-Spirometer Trap**

Do not simply hand the client an incentive spirometer and leave. The nurse should ensure the client understands the technique and can perform it as prescribed. The purpose is sustained inspiration and lung expansion \u2014 not rapid repetitive blowing. Incentive spirometry should be considered part of a broader postoperative pulmonary-care strategy rather than a substitute for pain control, deep breathing, coughing, position changes, and mobility.

---

**Nursing Exam Keys Priority Change**

Suppose this client suddenly develops severe unexplained dyspnea, HR 138/min, sharp pleuritic chest pain, syncope, or hypotension. Now the hypothesis changes. Do not keep insisting \u201cIt's probably atelectasis because the client had surgery yesterday.\u201d NGN reasoning requires you to update the hypothesis when the cues change. The best diagnosis is the one that explains the current data.

---

**Nursing Exam Keys Final Takeaway**

Follow the pattern: abdominal surgery \u2192 pain \u2192 splinting \u2192 shallow breathing \u2192 poor coughing \u2192 immobility \u2192 dependent alveoli become poorly expanded \u2192 ventilation-perfusion mismatch \u2192 hypoxemia.

Then break the cycle: control pain appropriately \u2192 deep breathe \u2192 use prescribed lung-expansion strategies \u2192 cough \u2192 reposition \u2192 mobilize early \u2192 reassess oxygenation and breath sounds.

The biggest trap is treating only the number. SpO2 89% \u2014 oxygen may help the hypoxemia, but the deeper problem is that the client is not adequately expanding the lungs.`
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
