/**
 * Insert RN Standalone Matrix: Pulmonary Fibrosis — Restrictive vs Obstructive Pattern
 * 
 * Case Study 33 of 50 — Nursing Exam Keys platform
 * Standalone NGN matrix question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PulmFibrosis_Matrix.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PulmFibrosis_Matrix.js --apply       # insert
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

    questionText: `A 64-year-old client is referred to the pulmonary clinic for gradually worsening shortness of breath and a persistent dry cough. The client reports that ordinary activities such as walking through a grocery store have become increasingly difficult.

---

MEDICAL HISTORY

Progressive exertional dyspnea for 18 months. Persistent, nonproductive cough. 6 pack-year smoking history; stopped 30 years ago. Hypertension. Retired accountant. Albuterol inhaler prescribed previously with little benefit. No recent infection reported.

---

NURSES' NOTES — 0900

Client states, \u201cWhen I'm sitting, I usually feel okay. Walking is the problem.\u201d Reports needing frequent rest periods when climbing stairs. Denies orthopnea, paroxysmal nocturnal dyspnea, fever, or purulent sputum.

---

VITAL SIGNS — 0900

T 36.7\u00B0C, HR 88/min, RR 20/min, BP 134/78 mmHg, SpO2 95% RA at rest.

---

RESPIRATORY ASSESSMENT — 0900

Breath sounds: Fine, dry bibasilar inspiratory crackles. Wheezing: None. Cough: Dry. Chest expansion: Mildly reduced bilaterally. Fingers: Digital clubbing present. Lower extremities: No edema. JVD: Absent.

---

PULMONARY FUNCTION TESTS

FVC: 61% predicted. FEV1: 64% predicted. FEV1/FVC: 0.86. Total lung capacity: 63% predicted. DLCO: 44% predicted.

---

DIAGNOSTIC RESULTS

High-resolution CT chest: Bilateral basal and subpleural reticular abnormalities with traction bronchiectasis and honeycombing. No focal lobar consolidation. No pleural effusion.

---

SIX-MINUTE WALK TEST

Before walking: SpO2 95% RA, HR 88/min, Dyspnea Mild.
During walking: SpO2 82% RA, HR 116/min, Dyspnea Marked.
Test discontinued because of significant oxygen desaturation and dyspnea.

---

For each finding, classify whether it primarily supports Restrictive Interstitial Lung Disease, Obstructive Lung Disease, or is Nonspecific Alone.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Restrictive ILD',
      'Obstructive Disease',
      'Nonspecific Alone'
    ],

    matrixRows: [
      {
        rowText: 'FVC 61% predicted with TLC 63% predicted',
        correctColumns: [0]
      },
      {
        rowText: 'FEV1/FVC 0.86',
        correctColumns: [0]
      },
      {
        rowText: 'DLCO 44% predicted',
        correctColumns: [0]
      },
      {
        rowText: 'Fine dry bibasilar inspiratory crackles',
        correctColumns: [0]
      },
      {
        rowText: 'HR 116/min during exertion',
        correctColumns: [2]
      },
      {
        rowText: 'Honeycombing on HRCT',
        correctColumns: [0]
      },
      {
        rowText: 'Marked exertional oxygen desaturation',
        correctColumns: [0]
      },
      {
        rowText: 'Persistent expiratory wheezing with prolonged expiration',
        correctColumns: [1]
      }
    ],

    rationale: `**Major Concept:**

This client demonstrates a restrictive interstitial pulmonary pattern, not the airflow-obstruction pattern expected with diseases such as COPD.

The key is to integrate symptoms, physical examination, pulmonary function tests, gas-transfer capacity, HRCT findings, and response to exertion into a single cohesive pattern.

---

**Correct — Reduced FVC and TLC (Restrictive ILD):**

The client's FVC = 61% predicted and TLC = 63% predicted are both reduced. A decreased total lung capacity supports a restrictive ventilatory defect. In pulmonary fibrosis, stiff fibrotic lungs cannot expand normally.

Fibrosis \u2192 Lung compliance decreases \u2192 Lungs become stiff \u2192 Expansion becomes difficult \u2192 Lung volumes decrease.

This differs from obstructive disease, where air trapping may produce increased residual volume and sometimes increased total lung capacity.

---

**Correct — FEV1/FVC 0.86 (Restrictive ILD):**

This is an important NCLEX distinction. The FEV1 is reduced. The FVC is also reduced. But they have fallen proportionally enough that the ratio remains preserved or elevated. That supports restriction.

Restrictive pattern: FEV1 \u2193, FVC \u2193, FEV1/FVC \u2192 normal or increased, TLC \u2193.
Obstructive pattern: FEV1 falls disproportionately, therefore FEV1/FVC \u2192 decreased.

The candidate who sees \u201cFEV1 64%\u201d and immediately selects COPD is missing the pattern.

---

**Correct — DLCO 44% predicted (Restrictive ILD):**

DLCO evaluates the lung's ability to transfer gas across the alveolar-capillary interface. A substantially reduced DLCO supports impaired gas transfer. With interstitial fibrosis, the alveolar-capillary interface is altered \u2192 effective diffusion becomes impaired \u2192 oxygen transfer becomes increasingly difficult. This is particularly important during exercise, when the shortened transit time through pulmonary capillaries further limits gas exchange.

---

**Correct — Fine Dry Inspiratory Crackles (Restrictive ILD):**

Clients with pulmonary fibrosis commonly develop fine inspiratory crackles, often described clinically as having a \u201cVelcro-like\u201d quality. They are especially characteristic when heard at the lung bases in a client with progressive exertional dyspnea and restrictive physiology. This differs from the prominent expiratory wheezing commonly associated with obstructive airway narrowing.

---

**Nonspecific — HR 116/min During Exertion (Nonspecific Alone):**

A heart rate of 116/min during exertion tells the nurse that the client is experiencing physiologic stress. But tachycardia alone does not identify the pulmonary disorder. It can occur with hypoxemia, deconditioning, anemia, fever, anxiety, cardiac disease, and many other conditions. Never diagnose the disease from a compensatory response alone.

---

**Correct — Honeycombing on HRCT (Restrictive ILD):**

This is one of the strongest structural clues in the case. The HRCT demonstrates basal abnormalities, subpleural distribution, reticulation, traction bronchiectasis, and honeycombing. This pattern strongly supports fibrotic interstitial lung disease in the clinical context presented. Honeycombing reflects advanced architectural distortion of lung tissue.

---

**Correct — Marked Exertional Oxygen Desaturation (Restrictive ILD):**

This client starts with SpO2 95% at rest and falls to 82% during walking. At rest, there may be enough time and reserve for oxygen transfer to maintain a relatively acceptable saturation. During exercise, cardiac output increases \u2192 blood moves through the pulmonary capillary circulation more rapidly \u2192 oxygen demand increases \u2192 the diseased alveolar-capillary interface cannot adequately compensate \u2192 hypoxemia becomes much more apparent. Therefore, a normal resting SpO2 does not mean gas exchange is normal.

---

**Correct — Persistent Expiratory Wheezing With Prolonged Expiration (Obstructive Disease):**

This finding would point more strongly toward obstructive airway disease. In diseases such as COPD or asthma, airway resistance increases \u2192 expiratory airflow becomes limited \u2192 expiration becomes prolonged \u2192 wheezing may occur. That is different from the predominant restrictive physiology in this chart.

---

**Closest Distractor — COPD:**

Why is COPD tempting? The client has dyspnea, abnormal pulmonary function tests, exercise intolerance, and a remote smoking history. But examine the pattern. COPD should make you look for reduced FEV1/FVC, airflow obstruction, prolonged expiration, wheezing, and hyperinflation or air trapping.

Instead, this client has: FEV1/FVC 0.86 (preserved), low TLC, low FVC, markedly reduced DLCO, fine inspiratory crackles, clubbing, and HRCT honeycombing. That is a very different respiratory fingerprint.

---

**Nursing Exam Keys Reasoning:**

What is the REAL problem? This client is not primarily struggling to push air through narrowed bronchi. The problem is that the lungs have become stiff and inefficient at transferring oxygen.

Think of obstructive disease as: \u201cAir has trouble getting OUT.\u201d
Think of restrictive fibrotic disease as: \u201cThe lungs have trouble EXPANDING.\u201d
Then add the second problem: \u201cThe damaged interstitium makes oxygen transfer difficult.\u201d

That explains why the client can look relatively stable while sitting but become profoundly hypoxemic during activity.

---

**Nursing Exam Keys PFT Trap:**

Do not diagnose obstructive versus restrictive disease from the FEV1 alone. Look at the relationship.

This client: FEV1 \u2193, FVC \u2193, FEV1/FVC preserved/high, TLC \u2193 \u2192 Restrictive pattern.
Classic obstruction: FEV1 markedly \u2193, FVC normal or \u2193, FEV1/FVC \u2193 \u2192 Obstructive pattern.

A reduced FVC alone does not definitively prove restriction. A reduced TLC confirms the restrictive physiology more directly.

---

**Nursing Exam Keys Oxygenation Trap:**

The client's resting saturation is 95%. That number looks reassuring. But during walking: 82%. The disease reveals itself under increased physiologic demand. This is why assessment of a client with chronic pulmonary disease should include questions such as: \u201cWhat happens when you walk?\u201d \u201cCan you climb stairs?\u201d \u201cDo you have to stop to catch your breath?\u201d \u201cWhat activities can you no longer perform?\u201d

A resting snapshot may hide a major loss of pulmonary reserve.

---

**Nursing Exam Keys Final Takeaway:**

Recognize the pattern: progressive exertional dyspnea, dry cough, fine bibasilar inspiratory crackles, digital clubbing, low FVC, low TLC, preserved/high FEV1/FVC, low DLCO, honeycombing, and severe exertional desaturation \u2192 FIBROTIC INTERSTITIAL LUNG DISEASE WITH RESTRICTIVE PHYSIOLOGY.

The biggest trap is assuming: \u201cThe oxygen saturation is normal, so gas exchange must be okay.\u201d Not necessarily. Always ask: Normal under what conditions? At rest, this client compensates. Under exertion, the lack of pulmonary reserve becomes obvious.`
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
