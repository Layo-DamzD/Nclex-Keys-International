/**
 * Insert RN Case Study 22: The Client Who Passes the Breathing Trial but Fails After Extubation
 * 
 * Six-Layer Unfolding Case Study — Mechanical Ventilation / Weaning / Extubation Failure
 * SATA, Matrix, Cloze Dropdown, Drag-Drop, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_ExtubationFailure.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_ExtubationFailure.js --apply       # insert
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
    content: `A 68-year-old client has been mechanically ventilated in the ICU for 5 days after severe community-acquired pneumonia and septic shock.

History: hypertension, obesity, obstructive sleep apnea, type 2 diabetes mellitus.
Septic shock resolved; vasopressors discontinued 36 hours ago.

The client's spouse asks, "If the ventilator is doing less work now, does that mean the tube can come out?"

Current assessment:
Client is awake and follows commands.
Temperature: 37.5°C (99.5°F)
Heart rate: 86/min
Blood pressure: 124/72 mmHg without vasopressors
SpO2: 95% on FiO2 35%, PEEP 5
Respiratory rate: 18/min
Client initiates spontaneous breaths.
Moderate cough when suctioned.
Small amount of thin secretions.
ABG: pH 7.40, PaCO2 41 mmHg, PaO2 82 mmHg, HCO3 25 mEq/L.`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `A spontaneous breathing trial (SBT) is initiated.

Thirty minutes into the SBT:
Heart rate: 92/min
Respiratory rate: 22/min
Blood pressure: 132/76 mmHg
SpO2: 94%

The client is calm with no diaphoresis and no marked accessory-muscle use.
Strong cough.
Regular breathing pattern.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `The SBT is completed without distress. The team plans extubation.

During the pre-extubation assessment, the endotracheal tube cuff is deflated. Minimal airflow is felt around the tube.

The client has been intubated for 5 days.`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `The nurse reports the cuff-leak finding. The provider implements an airway-risk protocol. Extubation is performed hours later after additional measures are taken.

Immediately post-extubation:
Heart rate: 96/min
Respiratory rate: 22/min
SpO2: 95% on supplemental oxygen
Mild hoarse voice. Client states, "My throat feels sore."

Ten minutes later, the nurse notes a faint inspiratory noise.`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `Five minutes later, the client's condition worsens.

Heart rate: 124/min
Respiratory rate: 34/min
SpO2: 86%
Client is sitting upright using accessory muscles.
Loud inspiratory stridor is present.
Client speaks only 1–2 words at a time.
Client is increasingly restless.

Several minutes later:
Stridor becomes quieter.
Air movement is markedly reduced.
SpO2: 80%
Client appears exhausted.`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Emergency airway management was performed and the airway was secured. The client was returned to mechanical ventilation temporarily. After further treatment and a planned subsequent extubation:

Heart rate: 84/min
Respiratory rate: 18/min
Blood pressure: 126/74 mmHg
SpO2: 96% on low-level supplemental oxygen

No stridor.
Strong bilateral air movement.
Client speaks in complete sentences.
Mild hoarse voice.
Strong cough.
Thin, easily cleared secretions.
Awake and oriented.`,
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
    questionText: 'Which findings support readiness to begin a spontaneous breathing trial? Select all that apply.',
    options: [
      'A. Hemodynamic stability without vasopressors',
      'B. Adequate oxygenation on modest ventilator support',
      'C. Awake and follows commands',
      'D. Spontaneous respiratory effort',
      'E. Manageable respiratory secretions',
      'F. Severe uncompensated respiratory acidosis'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

Before initiating a spontaneous breathing trial, the nurse evaluates whether the client meets standard weaning readiness criteria. Multiple physiologic systems must support the transition from full ventilatory support to spontaneous breathing.

**A. Hemodynamic stability without vasopressors** — The client has been off vasopressors for 36 hours with BP 124/72. Cardiovascular stability is essential because SBT increases work of breathing and oxygen demand. **B. Adequate oxygenation on modest support** — PaO2 82 mmHg on FiO2 35% and PEEP 5 demonstrates that the lungs can oxygenate without high-level support. **C. Awake and follows commands** — Neurologic readiness ensures the client can protect the airway and cooperate with weaning. **D. Spontaneous respiratory effort** — The client initiates breaths, indicating the respiratory center is driving ventilation. **E. Manageable secretions** — Thin secretions and a moderate cough suggest the client can clear the airway after extubation.

**F is incorrect** — Severe uncompensated respiratory acidosis (low pH with elevated PaCO2) would indicate the client cannot maintain adequate alveolar ventilation and is not a candidate for SBT.

**NURSING EXAM KEYS REASONING:** The ABG pH 7.40 and PaCO2 41 are normal. Combine normal ABG with hemodynamic stability, adequate oxygenation, neurologic status, and airway clearance ability — all five criteria are met.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding during the SBT, indicate whether it Supports Tolerance or Suggests Intolerance.',
    matrixColumns: [
      'Supports Tolerance',
      'Suggests Intolerance'
    ],
    matrixRows: [
      { rowText: 'RR 22 with regular breathing pattern', rowLabel: 'RR 22 with regular breathing pattern', correctColumns: [0] },
      { rowText: 'SpO2 94%', rowLabel: 'SpO2 94%', correctColumns: [0] },
      { rowText: 'Client calm and alert', rowLabel: 'Client calm and alert', correctColumns: [0] },
      { rowText: 'Strong cough', rowLabel: 'Strong cough', correctColumns: [0] },
      { rowText: 'No diaphoresis', rowLabel: 'No diaphoresis', correctColumns: [0] },
      { rowText: 'No marked accessory-muscle use', rowLabel: 'No marked accessory-muscle use', correctColumns: [0] },
      { rowText: 'New severe agitation', rowLabel: 'New severe agitation', correctColumns: [1] },
      { rowText: 'Progressive tachypnea with shallow breathing', rowLabel: 'Progressive tachypnea with shallow breathing', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

During an SBT, the nurse assesses for signs that the client is tolerating or not tolerating spontaneous breathing. The data presented are from 30 minutes into the trial, which is an appropriate assessment point.

**Supports Tolerance:** RR 22 with a regular pattern — mild tachypnea is common and acceptable during SBT; the regular rhythm is reassuring. SpO2 94% — remains adequate and close to baseline. Calm and alert — intact neurologic status supports tolerance. Strong cough — the client can protect the airway. No diaphoresis — absence of sympathetic stress response. No marked accessory-muscle use — breathing mechanics remain efficient.

**Suggests Intolerance:** New severe agitation — may indicate hypoxemia, hypercapnia, or anxiety from air hunger. Progressive tachypnea with shallow breathing — increasing respiratory rate without adequate tidal volume suggests worsening ventilatory failure and respiratory muscle fatigue.

**NURSING EXAM KEYS REASONING:** The six actual findings all support tolerance. The last two rows represent findings that were NOT observed but serve as the intolerance distractors. The candidate must distinguish the client's actual data from hypothetical concerning findings.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Drop-Down ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: 'The minimal airflow around the deflated cuff raises concern for {{blank1}}, which may place the client at risk for {{blank2}}.',
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'upper-airway edema',
          'recurrent pneumonia',
          'pulmonary embolism'
        ],
        optionsText: '',
        correctAnswer: 'upper-airway edema'
      },
      {
        key: 'blank2',
        options: [
          'post-extubation upper-airway obstruction',
          'chronic hypercapnic respiratory failure',
          'pleural hemorrhage'
        ],
        optionsText: '',
        correctAnswer: 'post-extubation upper-airway obstruction'
      }
    ],
    correctAnswer: {
      blank1: 'upper-airway edema',
      blank2: 'post-extubation upper-airway obstruction'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

The cuff-leak test evaluates for upper-airway patency. When the endotracheal tube cuff is deflated, air should flow freely around the tube. Minimal or absent airflow suggests narrowing of the trachea or larynx, most commonly from edema related to prolonged intubation.

**Blank 1 — Upper-airway edema:** The endotracheal tube can cause inflammation and swelling of the laryngeal and tracheal mucosa. Five days of intubation is a significant risk factor. Obesity and OSA further increase susceptibility to airway edema. Minimal cuff leak is a recognized predictor of post-extubation stridor.

**Blank 2 — Post-extubation upper-airway obstruction:** If the airway is narrowed by edema, removing the tube can precipitate partial or complete upper-airway obstruction. This is the direct clinical consequence the nurse must anticipate.

**Incorrect options:** Recurrent pneumonia is a lower-airway concern, not suggested by a cuff-leak finding. Pulmonary embolism is unrelated to cuff-leak assessment. Chronic hypercapnic respiratory failure and pleural hemorrhage are not sequelae of upper-airway edema.

**NURSING EXAM KEYS REASONING:** The cuff-leak test bridges weaning and extubation. A poor cuff leak does not mean the client cannot be extubated, but it signals that the team should prepare for possible airway difficulty and consider risk-reduction strategies such as corticosteroids before extubation.`
  },

  // ── LAYER 4: Generate Solutions — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'Ten minutes after extubation, the nurse notes a faint inspiratory noise. Place the nursing actions in priority order.',
    options: [
      'A. Reassess oxygen saturation, respiratory effort, air movement, and level of consciousness.',
      'B. Recognize the new inspiratory sound as possible stridor and remain at bedside.',
      'C. Escalate promptly to the appropriate airway or critical-care team.',
      'D. Provide prescribed oxygen and airway-support interventions while emergency equipment is made immediately available.',
      'E. Continue close reassessment for progression or response to treatment.',
      'F. Document the event and interventions after immediate stabilization measures are underway.'
    ],
    correctAnswer: 'Recognize the new inspiratory sound as possible stridor and remain at bedside.|Reassess oxygen saturation, respiratory effort, air movement, and level of consciousness.|Escalate promptly to the appropriate airway or critical-care team.|Provide prescribed oxygen and airway-support interventions while emergency equipment is made immediately available.|Continue close reassessment for progression or response to treatment.|Document the event and interventions after immediate stabilization measures are underway.',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

A faint inspiratory noise after extubation in a client with a known poor cuff leak is a critical early warning sign of upper-airway obstruction. The nurse must act with escalating urgency.

**1st (B) Recognize and remain at bedside** — Identifying the sound as possible stridor and staying with the client ensures immediate detection of deterioration. This client has known airway-risk factors; leaving the bedside is unsafe.

**2nd (A) Reassess** — Rapid bedside assessment of SpO2, respiratory effort, air movement, and LOC provides the data needed to communicate the severity to the team.

**3rd (C) Escalate promptly** — Early notification of the airway or critical-care team allows advanced providers to prepare for possible reintubation before the airway is lost.

**4th (D) Provide oxygen and airway support with emergency equipment available** — Intervene while preparing for the worst. Racemic epinephrine, corticosteroids, or helium-oxygen mixture may be prescribed. Emergency airway equipment must be at bedside.

**5th (E) Continue close reassessment** — Upper-airway obstruction can worsen rapidly. Continuous monitoring determines whether interventions are effective or the condition is progressing.

**6th (F) Document** — Documentation is essential but never takes priority over active assessment, escalation, and intervention in a potentially deteriorating airway.

**Nursing Exam Keys CLINICAL JUDGMENT:** A faint inspiratory sound in a high-risk client is not a minor finding. The nurse must connect the pre-extubation cuff-leak concern with the new clinical sign and act before the airway closes.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 most likely condition, 2 actions the nurse should take, 2 parameters to monitor.',
    bowtieCondition: [
      'Progressive post-extubation upper-airway obstruction',
      'Successful recovery',
      'Acute lower-airway bronchospasm only',
      'Isolated anxiety'
    ],
    bowtieActions: [
      'Activate emergency airway response and prepare for immediate advanced airway management',
      'Continue oxygenation and assisted ventilation while airway rescue is prepared',
      'Allow rest because quieter stridor indicates improvement',
      'Encourage oral fluids',
      'Send for routine imaging before intervention',
      'Administer food to evaluate swallowing'
    ],
    bowtieParameters: [
      'Air movement, respiratory effort, and level of consciousness',
      'SpO2 and response to airway interventions',
      'Bowel sounds',
      'Stool color',
      'Calf circumference',
      'Urinary ketones'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

This layer presents a critical clinical pitfall. The stridor becomes quieter — but that is not improvement. Air movement is markedly reduced, SpO2 has fallen to 80%, and the client is exhausted. Quieter stridor with decreasing air movement means the obstruction is nearing complete. The client is running out of airway.

**Correct Condition (index 0):** Progressive post-extubation upper-airway obstruction. The worsening stridor followed by quieter stridor with reduced air movement and falling SpO2 defines near-complete upper-airway obstruction from edema.

**Correct Actions:** Activate emergency airway response (index 0) — the client is losing the airway. Prepare for immediate reintubation or surgical airway. Continue oxygenation and assisted ventilation (index 1) — bag-valve-mask ventilation and 100% oxygen while the team prepares for definitive airway management.

**Incorrect Actions:** Allow rest (index 2) — quieter stridor is a sign of worsening obstruction, not fatigue recovery. Encourage oral fluids (index 3) — the airway is failing; nothing by mouth. Routine imaging (index 4) — imaging delays life-saving airway management. Administer food (index 5) — aspiration risk is extreme in an obstructing airway.

**Correct Parameters:** Air movement, respiratory effort, and LOC (index 0) — these are the most sensitive indicators of whether the airway is still patent. SpO2 and response to interventions (index 1) — tracks oxygenation and determines whether rescue measures are effective.

**NURSING EXAM KEYS REASONING:** The transition from loud stridor to quiet stridor with reduced air movement is one of the most dangerous clinical patterns in airway management. Silence does not mean improvement — it means the obstruction may be nearly complete.`
  },

  // ── LAYER 6: Evaluate Outcomes — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding after the subsequent extubation, indicate whether it represents Successful Recovery or Requires Continued Follow-Up.',
    matrixColumns: [
      'Successful Recovery',
      'Requires Continued Follow-Up'
    ],
    matrixRows: [
      { rowText: 'No stridor', rowLabel: 'No stridor', correctColumns: [0] },
      { rowText: 'Strong bilateral air movement', rowLabel: 'Strong bilateral air movement', correctColumns: [0] },
      { rowText: 'SpO2 96% on low-level oxygen support', rowLabel: 'SpO2 96% on low-level oxygen support', correctColumns: [0] },
      { rowText: 'RR 18 without distress', rowLabel: 'RR 18 without distress', correctColumns: [0] },
      { rowText: 'Speaks in complete sentences', rowLabel: 'Speaks in complete sentences', correctColumns: [0] },
      { rowText: 'Strong cough with manageable secretions', rowLabel: 'Strong cough with manageable secretions', correctColumns: [0] },
      { rowText: 'Mild persistent hoarseness', rowLabel: 'Mild persistent hoarseness', correctColumns: [1] },
      { rowText: 'History of failed initial extubation', rowLabel: 'History of failed initial extubation', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

The client has been successfully re-extubated after further treatment. The nurse must evaluate the current findings to determine which indicate recovery and which warrant ongoing vigilance.

**Successful Recovery:** No stridor — the primary threat from the initial failure is absent. Strong bilateral air movement — confirms patent upper and lower airways. SpO2 96% on low-level support — oxygenation is maintained with minimal intervention. RR 18 without distress — normal respiratory rate and pattern. Speaks in complete sentences — indicates adequate airway patency for phonation and breathing simultaneously. Strong cough with manageable secretions — the client can protect and clear the airway.

**Requires Continued Follow-Up:** Mild persistent hoarseness — may indicate residual laryngeal edema or vocal cord dysfunction. Although not immediately dangerous, it should be monitored because worsening could signal recurrent obstruction. History of failed initial extubation — this client has demonstrated vulnerability to post-extubation airway obstruction. The nurse should maintain heightened vigilance for recurrence, ensure emergency airway equipment remains accessible, and advocate for close monitoring even as the client appears stable.

**NURSING EXAM KEYS REASONING:** Recovery and vulnerability coexist. The client meets all the reassuring criteria now, but the history of failure means the nurse should not become complacent. Six positive findings and two items requiring follow-up reflect the real-world complexity of post-extubation care.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Who Passes the Breathing Trial but Fails After Extubation',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 68-year-old client mechanically ventilated in the ICU for 5 days after severe community-acquired pneumonia and septic shock. Medical history includes hypertension, obesity, obstructive sleep apnea, and type 2 diabetes mellitus. Septic shock has resolved and vasopressors were discontinued 36 hours ago. The client's spouse asks, "If the ventilator is doing less work now, does that mean the tube can come out?" The nurse prepares to assess the client's readiness for weaning and extubation.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 22 — Extubation Failure ===');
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
