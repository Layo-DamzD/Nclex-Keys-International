/**
 * Insert RN Standalone Matrix: Pulmonary Hypertension / Right Ventricular Failure
 * 
 * Case 23 of 50 — Nursing Exam Keys platform
 * Standalone NGN matrix question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PulmHTN_Matrix.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PulmHTN_Matrix.js --apply       # insert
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

    questionText: `A 46-year-old client with pulmonary arterial hypertension diagnosed 3 years ago and followed by a specialty clinic presents with worsening shortness of breath for 2 weeks and near-syncope with walking. History includes systemic sclerosis, GERD, and Raynaud phenomenon. Home medications include a pulmonary vasodilator regimen and a prescribed diuretic. Spouse reports progressive ankle and abdominal swelling. Denies fever, productive cough, or recent respiratory infection.

Assessment: T 36.8\u00B0C, HR 118, RR 28, BP 92/58, SpO2 88% on room air. Neck veins distended. Breath sounds clear in upper fields with faint bibasilar crackles. Pronounced S2. 3+ bilateral lower-extremity edema. Abdomen distended; liver edge palpable below the right costal margin. Severe fatigue and lightheadedness sitting forward. Cool hands and feet with delayed capillary refill.

Labs: BNP markedly elevated, creatinine mildly increased, lactate 2.8, hemoglobin 14.1, WBC 7,600.
ECG: Sinus tachycardia with right ventricular strain pattern.
Echo: Markedly enlarged right ventricle, reduced RV systolic function, flattened interventricular septum, relatively small left ventricular filling volume, no large pericardial effusion.
Client becomes more dyspneic while speaking. SpO2 84%, BP 86/54.

For each finding below, indicate whether it primarily supports Acute Decompensated Right Ventricular Failure From Severe Pulmonary Hypertension or Left-Sided Cardiogenic Pulmonary Edema.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Right Ventricular Failure From Pulmonary Hypertension',
      'Left-Sided Cardiogenic Pulmonary Edema'
    ],

    matrixRows: [
      {
        rowText: 'Markedly enlarged right ventricle',
        rowLabel: 'Markedly enlarged right ventricle',
        correctColumns: [0]
      },
      {
        rowText: 'Distended neck veins',
        rowLabel: 'Distended neck veins',
        correctColumns: [0]
      },
      {
        rowText: 'Hepatomegaly and abdominal distention',
        rowLabel: 'Hepatomegaly and abdominal distention',
        correctColumns: [0]
      },
      {
        rowText: 'Severe peripheral edema',
        rowLabel: 'Severe peripheral edema',
        correctColumns: [0]
      },
      {
        rowText: 'Relatively clear lungs despite severe dyspnea',
        rowLabel: 'Relatively clear lungs despite severe dyspnea',
        correctColumns: [0]
      },
      {
        rowText: 'Flattened interventricular septum',
        rowLabel: 'Flattened interventricular septum',
        correctColumns: [0]
      },
      {
        rowText: 'Small left ventricular filling volume',
        rowLabel: 'Small left ventricular filling volume',
        correctColumns: [0]
      },
      {
        rowText: 'Diffuse bilateral crackles with pink frothy sputum',
        rowLabel: 'Diffuse bilateral crackles with pink frothy sputum',
        correctColumns: [1]
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

**Major Concept**: This client has acute decompensated right ventricular (RV) failure from severe pulmonary hypertension — NOT left-sided heart failure. The critical distinction: blood backs up into the systemic venous circulation (JVD, hepatomegaly, ascites, peripheral edema) while the left ventricle is underfilled due to reduced forward pulmonary blood flow. The LV has not failed — it simply receives too little blood.

**Why the lungs are relatively clear**: Dyspnea in RV failure results from reduced pulmonary blood flow efficiency, limited cardiac output, and impaired oxygen delivery — NOT from alveolar fluid accumulation. Clear lung fields in a client with severe dyspnea should NOT reassure the nurse. The hypoxemia (SpO2 88% \u2192 84%) and tachypnea (RR 28) are driven by low cardiac output and ventilation-perfusion mismatch, not pulmonary edema. This is the opposite pathophysiology of left-sided failure, where fluid transudates into alveoli causing crackles and frothy sputum.

**Septal flattening (ventricular interdependence)**: The markedly elevated RV pressure pushes the interventricular septum leftward into the LV cavity during systole. This impairs LV filling and further reduces cardiac output — creating a vicious cycle. Ventricular interdependence is a hallmark of RV pressure overload from pulmonary hypertension and is not a feature of isolated left-sided heart failure.

**Small LV filling volume**: In RV failure from pulmonary hypertension, the RV cannot push blood through the pulmonary circulation effectively. Less blood reaches the left atrium and left ventricle, so the LV is underfilled — not overloaded. This directly contradicts left-sided heart failure, where the LV fails to eject, causing volume overload and backward congestion into the lungs.

**Systemic venous congestion pattern**: JVD \u2192 hepatomegaly with abdominal distention \u2192 bilateral lower-extremity edema. This is the classic systemic venous backup sequence of RV failure. The right heart cannot accept venous return, so blood congests in the systemic venous system. The liver becomes engorged (hepatomegaly), peripheral veins distend (pitting edema), and the abdomen accumulates fluid (ascites). In left-sided heart failure, the congestion pattern is pulmonary (crackles, orthopnea, pink frothy sputum) rather than systemic.

**Closest Distractor Analysis**:

Left-sided cardiogenic pulmonary edema is the closest distractor because this client shares several overlapping features with left-sided failure: dyspnea, hypoxemia, elevated BNP, edema, hypotension, and tachycardia. Many test-takers will be tempted to classify findings under left-sided failure because of these shared features. The NCLEX distinction is the anatomical distribution of congestion: JVD, liver congestion, and peripheral edema with relatively clear lungs = systemic venous backup from RV failure. A large failing RV, septal flattening, and small LV filling volume confirm the right-sided origin.

The single row that belongs to left-sided cardiogenic pulmonary edema \u2014 diffuse bilateral crackles with pink frothy sputum \u2014 is the classic hallmark of pulmonary fluid transudation from LV failure. Its absence in this client (lungs are relatively clear) is itself a key diagnostic clue.

**Critical Safety Point**: Do not abruptly interrupt continuous pulmonary vasodilator therapy (e.g., IV epoprostenol, treprostinil). Rebound pulmonary hypertension from sudden withdrawal can be rapidly life-threatening. These medications require weaning under close hemodynamic monitoring.

**Fluid Management Trap**: Systemic veins are congested because the RV cannot move blood forward, BUT the LV is underfilled. The nurse must understand this paradox. Aggressive IV fluid administration worsens RV dilation and further impairs LV filling through septal shift. Excessive diuresis reduces preload and can collapse cardiac output further. Fluid management in RV failure requires careful hemodynamic balance \u2014 neither flooding the RV nor starving it of preload.`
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
