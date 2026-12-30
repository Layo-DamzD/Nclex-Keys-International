/**
 * Insert RN Case Study 26: The Postoperative Client Who Suddenly Collapses
 * 
 * Six-Layer Unfolding Case Study — Pulmonary Embolism / Obstructive Shock
 * SATA, Matrix, Cloze Dropdown, SATA, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_PE_ObstructiveShock.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_PE_ObstructiveShock.js --apply       # insert
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// ── Sections (6 layers) ──
const sections = [
  {
    sectionId: 'layer1-recognize-cues',
    title: 'Recognize Cues',
    content: `Medical History: Left hip fracture repair POD 3, HTN, obesity, limited mobility, no VTE history, prophylactic anticoagulation temporarily held for wound drainage.
Nurses Notes 1015: Sudden dyspnea during transfer. Sharp right-sided chest pain worse with inspiration. Anxious. "I can't catch my breath." Left calf visibly larger than right, warm to touch. No productive cough.
Vitals 1015: T 37.0°C, HR 124, RR 32, BP 108/68, SpO2 86% RA.`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `1025 notes: O2 initiated. Tachypneic, anxious. Breath sounds clear bilaterally. No wheezing/diffuse crackles. Continuous cardiac/SpO2 monitoring.
Vitals: 1015 HR 124/RR 32/BP 108/68/SpO2 86% RA → 1025 HR 128/RR 34/BP 102/64/SpO2 91% with O2.
Labs: pH 7.48, PaCO2 29, PaO2 59, HCO3 21, Hgb 11.8, Plt 218,000.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `1045 notes: Severely dyspneic, increasing lightheadedness. Skin cool/clammy, weak peripheral pulses.
Vitals: 1025 HR 128/RR 34/BP 102/64/SpO2 91% → 1045 HR 136/RR 36/BP 86/54/SpO2 88%.
Labs: Lactate 4.3, Troponin elevated, BNP elevated.
Diagnostic: CT-PA: Large bilateral PE involving central pulmonary arteries. Echo: Enlarged RV, reduced RV function, septal flattening.`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `Provider orders 1050: Transfer to critical-care, continue O2/escalate as indicated, reliable IV access, continuous ECG/BP/SpO2, prepare for emergency reperfusion, type and screen/coag studies.`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `1100 notes: Confused, increasingly drowsy. Skin cool/mottled. Minimal urine output last hour. Emergency PE/critical-care team at bedside.
Vitals: 1045 HR 136/RR 36/BP 86/54/SpO2 88% → 1100 HR 142/RR 38/BP 72/42/SpO2 84% despite increased O2.`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `1500 notes: Awake and oriented. Substantially less dyspnea. No new chest pain. Extremities warm, pulses stronger.
Vitals 1500: HR 96, RR 20, BP 116/70, SpO2 95% on reduced O2.
Labs: Lactate 4.3→1.8, Cr 1.3→1.2.
Diagnostic: Improving RV function, less septal flattening.
I&O 1400-1500: 48 mL/hr.`,
    versions: [{ label: 'Evaluate Outcomes', content: '' }]
  }
];

// ── All section IDs (every question sees all tabs) ──
const ALL_SECTION_IDS = [
  'layer1-recognize-cues',
  'layer2-analyze-cues',
  'layer3-prioritize-hypotheses',
  'layer4-generate-solutions',
  'layer5-take-action',
  'layer6-evaluate-outcomes'
];

// ── Questions (6 questions, one per layer) ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings are priority cues supporting acute pulmonary vascular complication? Select all that apply.',
    options: [
      'A. Sudden onset of dyspnea',
      'B. Pleuritic chest pain',
      'C. HR 124/min',
      'D. SpO2 86% RA',
      'E. Unilateral warm enlarged calf',
      'F. Recent surgery with limited mobility'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**VTE Risk Factors**
Recent orthopedic surgery, obesity, limited mobility, and temporarily held prophylactic anticoagulation create a high-risk profile for deep vein thrombosis and pulmonary embolism.

**Acute Pulmonary Vascular Findings**
Sudden dyspnea (A) is the most common presenting symptom of PE. Pleuritic chest pain (B) results from pulmonary infarction when the embolus lodges in a distal arterial branch. Tachycardia (C) reflects sympathetic activation from hypoxemia and right ventricular strain. SpO2 86% on room air (D) demonstrates significant ventilation-perfusion mismatch from obstructed pulmonary blood flow.

**Source Clue**
Unilateral warm enlarged calf (E) suggests deep vein thrombosis, the most frequent source of pulmonary emboli. Recent surgery with limited mobility (F) is a major VTE risk factor.

**NURSING EXAM KEYS REASONING:** All six findings form a coherent clinical cluster pointing toward acute PE. The nurse must recognize the combined significance rather than evaluating each finding in isolation.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'Classify each finding as Supports Pulmonary Embolism or More Characteristic of Alternative Pulmonary Pathology.',
    matrixColumns: [
      'Supports Pulmonary Embolism',
      'More Characteristic of Alternative Pulmonary Pathology'
    ],
    matrixRows: [
      { rowText: 'Sudden pleuritic chest pain', rowLabel: 'Sudden pleuritic chest pain', correctColumns: [0] },
      { rowText: 'PaO2 59 mmHg', rowLabel: 'PaO2 59 mmHg', correctColumns: [0] },
      { rowText: 'PaCO2 29 mmHg', rowLabel: 'PaCO2 29 mmHg', correctColumns: [0] },
      { rowText: 'Clear breath sounds despite severe dyspnea', rowLabel: 'Clear breath sounds despite severe dyspnea', correctColumns: [0] },
      { rowText: 'Unilateral calf findings', rowLabel: 'Unilateral calf findings', correctColumns: [0] },
      { rowText: 'Diffuse crackles with pink frothy sputum', rowLabel: 'Diffuse crackles with pink frothy sputum', correctColumns: [1] },
      { rowText: 'High fever with copious purulent sputum', rowLabel: 'High fever with copious purulent sputum', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Pulmonary Embolism Pattern**
Pleuritic chest pain, hypoxemia (PaO2 59), respiratory alkalosis (PaCO2 29, pH 7.48), and clear breath sounds despite severe dyspnea are classic for PE. Clear breath sounds occur because the primary problem is vascular obstruction, not airway disease or alveolar fluid. Unilateral calf findings suggest DVT as the embolic source.

**Alternative Pathology Distractors**
Diffuse crackles with pink frothy sputum characterize acute cardiogenic pulmonary edema, a left-sided heart failure process. High fever with copious purulent sputum suggests pneumonia, an infectious alveolar process.

**NURSING EXAM KEYS REASONING:** PE is a vascular problem. The lungs may sound clear because ventilation is often preserved while perfusion is obstructed. This distinguishes PE from conditions that produce airway or alveolar pathology.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Drop-Down ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's deterioration is most consistent with {{blank1}} because the embolic obstruction has caused {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'high-risk pulmonary embolism with obstructive shock',
          'isolated uncomplicated DVT',
          'acute left-sided pulmonary edema'
        ],
        optionsText: '',
        correctAnswer: 'high-risk pulmonary embolism with obstructive shock'
      },
      {
        key: 'blank2',
        options: [
          'acute right ventricular pressure overload and reduced left ventricular filling',
          'excessive left ventricular preload',
          'primary bronchial obstruction'
        ],
        optionsText: '',
        correctAnswer: 'acute right ventricular pressure overload and reduced left ventricular filling'
      }
    ],
    correctAnswer: {
      blank1: 'high-risk pulmonary embolism with obstructive shock',
      blank2: 'acute right ventricular pressure overload and reduced left ventricular filling'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**High-Risk PE with Obstructive Shock**
CT-PA confirms large bilateral PE involving central pulmonary arteries. The hemodynamic deterioration — BP falling to 86/54, rising lactate (4.3), cool/clammy skin, weak pulses — defines obstructive shock. PE causing sustained hypotension (SBP < 90 for > 15 min) or requiring vasopressors is classified as high-risk.

**Right Ventricular Failure Mechanism**
The embolic obstruction acutely increases pulmonary vascular resistance. The right ventricle cannot generate sufficient pressure against this elevated afterload. RV dilation and septal flattening (seen on echo) further impair LV filling by reducing leftward compliance. Cardiac output falls, producing the shock state.

**Incorrect Options**
Isolated uncomplicated DVT does not explain the acute cardiopulmonary collapse or CT-PA findings. Acute left-sided pulmonary edema involves LV failure, not RV pressure overload with septal flattening. Excessive LV preload and primary bronchial obstruction are not the pathophysiologic drivers.

**NURSING EXAM KEYS REASONING:** Obstructive shock from massive PE is a mechanical problem. The RV fails because it cannot push blood through blocked pulmonary arteries, and the LV fails because it receives insufficient preload from the struggling RV.`
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'The provider has issued the orders above. Which nursing actions are appropriate? Select all that apply.',
    options: [
      'A. Maintain oxygenation and prepare for escalation of respiratory support',
      'B. Maintain reliable IV access and obtain prescribed labs without delaying stabilization',
      'C. Initiate continuous hemodynamic and cardiac monitoring',
      'D. Encourage client to ambulate to improve venous circulation',
      'E. Prepare rapidly for prescribed reperfusion intervention',
      'F. Closely assess neurologic status, perfusion, and signs of worsening shock'
    ],
    correctAnswer: ['A', 'B', 'C', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Appropriate Actions**
Maintain oxygenation and prepare for escalation (A): The client is hypoxemic and may deteriorate further. Respiratory support escalation (NIV, intubation) should be anticipated. Maintain IV access and obtain labs (C): Reliable IV access is essential for volume resuscitation, vasopressors, and reperfusion therapy. Labs should be drawn without delaying stabilization. Continuous hemodynamic monitoring (C): BP is falling rapidly; continuous ECG/BP/SpO2 monitoring is essential to detect further deterioration. Prepare for reperfusion (E): High-risk PE with obstructive shock requires emergency reperfusion (systemic thrombolytics or catheter-directed therapy). Preparation must begin immediately. Assess neurologic status and perfusion (F): Shock affects end-organ perfusion; mental status changes signal worsening cerebral hypoperfusion.

**Incorrect Action**
Encourage ambulation (D): The client is in obstructive shock with falling BP, altered perfusion, and an active massive PE. Ambulation is contraindicated and dangerous.

**NURSING EXAM KEYS REASONING:** In high-risk PE, the nurse must simultaneously stabilize, monitor, and prepare for definitive intervention. The window for reperfusion is narrow.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 condition, 2 actions the nurse should take, 2 parameters to monitor',
    bowtieCondition: [
      'Progressive obstructive shock from high-risk PE',
      'Stable PE with adequate perfusion',
      'Isolated postoperative pain',
      'Acute uncomplicated bronchitis'
    ],
    bowtieActions: [
      'Activate/continue immediate critical-care resuscitation and prepare for prescribed emergency reperfusion',
      'Support oxygenation and ventilation while circulatory support initiated',
      'Encourage oral fluids and ambulation',
      'Delay intervention until repeat CT',
      'Place unattended in quiet room',
      'Withhold monitoring because tachycardia expected with PE'
    ],
    bowtieParameters: [
      'BP, peripheral perfusion, mental status, and urine output',
      'SpO2, respiratory effort, and response to respiratory support',
      'Bowel sounds',
      'Visual acuity',
      'Calf circumference every 5 min',
      'Oral temperature only'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Condition: Progressive Obstructive Shock (index 0)**
BP has fallen to 72/42, HR 142, SpO2 84% despite increased O2, confusion with increasing drowsiness, cool/mottled skin, minimal urine output. This is worsening obstructive shock, not a stable PE.

**Correct Actions**
Activate critical-care resuscitation and prepare for emergency reperfusion (index 0): The client is deteriorating despite initial measures. Immediate reperfusion is lifesaving. Support oxygenation and ventilation (index 1): SpO2 84% requires aggressive respiratory support while circulatory interventions proceed.

**Incorrect Actions**
Encourage oral fluids/ambulation (index 2): The client is hemodynamically unstable and confused. Delay for repeat CT (index 3): Clinical deterioration is the indication; imaging delay is dangerous. Place unattended (index 4): The client requires constant monitoring. Withhold monitoring (index 5): Tachycardia in this context signals shock, not a benign expected finding.

**Correct Parameters**
BP, perfusion, mental status, urine output (index 0): These directly reflect shock severity and end-organ perfusion. SpO2, respiratory effort, response to respiratory support (index 1): The client remains hypoxemic; respiratory status must be continuously assessed.

**NURSING EXAM KEYS REASONING:** The bow-tie requires the nurse to identify the correct clinical problem, select the most urgent actions, and choose parameters that reflect the pathophysiology. Obstructive shock demands simultaneous circulatory and respiratory support with immediate reperfusion preparation.`
  },

  // ── LAYER 6: Evaluate Outcomes — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it represents Improvement or Requires Continued Follow-Up.',
    matrixColumns: [
      'Improvement',
      'Requires Continued Follow-Up'
    ],
    matrixRows: [
      { rowText: 'BP 116/70', rowLabel: 'BP 116/70', correctColumns: [0] },
      { rowText: 'HR decreased to 96', rowLabel: 'HR decreased to 96', correctColumns: [0] },
      { rowText: 'SpO2 95% on reduced O2', rowLabel: 'SpO2 95% on reduced O2', correctColumns: [0] },
      { rowText: 'Lactate decreased to 1.8', rowLabel: 'Lactate decreased to 1.8', correctColumns: [0] },
      { rowText: 'Client awake and oriented', rowLabel: 'Client awake and oriented', correctColumns: [0] },
      { rowText: 'Urine output 48 mL/hr', rowLabel: 'Urine output 48 mL/hr', correctColumns: [0] },
      { rowText: 'Improving RV function', rowLabel: 'Improving RV function', correctColumns: [0] },
      { rowText: 'Recent emergency reperfusion therapy', rowLabel: 'Recent emergency reperfusion therapy', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Improvement Indicators**
BP 116/70: Restored from 72/42 — the obstructive shock has resolved. HR 96: Down from 142 — sympathetic drive has decreased as perfusion improves. SpO2 95% on reduced O2: The client maintains oxygenation while requiring less support, indicating improved pulmonary perfusion. Lactate 1.8: Down from 4.3 — tissue hypoperfusion has substantially resolved. Awake and oriented: Previous confusion from cerebral hypoperfusion has resolved. Urine output 48 mL/hr: Renal perfusion has improved from the previously minimal output. Improving RV function: Echo demonstrates recovery from RV failure.

**Requires Continued Follow-Up**
Recent emergency reperfusion therapy: The client received a high-acuity intervention for massive PE. This requires ongoing monitoring for complications including bleeding, recurrence, and residual thrombus burden, even though the current trajectory is positive.

**NURSING EXAM KEYS REASONING:** Compare the nadir with the current state. Nadir: BP 72/42, HR 142, SpO2 84%, lactate 4.3, confused, minimal urine output. Current: BP 116/70, HR 96, SpO2 95%, lactate 1.8, oriented, adequate urine output. The direction of every parameter confirms improvement. However, recent reperfusion warrants continued vigilance.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Postoperative Client Who Suddenly Collapses',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 62-year-old client is hospitalized after left hip fracture repair. Postop day 3, the client experiences sudden shortness of breath while transferring from bed to chair.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 26 — PE / Obstructive Shock ===');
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
    const bowtie = q.bowtieCondition?.length ? ` | bowtie` : '';
    console.log(`  Q${i + 1}: ${q.type} | ${q.options.length || 0} options | correct: ${JSON.stringify(q.correctAnswer).slice(0, 80)}${extra}${cloze}${bowtie}`);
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
    difficulty: 'hard',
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
