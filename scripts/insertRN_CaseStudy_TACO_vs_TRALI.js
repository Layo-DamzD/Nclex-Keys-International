/**
 * Insert RN Case Study 46: Pulmonary Edema After Blood Transfusion — TACO vs TRALI
 * 
 * 6-Layer NGN Case Study with SATA, Matrix, Cloze Dropdown, MC, Fill-Blank, and Drag-Drop.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_TACO_vs_TRALI.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_TACO_vs_TRALI.js --apply       # insert
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// ── Sections ──
const sections = [
  {
    sectionId: 'layer1-initial',
    title: 'Pre-Transfusion Assessment',
    content: `A 76-year-old client with chronic kidney disease and heart failure is hospitalized for symptomatic anemia.

The client reports increasing fatigue, dyspnea on exertion, and generalized weakness over the past several weeks.

Current vital signs and assessment findings:
Hemoglobin: 6.8 g/dL
Blood pressure: 138/76 mmHg
Heart rate: 92/min
Respiratory rate: 18/min
Oxygen saturation: 95% on room air
Bilateral breath sounds: clear
Bilateral ankle edema: 1+
Urine output: averaged 30 mL/hr over the previous 8 hours

The health care provider prescribes 2 units of packed red blood cells to be transfused.`,
    versions: [{ label: 'Pre-Transfusion Assessment', content: '' }]
  },
  {
    sectionId: 'layer2-reaction',
    title: 'Transfusion Reaction',
    content: `The first unit of packed red blood cells is infusing. Approximately 90 minutes into the transfusion, about 280 mL has been infused.

The client reports increasing shortness of breath.

Current findings:
Respiratory rate: 28/min
Heart rate: 110/min
Blood pressure: 172/92 mmHg (increased from 138/76 mmHg)
Oxygen saturation: 88% (decreased from 95%)
New bilateral crackles on auscultation
Jugular venous distention present
Ankle edema has increased from 1+ to 2+
The client states, "I can't breathe when I lie back" (orthopnea).`,
    versions: [{ label: 'Transfusion Reaction', content: '' }]
  },
  {
    sectionId: 'layer3-differentiation',
    title: 'Diagnostic Differentiation',
    content: `The transfusion is stopped immediately.

Chest radiograph: new bilateral pulmonary edema.
BNP: markedly increased from baseline.
Blood pressure: 168/90 mmHg
Jugular venous distention: present

Notable absences:
No fever
No chills
No urticaria
No flank pain
No hypotension

The health care provider suspects transfusion-associated circulatory overload (TACO).`,
    versions: [{ label: 'Diagnostic Differentiation', content: '' }]
  },
  {
    sectionId: 'layer4-crisis',
    title: 'Severe Deterioration',
    content: `The client's condition continues to worsen despite stopping the transfusion.

Current findings:
Respiratory rate: 34/min
Oxygen saturation: 82%
Blood pressure: 176/94 mmHg
Heart rate: 122/min
Severe orthopnea — the client cannot tolerate lying back at all
Diffuse bilateral crackles on auscultation
Jugular venous distention present
The client appears anxious and is unable to speak in full sentences

The transfusion remains stopped.
Prescribed supplemental oxygen and IV diuretic are available.`,
    versions: [{ label: 'Severe Deterioration', content: '' }]
  },
  {
    sectionId: 'layer5-medication',
    title: 'Diuretic Prescription',
    content: `Furosemide 0.5 mg/kg IV is prescribed.

Client weight: 154 lb.

Available: furosemide 10 mg/mL.`,
    versions: [{ label: 'Diuretic Prescription', content: '' }]
  },
  {
    sectionId: 'layer6-recovery',
    title: 'Recovery',
    content: `Several hours after treatment:

The client is alert and cooperative.
Respiratory rate: 20/min
Heart rate: 88/min
Blood pressure: 136/76 mmHg
Oxygen saturation: 95% on low-flow oxygen
Orthopnea: markedly improved
Bilateral crackles: decreased
Jugular venous distention: decreased
Urine output: increased after diuretic administration
Peripheral edema: improving
Repeat imaging shows improving pulmonary edema`,
    versions: [{ label: 'Recovery', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings increase this client\'s risk for developing transfusion-associated circulatory overload (TACO)? Select all that apply.',
    options: [
      'A. Age 76 years',
      'B. Chronic kidney disease',
      'C. Heart failure',
      'D. Reduced urine output',
      'E. Two units of packed red blood cells prescribed',
      'F. Hemoglobin 6.8 g/dL'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Transfusion-associated circulatory overload (TACO) occurs when the cardiovascular system cannot accommodate the intravascular volume load from a blood transfusion. The result is hydrostatic pulmonary edema — fluid is pushed into the pulmonary interstitium and alveoli because circulatory pressure exceeds the capacity of the pulmonary vasculature and the heart to manage the additional volume.

The nurse must identify risk factors before the transfusion begins so that appropriate precautions can be taken.

A. Age 76 years — Advanced age is an independent risk factor for TACO. Aging is associated with reduced cardiac reserve, decreased ventricular compliance, and reduced renal ability to excrete excess fluid. Elderly clients are less able to compensate when an additional volume load is introduced.

B. Chronic kidney disease — The kidneys play a central role in sodium and water excretion. A client with chronic kidney disease has impaired ability to eliminate excess fluid. When a blood transfusion adds intravascular volume, the kidneys may not respond adequately by increasing urine output, contributing to volume overload.

C. Heart failure — Heart failure directly impairs the heart's ability to manage increased preload. A failing heart cannot effectively pump the additional volume from a transfusion, leading to increased pulmonary capillary hydrostatic pressure and fluid transudation into the lungs. This is one of the strongest risk factors for TACO.

D. Reduced urine output — A urine output of 30 mL/hr is at the lower end of normal and suggests the kidneys are not clearing fluid effectively. In a client already receiving IV volume, reduced urine output increases the likelihood that the transfused volume will accumulate in the vascular space and contribute to circulatory overload.

E. Two units of packed red blood cells prescribed — Each unit of pRBCs adds approximately 250 to 300 mL of intravascular volume. Two units therefore add a substantial volume load. For a client with multiple cardiac and renal risk factors, receiving multiple units increases TACO risk compared to a single unit. The total volume, the infusion rate, and the client's ability to compensate all contribute.

F. Hemoglobin 6.8 g/dL is incorrect. The low hemoglobin explains why the transfusion is clinically indicated, but it does not increase the risk of TACO. Anemia does not impair the cardiovascular system's ability to handle volume. In fact, severe chronic anemia may be associated with a high-output cardiac state, but the anemia itself is not a TACO risk factor.

The key distinction: identify what makes the client vulnerable to volume overload, not what makes the transfusion necessary. The NCLEX nurse thinks ahead — before hanging blood, the nurse considers which clients may not tolerate the volume.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it supports TACO or is nonspecific.',
    matrixColumns: [
      'Supports TACO',
      'Nonspecific'
    ],
    matrixRows: [
      { rowText: 'New dyspnea during transfusion', rowLabel: 'New dyspnea during transfusion', correctColumns: [0] },
      { rowText: 'Rising blood pressure', rowLabel: 'Rising blood pressure', correctColumns: [0] },
      { rowText: 'Jugular venous distention', rowLabel: 'Jugular venous distention', correctColumns: [0] },
      { rowText: 'Increasing peripheral edema', rowLabel: 'Increasing peripheral edema', correctColumns: [0] },
      { rowText: 'New bilateral crackles', rowLabel: 'New bilateral crackles', correctColumns: [0] },
      { rowText: 'Orthopnea', rowLabel: 'Orthopnea', correctColumns: [0] },
      { rowText: 'Tachycardia', rowLabel: 'Tachycardia', correctColumns: [1] },
      { rowText: 'SpO2 88%', rowLabel: 'SpO2 88%', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial', 'layer2-reaction'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The nurse must distinguish findings that specifically support TACO from findings that can occur in many conditions, including other transfusion reactions.

New dyspnea during transfusion — Supports TACO. The temporal relationship to the transfusion is critical. Dyspnea that develops during or shortly after blood product administration, in a client with known cardiac and renal risk factors, is consistent with volume overload from the transfused volume.

Rising blood pressure — Supports TACO. Hypertension is a hallmark feature of TACO because the circulatory system is overloaded with volume. Increased intravascular volume increases venous return, preload, and cardiac output, which raises arterial blood pressure. This finding helps distinguish TACO from TRALI, which typically presents with hypotension or normotension.

Jugular venous distention — Supports TACO. JVD reflects elevated central venous pressure from volume overload. It is direct evidence that the cardiovascular system is volume-loaded beyond its normal capacity. This is a classic sign of circulatory congestion.

Increasing peripheral edema — Supports TACO. Worsening edema in a client receiving IV volume supports that the additional fluid is not being adequately managed by the cardiovascular and renal systems. This finding reinforces the volume-overload mechanism.

New bilateral crackles — Supports TACO. Bilateral crackles indicate fluid in the alveoli, consistent with hydrostatic pulmonary edema from elevated pulmonary capillary pressure. This is a primary clinical manifestation of TACO.

Orthopnea — Supports TACO. The inability to breathe when lying flat is caused by increased venous return in the supine position, which further increases pulmonary capillary pressure in a client who is already volume-overloaded. Orthopnea is a classic finding in volume-overload states.

Tachycardia — Nonspecific. Although tachycardia can occur with TACO as a compensatory response to decreased cardiac output or hypoxemia, tachycardia is also a feature of many other transfusion reactions, including febrile reactions, allergic reactions, hemolytic reactions, septic reactions, and TRALI. Tachycardia alone does not point to a specific mechanism.

SpO2 88% — Nonspecific. Hypoxemia can result from pulmonary edema caused by TACO, but hypoxemia is also present in TRALI, pulmonary embolism, aspiration, and many other conditions. Hypoxemia is an important clinical finding, but it does not differentiate between TACO and other causes of pulmonary deterioration.

The closest distractor pattern is TRALI, which can also cause dyspnea, hypoxemia, and bilateral pulmonary opacities. However, TRALI is a noncardiogenic permeability edema — the capillary membrane becomes leaky due to an inflammatory response to donor antibodies. TRALI typically presents with hypotension, fever, and no evidence of volume overload. The hemodynamic and volume-overload findings — hypertension, JVD, worsening edema, and orthopnea — are what point specifically to TACO.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the statement.',
    clozeTemplate: "The client's findings are most consistent with {{blank1}} because the client demonstrates evidence of {{blank2}}. The finding that most strongly helps distinguish this condition from TRALI is {{blank3}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'TACO',
          'TRALI',
          'acute hemolytic transfusion reaction'
        ],
        optionsText: '',
        correctAnswer: 'TACO'
      },
      {
        key: 'blank2',
        options: [
          'circulatory volume overload with hydrostatic pulmonary edema',
          'noncardiogenic permeability pulmonary edema without volume overload',
          'acute intravascular red-cell destruction'
        ],
        optionsText: '',
        correctAnswer: 'circulatory volume overload with hydrostatic pulmonary edema'
      },
      {
        key: 'blank3',
        options: [
          'evidence of circulatory congestion such as hypertension and JVD',
          'the presence of hypoxemia',
          'the development of bilateral pulmonary opacities'
        ],
        optionsText: '',
        correctAnswer: 'evidence of circulatory congestion such as hypertension and JVD'
      }
    ],
    correctAnswer: {
      blank1: 'TACO',
      blank2: 'circulatory volume overload with hydrostatic pulmonary edema',
      blank3: 'evidence of circulatory congestion such as hypertension and JVD'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer2-reaction', 'layer3-differentiation'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This question requires the nurse to synthesize clinical findings into a diagnosis and understand the pathophysiologic mechanism that distinguishes TACO from TRALI.

TACO and TRALI are the two most common causes of transfusion-related acute pulmonary edema. Both can present with dyspnea, hypoxemia, and bilateral pulmonary infiltrates. Distinguishing between them is clinically important because the management and implications differ.

TACO is caused by circulatory volume overload. The transfused blood products add intravascular volume. In a client with limited cardiac or renal reserve, the cardiovascular system cannot accommodate this additional volume. The result is increased venous return, increased preload, increased pulmonary capillary hydrostatic pressure, and transudation of fluid into the pulmonary interstitium and alveoli. This is hydrostatic pulmonary edema — fluid is pushed through the capillary wall by excessive pressure.

TRALI is caused by an inflammatory response. Donor antibodies or bioactive lipids activate neutrophils in the recipient's pulmonary vasculature. The activated neutrophils cause endothelial damage and increased capillary permeability. Fluid leaks into the lungs because the capillary wall becomes abnormally permeable, not because hydrostatic pressure is elevated. This is noncardiogenic permeability pulmonary edema.

The key clinical distinction is the presence or absence of circulatory volume overload. This client has hypertension (BP 172/92, then 168/90), jugular venous distention, worsening peripheral edema, and orthopnea. These findings indicate that the circulatory system is overloaded. TRALI typically presents with hypotension or normotension, fever, and no signs of systemic volume overload. The absence of fever and chills also helps exclude febrile and hemolytic reactions.

Acute hemolytic transfusion reaction is incorrect because there is no fever, no chills, no flank pain, no hemoglobinuria, and no hypotension. Hemolytic reactions involve intravascular destruction of transfused red blood cells, typically due to ABO incompatibility, and present with acute onset of fever, chills, chest pain, hypotension, and hemoglobinuria.

The NCLEX nurse must be able to identify: (1) the most likely diagnosis from the pattern of findings, (2) the pathophysiologic mechanism, and (3) the specific findings that differentiate similar-appearing conditions. The combination of volume-overload signs (hypertension, JVD, edema) in a client with cardiac and renal risk factors receiving a blood transfusion is the classic pattern for TACO.`
  },

  // ── LAYER 4: Take Action — Single Best Answer (MC) ──
  {
    type: 'multiple-choice',
    questionText: 'Which action should the nurse take first?',
    options: [
      'A. Place the client flat and encourage oral fluids.',
      'B. Position the client upright, support oxygenation, and administer prescribed treatment for circulatory overload.',
      'C. Restart the transfusion at half the previous rate because the anemia remains severe.',
      'D. Encourage the client to ambulate to mobilize pulmonary fluid.'
    ],
    correctAnswer: 'B',
    difficulty: 'hard',
    visibleSectionIds: ['layer3-differentiation', 'layer4-crisis'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The transfusion has already been stopped. The immediate problem is severe pulmonary edema with hypoxemia and respiratory distress. The nurse must prioritize the most life-threatening issue, which is respiratory compromise from volume overload.

B. Position the client upright, support oxygenation, and administer prescribed treatment for circulatory overload — This is the correct first action. Upright positioning (high Fowler's) reduces venous return, decreases preload, and improves diaphragmatic excursion, which enhances ventilation. Supplemental oxygen addresses the hypoxemia (SpO2 82%). The prescribed IV diuretic (furosemide) promotes diuresis to reduce intravascular volume and relieve pulmonary congestion. These actions directly target the underlying mechanism of TACO: too much volume in a cardiovascular system that cannot handle it.

A. Place the client flat and encourage oral fluids is dangerous. Placing a client with pulmonary edema flat increases venous return and worsens pulmonary congestion. Encouraging oral fluids adds further volume to an already overloaded circulatory system. This action would exacerbate every aspect of the client's deterioration.

C. Restart the transfusion at half the rate is incorrect. The client is in severe respiratory distress from TACO. Restarting any transfusion before the volume overload is resolved and the client's respiratory status stabilizes is unsafe. The anemia, while important, is not the immediate life threat. The priority has shifted to managing the acute respiratory compromise.

D. Encourage ambulation is incorrect. A client with SpO2 82%, respiratory rate 34/min, severe orthopnea, and inability to speak in full sentences cannot safely ambulate. Ambulation would increase oxygen demand and could precipitate further respiratory decompensation. This client needs bed rest with the head of the bed elevated.

The closest distractor is C. A nurse might reason that the anemia is still severe and the client still needs blood. However, NCLEX prioritization requires the nurse to address the most immediate threat to life first. Severe hypoxemia from pulmonary edema takes priority over chronic anemia. Once the volume overload is treated and the client stabilizes, the care team can reassess whether transfusion is still indicated and plan appropriate precautions.

The priority sequence is: stop the transfusion (already done), position upright, support oxygenation, administer diuretic, monitor response, and then reassess the need for further transfusion with precautions.`
  },

  // ── LAYER 5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'Furosemide 0.5 mg/kg IV. Weight 154 lb. Available concentration 10 mg/mL. How many milliliters should the nurse administer? Round to the nearest tenth if necessary. ________ mL',
    options: [],
    correctAnswer: '3.5',
    difficulty: 'hard',
    visibleSectionIds: ['layer5-medication'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Step 1: Convert weight from pounds to kilograms.
154 lb divided by 2.2 = 70 kg.

Step 2: Calculate the prescribed dose in milligrams.
0.5 mg/kg multiplied by 70 kg = 35 mg.

Step 3: Calculate the volume to administer.
35 mg divided by 10 mg/mL = 3.5 mL.

Check: 10 mg/mL multiplied by 3.5 mL = 35 mg. This confirms the calculation.

The nurse should administer 3.5 mL of furosemide 10 mg/mL.`
  },

  // ── LAYER 6: Evaluate Outcomes — Drag-and-Drop / Ordered Response ──
  {
    type: 'drag-drop',
    questionText: 'Place the strategies in the most logical order for reducing the risk of recurrent transfusion-associated circulatory overload if future transfusion is clinically necessary.',
    options: [
      'Reassess whether transfusion remains necessary and evaluate the client\'s current volume status.',
      'Communicate the client\'s previous TACO episode and cardiac/renal risk factors to the care team and blood bank.',
      'Use the minimum transfusion volume necessary according to the prescribed plan.',
      'Administer future blood products at a carefully controlled rate as prescribed for the high-risk client.',
      'Implement prescribed volume-management strategies, such as diuretic therapy when clinically indicated.',
      'Closely monitor respiratory status, blood pressure, oxygenation, intake/output, and signs of circulatory congestion during and after transfusion.'
    ],
    correctAnswer: 'Reassess whether transfusion remains necessary and evaluate the client\'s current volume status.|Communicate the client\'s previous TACO episode and cardiac/renal risk factors to the care team and blood bank.|Use the minimum transfusion volume necessary according to the prescribed plan.|Administer future blood products at a carefully controlled rate as prescribed for the high-risk client.|Implement prescribed volume-management strategies, such as diuretic therapy when clinically indicated.|Closely monitor respiratory status, blood pressure, oxygenation, intake/output, and signs of circulatory congestion during and after transfusion.',
    difficulty: 'hard',
    visibleSectionIds: ['layer6-recovery'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

After a TACO episode, the nurse must understand how to prevent recurrence if a future transfusion becomes necessary. The strategies follow a logical sequence from pre-transfusion assessment through post-transfusion monitoring.

1. Reassess whether transfusion remains necessary and evaluate the client's current volume status — Before any future transfusion, the first step is to determine whether the transfusion is still clinically indicated. The client's condition may have changed. If the hemoglobin has improved or symptoms have resolved, transfusion may no longer be needed. If transfusion is still necessary, the nurse should assess the client's current volume status, including intake and output, weight trends, edema, JVD, breath sounds, and blood pressure. A client who is already volume-overloaded may need diuresis before receiving additional IV volume.

2. Communicate the client's previous TACO episode and cardiac/renal risk factors to the care team and blood bank — The entire care team must be aware of the TACO history. Communication ensures that providers prescribe appropriate precautions, such as slower infusion rates, smaller volumes, or pre-transfusion diuretics. The blood bank may flag the client for modified product preparation. This step creates a safety net before the transfusion begins.

3. Use the minimum transfusion volume necessary according to the prescribed plan — Reducing the total volume of blood products decreases the volume load on the cardiovascular system. A single unit rather than multiple units, or divided doses, may be appropriate for a high-risk client. The nurse follows the prescribed plan while remaining alert to the client's response.

4. Administer future blood products at a carefully controlled rate as prescribed for the high-risk client — Slowing the infusion rate allows more time for the cardiovascular system to accommodate the volume. A controlled rate reduces the acute hemodynamic burden. The nurse should use an infusion pump and follow the prescribed rate precisely. Rapid infusion should be avoided in clients with TACO risk factors.

5. Implement prescribed volume-management strategies, such as diuretic therapy when clinically indicated — Concurrent diuretic therapy may be prescribed to promote fluid removal during or after the transfusion. This helps prevent accumulation of excess intravascular volume. The nurse monitors the response to diuretic therapy, including urine output, blood pressure, and signs of volume depletion.

6. Closely monitor respiratory status, blood pressure, oxygenation, intake/output, and signs of circulatory congestion during and after transfusion — Even with all precautions, TACO can recur. The nurse must monitor continuously during the transfusion and for several hours afterward. Early detection of increasing respiratory rate, decreasing oxygen saturation, rising blood pressure, new crackles, JVD, or worsening edema allows prompt intervention before severe deterioration occurs.

The logical flow is: reassess necessity and current status, communicate risk, minimize volume, control rate, manage volume pharmacologically, and monitor vigilantly. Each step builds on the previous one to create a comprehensive prevention strategy.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'Pulmonary Edema After Blood Transfusion — TACO vs TRALI',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 76-year-old client with chronic kidney disease and heart failure is hospitalized for symptomatic anemia. The provider prescribes 2 units of packed red blood cells.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: TACO vs TRALI ===');
  console.log(APPLY ? 'MODE: APPLY (will insert)' : 'MODE: DRY-RUN (no changes)');
  console.log('');

  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Find super admin
  const admin = await User.findOne({ email: SUPERADMIN_EMAIL, role: { $in: ['admin', 'superadmin'] } });
  if (!admin) {
    console.error(`Super admin not found: ${SUPERADMIN_EMAIL}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`Super admin found: ${admin.name} (${admin.email})`);

  // Check for duplicate
  const existing = await CaseStudy.findOne({ title: caseStudyDoc.title });
  if (existing) {
    console.log(`Case study already exists: "${caseStudyDoc.title}" (ID: ${existing._id})`);
    if (existing.linkedQuestionId) {
      console.log(`Linked Question ID: ${existing.linkedQuestionId}`);
    } else {
      console.log('WARNING: No linked Question found — creating one now...');
      if (APPLY) {
        const linkedQ = await createLinkedQuestion(existing, admin);
        await CaseStudy.findByIdAndUpdate(existing._id, { linkedQuestionId: linkedQ._id });
        console.log(`LINKED QUESTION CREATED: ${linkedQ._id}`);
        console.log('CaseStudy updated with linkedQuestionId.');
      }
    }
    console.log('Skipping CaseStudy insertion.');
    await mongoose.disconnect();
    return;
  }

  // Summary
  console.log('');
  console.log(`Title: ${caseStudyDoc.title}`);
  console.log(`Category: ${caseStudyDoc.category}`);
  console.log(`Client Need: ${caseStudyDoc.clientNeed}`);
  console.log(`Program: NCLEX-RN`);
  console.log(`Type: ${caseStudyDoc.type}`);
  console.log(`Sections: ${sections.length}`);
  console.log(`Questions: ${questions.length}`);
  questions.forEach((q, i) => {
    const extra = q.matrixRows?.length ? ` | ${q.matrixRows.length} matrix rows` : '';
    const cloze = q.clozeBlanks?.length ? ` | ${q.clozeBlanks.length} cloze blanks` : '';
    console.log(`  Q${i + 1}: ${q.type} | ${q.options.length || 0} options | correct: ${JSON.stringify(q.correctAnswer).slice(0, 80)}${extra}${cloze}`);
  });

  if (!APPLY) {
    console.log('');
    console.log('Dry-run complete. Use --apply to insert.');
    await mongoose.disconnect();
    return;
  }

  // Insert CaseStudy
  caseStudyDoc.createdBy = admin._id;
  const saved = await CaseStudy.create(caseStudyDoc);
  console.log('');
  console.log(`INSERTED! Case Study ID: ${saved._id}`);

  // Create linked Question so students can see it in tests
  const linkedQ = await createLinkedQuestion(saved, admin);
  console.log(`LINKED QUESTION CREATED: ${linkedQ._id}`);

  // Update CaseStudy with linked question ID
  await CaseStudy.findByIdAndUpdate(saved._id, { linkedQuestionId: linkedQ._id });
  console.log('CaseStudy updated with linkedQuestionId.');

  // Update admin question count
  await User.updateOne(
    { _id: admin._id },
    { $inc: { questionsUploaded: questions.length } }
  );
  console.log(`Admin question count incremented by ${questions.length}`);

  await mongoose.disconnect();
  console.log('Done.');
}

/**
 * Create a linked Question document so the case study appears in student tests.
 */
async function createLinkedQuestion(caseStudyDoc, admin) {
  const sanitizedQuestions = caseStudyDoc.questions.map((q) => {
    const s = { ...q, clientNeed: caseStudyDoc.clientNeed };
    if (Array.isArray(s.matrixRows)) {
      s.matrixRows = s.matrixRows
        .filter((r) => (r.rowText && r.rowText.trim()) || (r.rowLabel && r.rowLabel.trim()))
        .map((r) => ({
          ...r,
          rowText: (r.rowText && r.rowText.trim()) ? r.rowText.trim() : (r.rowLabel || '').trim(),
          rowLabel: (r.rowLabel || '').trim(),
        }));
    }
    return s;
  });

  const flatSections = (caseStudyDoc.sections || []).map((s) => ({
    sectionId: s.sectionId,
    title: s.title,
    content: s.content,
  }));

  const linkedQuestion = await Question.create({
    type: 'case-study',
    programType: 'NCLEX-RN',
    category: caseStudyDoc.category,
    clientNeed: caseStudyDoc.clientNeed,
    questionText: caseStudyDoc.title,
    rationale: caseStudyDoc.scenario,
    difficulty: 'medium',
    scenario: caseStudyDoc.scenario,
    sections: flatSections,
    questions: sanitizedQuestions,
    caseStudyId: caseStudyDoc._id,
    caseStudyType: 'layered',
    isDraft: false,
    reviewed: true,
    reviewedAt: new Date(),
    reviewedBy: admin._id,
    uploadedBy: admin._id,
  });

  return linkedQuestion;
}

main().catch(err => {
  console.error('FATAL:', err);
  mongoose.disconnect();
  process.exit(1);
});
