/**
 * Insert RN Case Study 28: The Client Whose Oxygen Saturation Looks Fine While Breathing Becomes Weaker
 * 
 * Six-Layer Unfolding Case Study — Guillain-Barré Syndrome / Neuromuscular Respiratory Failure
 * SATA, Matrix, Cloze Dropdown, SATA, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_GuillainBarré.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_GuillainBarré.js --apply       # insert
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
    content: `Medical History: Working diagnosis Guillain-Barré syndrome. Diarrheal illness ~2 weeks ago. No chronic pulmonary disease, no smoking. Independent before illness. Requires assistance due to ascending weakness.

Nurses Notes 2000: Increasing difficulty taking deep breath. Voice softer at end of longer sentences. Pauses twice while speaking to breathe. Cough weaker than admission. Denies chest pain.

Vitals 2000: T 36.8°C, HR 96, RR 22, BP 128/76, SpO2 96% RA.

Neuro: Alert/oriented. UE strength 3/5 bilateral. LE strength 2/5. Paresthesias hands/feet. Mild bilateral facial weakness. Mild difficulty handling thin liquids. Cough weak.`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `2200 notes: Speaks in shorter phrases. Requires assistance clearing oral secretions. Cough very weak. "Breathing takes more effort now."

Vitals: 2000 HR 96/RR 22/BP 128/76/SpO2 96% → 2200 HR 108/RR 26/BP 134/80/SpO2 95%.

Neuro: UE 3/5→2/5. Cough weak→very weak. Secretions: independent→requires assistance.

Respiratory measurements 2200: Vital capacity 1.3 L, NIF -24 cm H2O. Both weaker than earlier.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `0000 notes: Fatigued. Speech limited to few words between breaths. Unable to generate effective cough. Requires frequent oral suctioning. Shallow respirations.

Vitals: 2200 HR 108/RR 26/BP 134/80/SpO2 95% → 0000 HR 116/RR 28/BP 138/82/SpO2 93% with O2.

Respiratory: VC 1.3→0.9 L. NIF -24→-18 cm H2O.

ABG: pH 7.35, PaCO2 45, PaO2 74, HCO3 24.`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `Provider orders 0010: Transfer to ICU, continuous cardiac/SpO2 monitoring, frequent respiratory muscle-strength measurements, keep suction and advanced airway equipment immediately available, prepare for ETT/mechanical ventilation if decline continues, NPO due to impaired airway protection.`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `0040 notes: Increasingly drowsy. Respiratory effort weaker. RR decreased despite worsening condition. Cough absent. Copious oral secretions require suctioning. Can no longer speak clearly.

Vitals: 0000 HR 116/RR 28/BP 138/82/SpO2 93% → 0040 HR 110/RR 16 shallow/BP 126/74/SpO2 89% despite increased O2.

Respiratory: VC 0.9→0.6 L. NIF -18→-12.

ABG: pH 7.35→7.27, PaCO2 45→58, PaO2 74→61, HCO3 24→26.`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Airway secured, mechanical ventilation initiated. Hours later:

0600 notes: Opens eyes spontaneously, follows commands. Secretions effectively cleared. Hemodynamically stable.

Vitals 0600: HR 88, BP 122/72, SpO2 96%.

ABG: 0040 pH 7.27/PaCO2 58/PaO2 61/HCO3 26 → 0600 pH 7.39/PaCO2 41/PaO2 84/HCO3 24.

Respiratory: Airway secured, bilateral breath sounds, secretions effectively cleared, awake/follows commands.`,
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
    questionText: 'Which findings are most concerning for developing respiratory muscle and airway-protection weakness? Select all that apply.',
    options: [
      'A. Difficulty taking a deep breath',
      'B. Voice becoming weaker during prolonged speech',
      'C. Pausing to breathe while speaking',
      'D. Weakening cough',
      'E. Mild difficulty handling thin liquids',
      'F. SpO2 96% on room air'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

Guillain-Barré syndrome causes ascending demyelination that can weaken the diaphragm, intercostal muscles, and bulbar muscles. The nurse must detect neuromuscular respiratory compromise early, before SpO2 falls. In neuromuscular weakness, oxygenation (SpO2) may remain adequate even as ventilatory capacity declines, because alveolar gas exchange itself is not yet impaired — the problem is insufficient muscle force to move air.

**A. Difficulty taking a deep breath** — reflects weakening diaphragm and intercostal muscles, the earliest sign of respiratory muscle involvement. **B. Voice weakening during prolonged speech** — suggests expiratory muscle fatigue and reduced airflow for phonation. **C. Pausing to breathe while speaking** — indicates the client cannot maintain adequate ventilation during the additional respiratory demand of speech. **D. Weakening cough** — the cough requires both adequate inspiratory volume and forceful expiratory muscle contraction; weakness compromises airway clearance. **E. Mild difficulty handling thin liquids** — signals early bulbar muscle involvement, placing airway protection at risk.

**F. SpO2 96% (incorrect)** — a normal SpO2 can be falsely reassuring in neuromuscular weakness. Oxygenation may remain adequate until ventilatory failure is advanced. The nurse must recognize the pattern of clinical weakness, not anchor on a single normal value.

**NURSING EXAM KEYS REASONING:** In Guillain-Barré, the trap is relying on SpO2. Ventilatory muscle weakness can progress to respiratory failure while SpO2 looks acceptable. The nurse must trend muscle strength, speech, cough, and respiratory measurements.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it Supports Worsening Neuromuscular Respiratory Weakness or is Potentially Reassuring Alone.',
    matrixColumns: [
      'Supports Worsening Weakness',
      'Potentially Reassuring Alone'
    ],
    matrixRows: [
      { rowText: 'Progressive decline in vital capacity', rowLabel: 'Progressive decline in vital capacity', correctColumns: [0] },
      { rowText: 'Less-negative inspiratory force (NIF)', rowLabel: 'Less-negative inspiratory force (NIF)', correctColumns: [0] },
      { rowText: 'Very weak cough', rowLabel: 'Very weak cough', correctColumns: [0] },
      { rowText: 'Increasing difficulty managing secretions', rowLabel: 'Increasing difficulty managing secretions', correctColumns: [0] },
      { rowText: 'Shorter speaking phrases', rowLabel: 'Shorter speaking phrases', correctColumns: [0] },
      { rowText: 'SpO2 95%', rowLabel: 'SpO2 95%', correctColumns: [1] },
      { rowText: 'Client remains alert', rowLabel: 'Client remains alert', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

The nurse must distinguish findings that directly reflect worsening respiratory muscle and airway-protection weakness from those that, in isolation, do not confirm deterioration.

**Supports Worsening Weakness:** Progressive decline in vital capacity — VC directly measures the maximum volume of air the client can exhale, and a falling trend indicates weakening respiratory muscles. Less-negative NIF — a less-negative NIF means weaker inspiratory muscle force. Very weak cough — cough effectiveness requires both inspiratory reserve and expiratory force; weakness compromises airway clearance. Increasing difficulty managing secretions — signals worsening bulbar and oropharyngeal muscle function. Shorter speaking phrases — reflects declining ventilatory reserve; the client cannot sustain adequate breathing during speech.

**Potentially Reassuring Alone:** SpO2 95% — though slightly lower than earlier, this value alone does not confirm worsening neuromuscular respiratory failure. Oxygenation may be maintained even as muscle strength declines. Client remains alert — consciousness is important to monitor, but an alert client does not rule out progressing respiratory muscle weakness.

**NURSING EXAM KEYS REASONING:** The clinical picture is formed by the pattern of objective respiratory measurements, cough strength, and secretion management — not by a single SpO2 value or level of consciousness alone.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Drop-Down ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client is most likely developing {{blank1}} because progressive weakness is causing {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'impending neuromuscular respiratory failure',
          'acute cardiogenic pulmonary edema',
          'pulmonary embolism'
        ],
        optionsText: '',
        correctAnswer: 'impending neuromuscular respiratory failure'
      },
      {
        key: 'blank2',
        options: [
          'inadequate respiratory muscle force and impaired airway protection',
          'excessive pulmonary capillary hydrostatic pressure',
          'obstruction of pulmonary arterial blood flow'
        ],
        optionsText: '',
        correctAnswer: 'inadequate respiratory muscle force and impaired airway protection'
      }
    ],
    correctAnswer: {
      blank1: 'impending neuromuscular respiratory failure',
      blank2: 'inadequate respiratory muscle force and impaired airway protection'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

Guillain-Barré syndrome is an acute immune-mediated polyradiculoneuropathy. Ascending weakness can progress to involve the diaphragm and intercostal muscles, causing neuromuscular respiratory failure. Bulbar involvement impairs cough, swallowing, and airway protection.

**Blank 1 — Impending neuromuscular respiratory failure:** The declining VC (now 0.9 L), weakening NIF (-18 cm H2O), early rise in PaCO2 (45 mmHg), increasing tachycardia, shallow respirations, absent effective cough, and need for frequent suctioning all indicate the client is approaching respiratory failure. The normal PaCO2 has begun to rise and the pH is at the lower limit of normal.

**Blank 2 — Inadequate respiratory muscle force and impaired airway protection:** The mechanism is direct — demyelinating neuropathy weakens the respiratory muscles and bulbar musculature. This is not a lung parenchymal problem, cardiac problem, or vascular problem.

**Incorrect options:** Cardiogenic pulmonary edema would present with bilateral crackles, S3, JVD, and pulmonary congestion — not ascending weakness, bulbar dysfunction, and declining VC/NIF. Pulmonary embolism would present with sudden dyspnea, pleuritic chest pain, tachycardia, and possibly hypoxemia — not progressive muscle weakness and declining respiratory measurements.

**NURSING EXAM KEYS REASONING:** The key distinction is that the primary problem is the muscle, not the lung. Treatment requires ventilatory support, not bronchodilators or diuretics.`
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'The provider has given new orders. Which nursing actions are appropriate? Select all that apply.',
    options: [
      'A. Maintain suction equipment immediately available and assist with secretion clearance',
      'B. Continue frequent assessment of respiratory effort, speech, cough, and mental status',
      'C. Prepare for advanced airway management before complete respiratory collapse',
      'D. Give thin liquids frequently to prevent dry mouth',
      'E. Trend respiratory muscle-strength measurements rather than relying only on SpO2',
      'F. Maintain NPO status because airway protection is impaired'
    ],
    correctAnswer: ['A', 'B', 'C', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

Guillain-Barré can progress rapidly. The nurse must anticipate deterioration and prepare for intubation before an emergency develops.

**A. Suction equipment immediately available** — bulbar weakness impairs secretion management; the client requires frequent suctioning and may need emergent airway management. **B. Frequent assessment of respiratory effort, speech, cough, and mental status** — these clinical indicators detect worsening neuromuscular respiratory weakness earlier than SpO2 alone. **C. Prepare for advanced airway before complete collapse** — in GBS, planned intubation before respiratory arrest has better outcomes than emergent intubation during crisis. **E. Trend respiratory muscle-strength measurements** — serial VC and NIF are the most sensitive indicators of impending respiratory failure in neuromuscular disease. SpO2 is a lagging indicator. **F. Maintain NPO** — impaired airway protection from bulbar weakness places the client at high aspiration risk.

**D. Give thin liquids (incorrect)** — the client has impaired swallowing and airway protection. Thin liquids are the most difficult consistency for clients with dysphagia and create the highest aspiration risk.

**NURSING EXAM KEYS REASONING:** In Guillain-Barré, the nurse does not wait for SpO2 to fall before escalating. The trend in VC, NIF, and clinical signs of respiratory muscle fatigue guide timing of intubation.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 most likely condition, 2 actions the nurse should take, 2 parameters to monitor.',
    bowtieCondition: [
      'Acute hypercapnic respiratory failure from neuromuscular weakness',
      'Clinical improvement because RR decreased',
      'Acute LV failure',
      'Uncomplicated anxiety'
    ],
    bowtieActions: [
      'Activate immediate airway/critical-care intervention and prepare for definitive ventilatory support',
      'Support oxygenation and ventilation while advanced airway management initiated',
      'Encourage sleep because RR has normalized',
      'Give oral fluids to mobilize secretions',
      'Delay until PaCO2 exceeds 70',
      'Ambulate to improve ventilation'
    ],
    bowtieParameters: [
      'Level of consciousness, respiratory effort, and airway protection',
      'PaCO2, pH, and oxygenation response',
      'Bowel sounds',
      'Visual acuity',
      'Calf circumference',
      'Urinary glucose'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

This layer presents the critical trap: a decreasing respiratory rate. In most conditions, a falling RR seems reassuring. In neuromuscular respiratory failure, a decreasing RR while clinical status worsens signals that the respiratory muscles are failing — the client can no longer sustain the effort of breathing.

**Condition — Acute hypercapnic respiratory failure (index 0):** The ABG confirms acute respiratory acidosis: pH 7.27, PaCO2 58, PaO2 61. The client is drowsy, cough is absent, secretions are copious, RR has dropped despite worsening hypercapnia. This is the classic pattern of neuromuscular respiratory failure: the muscles tire, ventilation becomes inadequate, CO2 rises, and consciousness declines.

**Incorrect conditions:** RR decreased is not clinical improvement (index 1) — the falling RR occurs because the muscles are fatiguing, not because the problem is resolving. Acute LV failure (index 2) would present with crackles, JVD, and pulmonary edema. Anxiety (index 3) does not cause hypercapnia, absent cough, or declining consciousness.

**Correct Actions:** Activate immediate airway intervention (index 0) — the client has acute hypercapnic respiratory failure with declining consciousness and absent cough; this is an airway emergency. Support oxygenation and ventilation (index 1) — maintain oxygen delivery while preparing for definitive airway management.

**Incorrect actions:** Encourage sleep (index 2) — drowsiness is from CO2 retention, not fatigue. Give oral fluids (index 3) — NPO status; aspiration risk. Delay until PaCO2 exceeds 70 (index 4) — dangerous; intubation should not be delayed once respiratory failure is evident. Ambulate (index 6) — client has severe weakness and respiratory failure.

**Correct Parameters:** Level of consciousness, respiratory effort, airway protection (index 0) — declining consciousness is a late and ominous sign of hypercapnia. PaCO2, pH, oxygenation (index 1) — ABG trend confirms ventilatory failure and guides treatment response.

**NURSING EXAM KEYS REASONING:** A decreasing RR in Guillain-Barré is not comfort. It is collapse.`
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
      { rowText: 'pH increased 7.27→7.39', rowLabel: 'pH increased 7.27→7.39', correctColumns: [0] },
      { rowText: 'PaCO2 decreased 58→41', rowLabel: 'PaCO2 decreased 58→41', correctColumns: [0] },
      { rowText: 'PaO2 increased to 84', rowLabel: 'PaO2 increased to 84', correctColumns: [0] },
      { rowText: 'Client awake and follows commands', rowLabel: 'Client awake and follows commands', correctColumns: [0] },
      { rowText: 'Secretions effectively cleared with assistance', rowLabel: 'Secretions effectively cleared with assistance', correctColumns: [0] },
      { rowText: 'Underlying neuromuscular weakness remains', rowLabel: 'Underlying neuromuscular weakness remains', correctColumns: [1] },
      { rowText: 'Client still requires mechanical ventilatory support', rowLabel: 'Client still requires mechanical ventilatory support', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

Mechanical ventilation has stabilized the client, but the underlying disease process has not resolved. The nurse must recognize improvement while acknowledging that continued intensive monitoring and care remain essential.

**Improvement:** pH 7.39 (resolution of respiratory acidemia; the ventilator is now providing adequate alveolar ventilation). PaCO2 41 (normal range; confirms effective CO2 elimination). PaO2 84 (adequate oxygenation; substantial improvement from 61). Client awake and follows commands (improved consciousness reflects corrected hypercapnia and improved cerebral oxygenation). Secretions effectively cleared (airway is patent and pulmonary hygiene is effective with assistance).

**Requires Continued Follow-Up:** Underlying neuromuscular weakness remains — GBS follows a predictable course: progressive phase (days to weeks), plateau phase, then recovery. The client is still in the active disease process; weakness may continue to worsen before plateauing. Client still requires mechanical ventilation — ventilatory support is needed because respiratory muscles remain too weak. The nurse must continue monitoring respiratory measurements, assess for complications of mechanical ventilation, and watch for any signs of autonomic instability common in GBS.

**NURSING EXAM KEYS REASONING:** Improvement on the ventilator does not mean the client is recovering from Guillain-Barré. It means the ventilator is doing the work the muscles cannot. The nurse evaluates both the stability achieved and the ongoing risks of the underlying disease.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Whose Oxygen Saturation Looks Fine While Breathing Becomes Weaker',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 29-year-old client is admitted with rapidly progressive ascending weakness that began approximately one week after a diarrheal illness. The working diagnosis is Guillain-Barré syndrome. The client was fully independent before the illness and has no chronic pulmonary disease or smoking history. During the night shift, the nurse is assessing the client and the client states, "It feels harder to take a deep breath."`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 28 — Guillain-Barré Syndrome ===');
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
