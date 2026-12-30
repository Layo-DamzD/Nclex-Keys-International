/**
 * Insert RN Case Study 24: The Client Rescued From a House Fire
 * 
 * Six-Layer Unfolding Case Study — Smoke Inhalation / Carbon Monoxide Poisoning
 * SATA, Matrix, Cloze Dropdown, Drag-Drop, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_SmokeInhalation.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_SmokeInhalation.js --apply       # insert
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
    content: `Medical History: Mild intermittent asthma, albuterol PRN, no drug allergies, no tobacco use, baseline alert and independent.

Nurses Notes 0210:
Arrived after rescue from nighttime house fire. Client was found confused inside an enclosed bedroom. Heavy smoke exposure estimated at several minutes before extrication.
Awake but confused about the date, repeatedly asks what happened. Reports severe headache, dizziness, and nausea.
Soot visible around the nose and mouth. Frequent coughing. Hoarse voice. Facial hair singed. No circumferential chest burns noted.

Vitals 0210:
Temperature: 37.1°C (98.8°F)
Heart rate: 118/min
Respiratory rate: 26/min
Blood pressure: 146/84 mmHg
SpO2: 98% on room air`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `0240 — 30 minutes after initial assessment:
High-concentration oxygen initiated via non-rebreather mask.
Client continues to report headache and nausea. Mildly confused but follows simple commands.
Hoarse voice persists.
Continuous cardiac monitoring initiated.

Vital Sign Trend:
0210: HR 118, RR 26, BP 146/84, SpO2 98% on room air
0240: HR 108, RR 24, BP 138/80, SpO2 100% with high-concentration oxygen

Laboratory Results:
Carboxyhemoglobin (COHb): 24%
Lactate: 5.1 mmol/L
pH: 7.34
PaCO2: 38 mmHg
PaO2: 268 mmHg on high-concentration oxygen
HCO3: 20 mEq/L`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `0300 Notes:
Client is becoming increasingly restless. States, "My throat feels tighter." Voice is more hoarse than on initial assessment. Difficulty speaking in continuous sentences. Provider and respiratory therapist notified.

Vitals 0300:
Heart rate: 122/min
Respiratory rate: 30/min
Blood pressure: 134/78 mmHg
SpO2: 97% with oxygen

Respiratory Assessment:
Voice increasingly hoarse. Frequent coughing. Oral secretions increasing. Work of breathing increased. Faint high-pitched inspiratory sound noted. Air movement present bilaterally.`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `Provider Orders 0305:
Continue high-concentration oxygen therapy
Continuous cardiac and SpO2 monitoring
Prepare for definitive airway management
Keep emergency airway equipment immediately available at bedside
Repeat ABG and co-oximetry after stabilization`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `0315 Notes:
Client is sitting upright, visibly frightened. Prominent inspiratory stridor. Unable to speak in complete sentences — only 1 to 2 words at a time. Marked accessory-muscle use. Air movement is decreasing bilaterally. Emergency airway team is at the bedside.

Vitals 0315:
Heart rate: 136/min
Respiratory rate: 36/min
Blood pressure: 108/68 mmHg
SpO2: 88% with oxygen

Respiratory Assessment:
Hoarseness severe. Stridor prominent. Speech limited to 1 to 2 words. Accessory-muscle use marked. Air movement decreasing.`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Airway secured and mechanical ventilation initiated. Treatment continues.

0400 Notes:
Airway secured. Mechanically ventilated with high-concentration oxygen.
Heart rate: 108/min
Blood pressure: 118/70 mmHg
SpO2: 100%

0800 Notes — Hours Later:
Opens eyes spontaneously. Follows commands. Hemodynamically stable. No new dysrhythmias.
Heart rate: 84/min
Blood pressure: 124/74 mmHg
SpO2: 99%

Laboratory Trend:
COHb: 24% → 4%
Lactate: 5.1 → 1.9 mmol/L
pH: 7.34 → 7.40

Respiratory Assessment 0800:
Airway secured. Bilateral breath sounds present. Small amount of soot-stained secretions suctioned from the airway. Follows commands. Sinus rhythm on cardiac monitor.`,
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
    questionText: 'Which findings require immediate attention, suggesting potentially serious inhalation-related injury? Select all that apply.',
    options: [
      'A. Confusion about the date',
      'B. Severe headache and dizziness',
      'C. Soot around the nose and mouth',
      'D. Hoarse voice',
      'E. Singed facial hair',
      'F. SpO2 98% on room air'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

Smoke inhalation injury can produce both systemic toxicity (carbon monoxide and cyanide) and direct thermal or chemical injury to the airway. The nurse must identify cues that suggest either or both processes.

**Confusion (A):** Altered mental status in a fire victim is a critical finding. It may reflect cerebral hypoxia from carbon monoxide poisoning, cyanide toxicity, or hypoxemia. The client's baseline is alert and independent, so confusion is acute and significant.

**Severe headache and dizziness (B):** Classic manifestations of carbon monoxide poisoning. CO binds hemoglobin with approximately 200 times the affinity of oxygen, reducing oxygen delivery to tissues including the brain.

**Soot around nose and mouth (C):** Indicates the client inhaled particulate matter from the smoke. Soot deposition in the upper airway signals significant smoke exposure and raises concern for thermal or chemical injury to the respiratory mucosa.

**Hoarse voice (D):** Suggests inflammation or edema of the larynx and vocal cords. In the context of smoke inhalation, hoarseness is an early warning sign of upper-airway injury that may progress to obstruction.

**Singed facial hair (E):** Indicates that the client was exposed to high temperatures near the face and airway. Singed nasal or facial hair in a fire victim raises concern for thermal injury to the upper respiratory tract.

**SpO2 98% (F) is NOT selected.** Standard pulse oximetry cannot distinguish carboxyhemoglobin from oxyhemoglobin and will overestimate the client's true oxygen-carrying capacity. A normal SpO2 reading can be falsely reassuring in carbon monoxide poisoning.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it Supports Significant Toxic Inhalation or is Potentially Misleading if Interpreted Alone.',
    matrixColumns: [
      'Supports Significant Toxic Inhalation',
      'Potentially Misleading if Interpreted Alone'
    ],
    matrixRows: [
      { rowText: 'Enclosed-space fire exposure', rowLabel: 'Enclosed-space fire exposure', correctColumns: [0] },
      { rowText: 'Carboxyhemoglobin 24%', rowLabel: 'Carboxyhemoglobin 24%', correctColumns: [0] },
      { rowText: 'Confusion and headache', rowLabel: 'Confusion and headache', correctColumns: [0] },
      { rowText: 'Lactate 5.1 mmol/L', rowLabel: 'Lactate 5.1 mmol/L', correctColumns: [0] },
      { rowText: 'SpO2 100% while receiving oxygen', rowLabel: 'SpO2 100% while receiving oxygen', correctColumns: [1] },
      { rowText: 'PaO2 268 mmHg while receiving oxygen', rowLabel: 'PaO2 268 mmHg while receiving oxygen', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

The nurse must distinguish findings that reliably indicate toxic inhalation from those that may create false reassurance.

**Supports Significant Toxic Inhalation:**

**Enclosed-space exposure:** Confined fires generate higher concentrations of toxic gases and produce greater COHb levels. This is a key risk factor.

**COHb 24%:** Normal is less than 3% for nonsmokers. A level of 24% confirms significant carbon monoxide exposure and correlates with the neurologic symptoms (headache, dizziness, confusion).

**Confusion and headache:** Directly consistent with the neurotoxic effects of carbon monoxide at this COHb level. These are not vague complaints — they are expected pathophysiologic manifestations.

**Lactate 5.1 mmol/L:** Elevated lactate indicates tissue hypoperfusion or anaerobic metabolism. In smoke inhalation, this may reflect systemic hypoxia from CO poisoning, cyanide exposure, or both.

**Potentially Misleading if Interpreted Alone:**

**SpO2 100% with oxygen:** Pulse oximetry reads carboxyhemoglobin as if it were oxyhemoglobin. A value of 100% does not confirm adequate tissue oxygenation. The client may have substantial COHb while SpO2 appears normal.

**PaO2 268 mmHg with oxygen:** A very high PaO2 on supplemental oxygen is expected — it simply reflects that the blood is carrying a large amount of dissolved oxygen. It does not mean the hemoglobin is carrying oxygen normally. COHb displaces oxygen from hemoglobin regardless of how high the PaO2 is.

**NURSING EXAM KEYS REASONING:** The dangerous finding in CO poisoning is what pulse oximetry cannot show. The nurse must always correlate SpO2 with clinical context in fire victims.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Drop-Down ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's respiratory deterioration is most concerning for {{blank1}} caused by {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'progressive upper-airway edema',
          'isolated lower-airway bronchospasm',
          'resolving carbon monoxide toxicity'
        ],
        optionsText: '',
        correctAnswer: 'progressive upper-airway edema'
      },
      {
        key: 'blank2',
        options: [
          'inhalation-related airway injury',
          'acute left ventricular failure',
          'pulmonary arterial embolism'
        ],
        optionsText: '',
        correctAnswer: 'inhalation-related airway injury'
      }
    ],
    correctAnswer: {
      blank1: 'progressive upper-airway edema',
      blank2: 'inhalation-related airway injury'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

The clinical trajectory is critical. The client arrived with hoarseness and soot deposition — early signs of upper-airway involvement. Now the voice is worsening, the client reports throat tightness, a high-pitched inspiratory sound has appeared, work of breathing is increasing, and secretions are accumulating.

**Progressive upper-airway edema** is the most concerning explanation. Inhalation of heated gases and chemical irritants causes inflammation of the mucosa lining the upper airway. Edema develops progressively, often peaking 12 to 24 hours after exposure. The sequence — hoarseness progressing to throat tightness, stridor, and increased work of breathing — is the classic evolution of upper-airway obstruction from inhalation injury.

**Incorrect blank 1 options:** Isolated lower-airway bronchospasm would primarily produce expiratory wheezing rather than inspiratory stridor and voice changes. Resolving CO toxicity would not explain worsening airway findings; it would be associated with improving neurologic status.

**Inhalation-related airway injury** is the correct etiology. The combination of soot exposure, singed facial hair, hoarseness, and now stridor with progressive symptoms all point to direct injury to the respiratory tract from inhaled smoke and chemical products of combustion.

**NURSING EXAM KEYS REASONING:** The key clinical signal is the shift from hoarseness to stridor. Hoarseness means the vocal cords are swollen. Stridor means the airway lumen is narrowing enough to produce turbulent airflow. This is a time-sensitive emergency.`
  },

  // ── LAYER 4: Generate Solutions — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'The provider has ordered preparation for definitive airway management. Place the nursing actions in priority order.',
    options: [
      'A. Continue close reassessment of airway patency, respiratory effort, and neurologic status.',
      'B. Prepare prescribed airway equipment and medications for definitive airway management.',
      'C. Maintain high-concentration oxygen.',
      'D. Ensure experienced airway personnel are immediately available.',
      'E. Obtain follow-up diagnostic specimens after immediate airway priorities are addressed.',
      'F. Document the client\'s response and interventions.'
    ],
    correctAnswer: 'Maintain high-concentration oxygen.|Ensure experienced airway personnel are immediately available.|Prepare prescribed airway equipment and medications for definitive airway management.|Continue close reassessment of airway patency, respiratory effort, and neurologic status.|Obtain follow-up diagnostic specimens after immediate airway priorities are addressed.|Document the client\'s response and interventions.',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

The nurse must prioritize actions for a client with progressive upper-airway edema who may require emergency intubation. The guiding principle is to address the most time-sensitive threats first.

**1st (C) Maintain high-concentration oxygen:** Oxygenation support is always the first respiratory intervention. This client also has CO poisoning requiring high FiO2 to accelerate CO elimination.

**2nd (D) Ensure experienced airway personnel are immediately available:** Progressive upper-airway edema can advance to complete obstruction rapidly. Once the airway is lost, bag-valve-mask ventilation may be impossible. Experienced personnel must be present before the situation becomes critical.

**3rd (B) Prepare airway equipment and medications:** With personnel en route, the nurse readies the equipment — endotracheal tubes, laryngoscope, suction, and rescue airway devices — so there is no delay when the team arrives.

**4th (A) Continue close reassessment:** The nurse monitors for further deterioration — worsening stridor, decreasing air movement, altered consciousness, dropping SpO2 — that would escalate the urgency of airway intervention.

**5th (E) Obtain follow-up specimens:** Repeat ABG and co-oximetry are important but must never take priority over securing a threatened airway.

**6th (F) Document:** Essential for continuity of care but performed after immediate priorities.

**Nursing Exam Keys CLINICAL JUDGMENT:** In upper-airway edema from inhalation injury, the window for safe intubation narrows as edema progresses. Preparation and experienced personnel must precede the crisis.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 most likely condition, 2 actions the nurse should take, 2 parameters to monitor.',
    bowtieCondition: [
      'Impending upper-airway obstruction from inhalation injury',
      'Acute pulmonary embolism',
      'Isolated carbon monoxide poisoning without airway involvement',
      'Cardiogenic pulmonary edema'
    ],
    bowtieActions: [
      'Proceed with emergency airway management',
      'Continue high-concentration oxygen and support ventilation',
      'Encourage oral fluids',
      'Delay intervention until SpO2 drops below 80%',
      'Send for routine chest imaging before airway intervention',
      'Have the client lie flat and rest'
    ],
    bowtieParameters: [
      'Air movement, respiratory effort, and level of consciousness',
      'SpO2 and response to airway interventions',
      'Bowel sounds',
      'Calf circumference',
      'Stool occult blood',
      'Urine ketones'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

**Condition — Impending upper-airway obstruction (index 0):** The client has progressed from hoarseness to prominent stridor, can only speak 1 to 2 words, has marked accessory-muscle use, decreasing air movement, tachycardia, rising respiratory rate, falling blood pressure, and SpO2 declining to 88% despite oxygen. This is the clinical picture of critical upper-airway narrowing approaching complete obstruction.

**Incorrect conditions:** Acute PE (index 1) does not explain stridor, hoarseness, or the progression from soot exposure. Isolated CO poisoning (index 2) is contradicted by the clear airway findings — this client has both CO toxicity and airway injury. Cardiogenic pulmonary edema (index 3) would present with bilateral crackles and jugular venous distention, not stridor and hoarseness.

**Correct Actions:** Proceed with emergency airway management (index 0) — the airway is failing and must be secured before complete obstruction occurs. Continue high-concentration oxygen and support ventilation (index 1) — maintain oxygenation while preparing for and during the airway procedure.

**Incorrect actions:** Encourage oral fluids (index 2) — the client has an unstable airway; oral intake is contraindicated. Delay until SpO2 below 80% (index 3) — waiting for further deterioration risks a "cannot intubate, cannot ventilate" scenario. Routine imaging before airway (index 4) — transporting an unstable airway for imaging is dangerous. Lie flat (index 5) — supine positioning worsens airway edema and respiratory effort.

**Correct Parameters:** Air movement, respiratory effort, and LOC (index 0) — these are the earliest indicators of whether the airway is continuing to narrow. SpO2 and response to interventions (index 1) — monitors oxygenation and guides the need for escalation.

**Nursing Exam Keys CLINICAL JUDGMENT:** Stridor in a smoke-inhalation victim is not a finding to observe — it is a finding that demands immediate airway preparation.`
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
      { rowText: 'COHb decreased from 24% to 4%', rowLabel: 'COHb decreased from 24% to 4%', correctColumns: [0] },
      { rowText: 'Lactate decreased to 1.9 mmol/L', rowLabel: 'Lactate decreased to 1.9 mmol/L', correctColumns: [0] },
      { rowText: 'Client follows commands appropriately', rowLabel: 'Client follows commands appropriately', correctColumns: [0] },
      { rowText: 'HR decreased from 118 to 84/min', rowLabel: 'HR decreased from 118 to 84/min', correctColumns: [0] },
      { rowText: 'Stable sinus rhythm with no new dysrhythmias', rowLabel: 'Stable sinus rhythm with no new dysrhythmias', correctColumns: [0] },
      { rowText: 'Soot-stained respiratory secretions persist', rowLabel: 'Soot-stained respiratory secretions persist', correctColumns: [1] },
      { rowText: 'Client required emergency airway placement', rowLabel: 'Client required emergency airway placement', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**NURSING EXAM KEYS REASONING**

Successful treatment should improve both the systemic toxicity and support the injured airway. The nurse must recognize improvement while identifying findings that require ongoing vigilance.

**Improvement:**

**COHb 24% → 4% (col 0):** Substantial elimination of carbon monoxide. A COHb of 4% is near normal for a nonsmoker, indicating successful treatment with high-concentration oxygen and ventilation.

**Lactate 1.9 mmol/L (col 0):** Normalized from the elevated 5.1, indicating resolution of the tissue hypoxia and anaerobic metabolism that accompanied the inhalation injury.

**Follows commands (col 0):** Earlier confusion has resolved with CO elimination and improved cerebral oxygenation. This is a meaningful neurologic improvement.

**HR 84/min (col 0):** Heart rate has decreased from the initial tachycardia of 118, reflecting improved oxygenation, reduced catecholamine response, and hemodynamic stabilization.

**Stable sinus rhythm (col 0):** No dysrhythmias developed during the course of treatment. CO poisoning can cause myocardial ischemia and dysrhythmias, so this is an important reassuring finding.

**Requires Continued Follow-Up:**

**Soot-stained secretions persist (col 1):** Continued soot-stained secretions indicate residual particulate matter in the respiratory tract. The nurse should continue monitoring for airway clearance, potential for lower-airway inflammation, and development of chemical pneumonitis or acute respiratory distress syndrome.

**Required emergency airway placement (col 1):** The fact that the client progressed to requiring intubation confirms severe airway injury. The client will require ongoing ventilator management, careful airway assessment for potential extubation, and monitoring for delayed complications such as upper-airway edema recurrence or tracheal stenosis.

**NURSING EXAM KEYS REASONING:** Compare the dangerous point with the recovery point. At worst: COHb 24%, lactate 5.1, confused, HR 118, stridor, SpO2 88%. Now: COHb 4%, lactate 1.9, follows commands, HR 84, ventilated with stable SpO2. The direction of change confirms treatment effectiveness, but the need for mechanical ventilation and persistent soot-stained secretions demand continued vigilance.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Rescued From a House Fire',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 35-year-old client is brought to the emergency department after being rescued from a nighttime house fire. The client was found confused inside an enclosed bedroom and is estimated to have had heavy smoke exposure for several minutes before extrication. Medical history is significant for mild intermittent asthma managed with albuterol as needed. The client has no known drug allergies, does not use tobacco, and is normally alert and independent.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 24 — Smoke Inhalation / Carbon Monoxide Poisoning ===');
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
