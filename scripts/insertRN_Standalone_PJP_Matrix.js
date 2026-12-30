/**
 * Insert RN Standalone Matrix: Pneumocystis jirovecii Pneumonia / Acute Hypoxemia
 * 
 * Case Study 35 of 50 — Nursing Exam Keys platform
 * Standalone NGN matrix question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PJP_Matrix.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_PJP_Matrix.js --apply       # insert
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

    questionText: `A 38-year-old client is admitted with several weeks of worsening shortness of breath, fever, and a persistent dry cough. The client reports profound fatigue and says breathing becomes much harder with even minimal activity.

Medical History:
HIV status: Positive
Antiretroviral therapy: Stopped approximately 1 year ago
Previous opportunistic infection: None documented
Smoking: Denies
Chronic lung disease: None
Current symptoms: Progressive dyspnea, dry cough, fever, fatigue
Symptom duration: Approximately 3 weeks

Nurses' Notes — 0800: Client awake and oriented. States, \u201cI thought I had a cold, but I keep getting more short of breath.\u201d Dry cough noted. Client denies purulent sputum and pleuritic chest pain.
Nurses' Notes — 0815: Client stands and walks several steps toward the bathroom with assistance. Becomes markedly dyspneic and tachypneic. Activity stopped and client returned to bed.

Vital Signs — 0800:
T 38.2\u00B0C | HR 104/min | RR 24/min | BP 116/70 mmHg | SpO2 92% RA at rest

Laboratory Results:
WBC 5,100/mm\u00B3 | Hemoglobin 11.7 g/dL | Platelets 186,000/mm\u00B3 | LDH Elevated | CD4 count 38 cells/mm\u00B3 | HIV viral load Elevated

Diagnostic Results:
Chest imaging: Diffuse bilateral ground-glass/interstitial pulmonary opacities. No focal lobar consolidation or pleural effusion.
Respiratory specimen testing: Pneumocystis jirovecii detected.

Respiratory Assessment:
Cough: Dry, nonproductive
Respiratory effort at rest: Mildly increased
Breath sounds: Fine bilateral crackles
Wheezing: Absent
Secretions: Minimal
Mental status: Alert and oriented

Activity Response — 0815:
Rest \u2192 SpO2 92% RA | HR 104/min | RR 24/min | Dyspnea Moderate
After Brief Ambulation \u2192 SpO2 81% RA | HR 128/min | RR 36/min | Dyspnea Severe

For each finding, classify it as Supports Pneumocystis jirovecii Pneumonia (PJP), More Characteristic of Typical Bacterial Pneumonia, or Nonspecific Alone.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Supports PJP',
      'More Characteristic of Typical Bacterial Pneumonia',
      'Nonspecific Alone'
    ],

    matrixRows: [
      {
        rowText: 'CD4 count 38 cells/mm\u00B3',
        correctColumns: [0]
      },
      {
        rowText: 'Progressive symptoms over several weeks',
        correctColumns: [0]
      },
      {
        rowText: 'Persistent dry cough',
        correctColumns: [0]
      },
      {
        rowText: 'Diffuse bilateral ground-glass/interstitial opacities',
        correctColumns: [0]
      },
      {
        rowText: 'Marked exertional desaturation',
        correctColumns: [0]
      },
      {
        rowText: 'Focal lobar consolidation with purulent sputum',
        correctColumns: [1]
      },
      {
        rowText: 'Temperature 38.2\u00B0C',
        correctColumns: [2]
      },
      {
        rowText: 'HR 104/min',
        correctColumns: [2]
      }
    ],

    rationale: `**Major Concept:** Differentiating Pneumocystis jirovecii pneumonia from typical bacterial pneumonia in an immunocompromised client — and recognizing that resting SpO2 can dramatically underrepresent the severity of gas-exchange impairment.

The client has confirmed PJP, an opportunistic pulmonary infection strongly associated with advanced cellular immunosuppression. The pattern is different from the classic presentation of an acute focal bacterial pneumonia: advanced immunosuppression, subacute progressive dyspnea, dry cough, diffuse bilateral pulmonary involvement, and significant hypoxemia especially with exertion.

**Correct — CD4 Count 38 Cells/mm\u00B3 \u2192 Supports PJP**

This is one of the strongest contextual cues. A very low CD4 count indicates severe impairment of cell-mediated immunity and substantially increases susceptibility to opportunistic infections such as PJP. The client also stopped antiretroviral therapy approximately one year ago and has an elevated viral load, making the immune status clinically meaningful rather than incidental. Nursing Exam Keys Reasoning: Do not look at \u201cHIV positive\u201d and automatically choose every opportunistic infection. Ask: How immunocompromised is the client? The CD4 count helps answer that question.

**Correct — Progressive Symptoms Over Several Weeks \u2192 Supports PJP**

PJP commonly has a more subacute presentation than typical acute bacterial pneumonia. This client has experienced worsening symptoms for approximately 3 weeks with a pattern of increasing dyspnea, persistent dry cough, progressive exercise intolerance, and increasing hypoxemia. Compare this with many typical bacterial pneumonias, which may present more abruptly with fever, productive cough, focal findings, and lobar consolidation.

**Correct — Persistent Dry Cough \u2192 Supports PJP**

The client has a persistent nonproductive cough, supporting the overall PJP pattern. A bacterial pneumonia may more commonly produce purulent respiratory secretions, although clinical presentations can vary. The important point is not \u201cdry cough = automatically PJP\u201d — it is dry cough + severe immunosuppression + subacute dyspnea + diffuse infiltrates = highly concerning for PJP.

**Correct — Diffuse Bilateral Ground-Glass/Interstitial Opacities \u2192 Supports PJP**

The imaging pattern is highly supportive in this clinical context. Instead of one focal lobe being densely consolidated, the disease involves both lungs diffusely. This fits the widespread gas-exchange impairment seen with PJP. While the imaging finding alone is not perfectly specific, here respiratory specimen testing also detects Pneumocystis jirovecii, confirming the diagnosis.

**Correct — Marked Exertional Desaturation \u2192 Supports PJP**

This is a major respiratory clue. At rest SpO2 = 92%, but after only a few steps SpO2 = 81%. The client\u2019s limited gas-exchange reserve becomes dramatically apparent during exertion. Activity increases oxygen demand, cardiac output rises, the diseased lungs must transfer more oxygen, gas-exchange abnormalities limit compensation, and hypoxemia becomes more pronounced. This client should not be encouraged to \u201cpush through\u201d the activity. Severe exertional desaturation requires prompt intervention and reassessment.

**Incorrect — Focal Lobar Consolidation With Purulent Sputum \u2192 More Characteristic of Typical Bacterial Pneumonia**

This pattern would point more strongly toward typical bacterial pneumonia: acute illness, productive cough, purulent sputum, focal crackles, and lobar consolidation. That differs from this client\u2019s diffuse, subacute, relatively nonproductive presentation.

**Nonspecific — Temperature 38.2\u00B0C**

Fever supports infection or inflammation but does not identify the organism. It may occur with PJP, bacterial pneumonia, tuberculosis, viral infection, and numerous other conditions. Never diagnose the specific infection from fever alone.

**Nonspecific — HR 104/min**

Tachycardia indicates physiologic stress but does not identify the cause. Possible contributors include fever, hypoxemia, dehydration, anxiety, pain, and infection. Compensation is not diagnosis.

**Closest Distractor (Typical Bacterial Pneumonia):**

Why is bacterial pneumonia tempting? The client has fever, dyspnea, crackles, hypoxemia, and abnormal chest imaging. But compare the patterns.

PJP Pattern: Severe cellular immunosuppression, subacute progression, dry cough, diffuse bilateral ground-glass/interstitial changes, marked exertional hypoxemia.

Typical Bacterial Pattern: Often more acute, productive/purulent cough, more focal pulmonary findings, focal/lobar consolidation may occur.

The immune status and respiratory pattern make PJP far more coherent in this case.

**Nursing Exam Keys Reasoning:**

What is the REAL respiratory danger? It is easy to focus on \u201cthe client has an opportunistic infection,\u201d but NCLEX priority reasoning goes further: What can kill this client? Progressive hypoxemic respiratory failure. Look at the activity response — the client walks only a few steps, SpO2 falls to 81%, RR rises to 36, and severe dyspnea develops. That means pulmonary reserve is extremely limited. The client may appear much less ill while lying quietly in bed than the gas-exchange impairment actually warrants.

**Nursing Exam Keys Resting SpO\u2082 Trap:**

A common mistake is \u201cSpO2 92% isn\u2019t that terrible.\u201d But that is only the resting measurement. Rest: 92%. Minimal exertion: 81%. The change matters. Whenever a respiratory client\u2019s symptoms are strongly activity-dependent, compare resting oxygenation with exertional oxygenation. A client can compensate at rest and rapidly decompensate when oxygen demand rises.

**Nursing Exam Keys Treatment Connection:**

PJP requires targeted antimicrobial therapy. For moderate-to-severe disease, clinicians also assess the degree of hypoxemia because this can affect additional treatment decisions, including whether adjunctive corticosteroid therapy is indicated. For the nurse, immediate priorities include supporting oxygenation, monitoring respiratory effort, reducing unnecessary oxygen-demanding activity during significant hypoxemia, administering prescribed therapy, and watching for progression toward respiratory failure. Do not allow diagnostic treatment details to distract from ABCs.

**Nursing Exam Keys Immunocompromised Client Pearl:**

An immunocompromised client may not always mount the dramatic inflammatory findings expected in an immunocompetent client. A normal or near-normal total WBC count does not rule out a serious opportunistic infection. This client\u2019s WBC is 5,100/mm\u00B3, yet the client has significant pulmonary disease. The immune system\u2019s inability to produce a dramatic response can itself alter how infection appears.

**Nursing Exam Keys Final Takeaway:**

Recognize the cluster: Advanced HIV with very low CD4 count \u2192 subacute progressive dyspnea \u2192 dry cough \u2192 diffuse bilateral ground-glass/interstitial opacities \u2192 resting hypoxemia \u2192 profound exertional desaturation. Think: PNEUMOCYSTIS JIROVECII PNEUMONIA. And remember: A client who looks relatively comfortable while lying in bed can still have very little respiratory reserve. Do not judge pulmonary severity from one resting SpO\u2082.`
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
