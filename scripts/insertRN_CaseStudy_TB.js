/**
 * Insert RN Case Study 19: The Client With "Pneumonia" Who Has Been Coughing for Weeks
 * 
 * Six-Layer Unfolding Case Study — Tuberculosis / Airborne Precautions / Hemoptysis
 * SATA, Drag-Drop, Cloze Dropdown, SATA, Multiple-Choice, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_TB.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_TB.js --apply       # insert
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
    content: `Persistent cough for approximately 6 weeks
Intermittent blood-streaked sputum
Unintentional 8-kg weight loss over 2 months
Poor appetite
Drenching night sweats
Intermittent low-grade fever
Increasing fatigue
Recently lived in a crowded temporary housing facility
Completed a full course of oral antibiotics for presumed bacterial pneumonia without improvement
Temperature: 38.1°C (100.6°F)
Heart rate: 104/min
Respiratory rate: 24/min
SpO2: 93% on room air`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `The triage nurse has notified the charge nurse of suspected pulmonary tuberculosis based on the client's presentation and history. The client has not yet been placed in an appropriate treatment room. Several other clients are seated in the nearby waiting area.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `Chest radiograph: bilateral upper-lobe abnormalities with cavitary changes
Respiratory specimens obtained
Rapid molecular test detects Mycobacterium tuberculosis complex
Drug resistance testing pending
Client on airborne precautions

Several hours later, the nurse enters the room and notices approximately 30 mL of bright-red blood mixed with sputum in the emesis basin. The client states, "I've coughed up little streaks before, but never this much."

Heart rate: 112/min
Respiratory rate: 28/min
Blood pressure: 126/76 mmHg
SpO2: 91% on room air
Client remains alert`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `Twenty minutes later, the client suddenly begins coughing repeatedly. A substantially larger volume of bright-red blood is produced. The client appears frightened and states, "I can't breathe."

Heart rate: 132/min
Respiratory rate: 34/min
Blood pressure: 108/66 mmHg
SpO2: 84%
Conscious
Active hemoptysis observed`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `Emergency personnel arrive. The client continues to cough large amounts of blood. The nurse learns that imaging showed the most extensive cavitary disease in the right upper lung. The client remains spontaneously breathing but is increasingly hypoxemic.`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Definitive critical-care management was provided and bleeding has been controlled. Forty-eight hours later:

Airborne isolation room
Multidrug antituberculous therapy initiated
Temperature: 37.4°C (99.3°F)
Heart rate: 88/min
Respiratory rate: 18/min
Blood pressure: 122/72 mmHg
SpO2: 95% on low-flow oxygen
No further large-volume hemoptysis
Occasional blood-streaked sputum
Appetite improving

Client asks: "Since I'm feeling better, can everyone stop wearing those respirators now?"`,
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
    questionText: "Which findings should increase the nurse's suspicion for active pulmonary tuberculosis?",
    options: [
      'A. Persistent cough for approximately 6 weeks',
      'B. Blood-streaked sputum',
      'C. Significant unintentional weight loss',
      'D. Drenching night sweats',
      'E. Recent residence in a crowded congregate setting',
      'F. Failure of symptoms to resolve after treatment for presumed bacterial pneumonia'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Recognition of classic pulmonary tuberculosis clinical cues.

**Correct:** All six findings are consistent with active pulmonary tuberculosis.

A. Persistent cough for approximately 6 weeks — Prolonged productive cough is the most common presenting symptom of pulmonary TB. Duration exceeding 2 to 3 weeks in a client without chronic pulmonary disease is highly suspicious.

B. Blood-streaked sputum — Hemoptysis in the context of chronic cough, constitutional symptoms, and cavitary lung disease strongly suggests pulmonary TB. Cavity formation erodes into bronchial or pulmonary vessels, causing bleeding.

C. Significant unintentional weight loss — An 8-kg loss over 2 months with poor appetite is characteristic of the chronic catabolic state produced by active TB infection.

D. Drenching night sweats — Profuse nocturnal diaphoresis is a classic constitutional symptom of TB. It reflects the inflammatory and cytokine-mediated response to persistent mycobacterial infection.

E. Recent residence in a crowded congregate setting — TB transmission requires prolonged close contact with an infectious person in an enclosed space. Temporary housing facilities are a well-documented risk environment for TB exposure.

F. Failure of symptoms to resolve after treatment for presumed bacterial pneumonia — Community-acquired pneumonia caused by typical bacterial pathogens should respond to appropriate oral antibiotics. Failure to improve suggests an alternative or additional diagnosis, and TB is a leading consideration when the clinical picture includes chronic cough, constitutional symptoms, and risk factors.

**NURSING EXAM KEYS REASONING:** The nurse does not need to wait for confirmatory testing before recognizing that the clinical picture is concerning for TB. Early recognition of the pattern — prolonged cough, hemoptysis, weight loss, night sweats, exposure risk, and treatment failure — triggers appropriate infection-control measures and diagnostic workup. The cluster matters more than any single finding.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When a client has multiple concurrent findings consistent with a serious communicable disease, the nurse's role is to recognize the pattern and escalate. Delaying action because no single finding is definitive puts others at risk.`
  },

  // ── LAYER 2: Analyze Cues — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'Place the nursing actions in the order they should occur.',
    options: [
      "A. Arrange collection of appropriate respiratory specimens according to the diagnostic plan.",
      'B. Place a surgical mask on the client.',
      'C. Move the client promptly to an airborne infection isolation room.',
      'D. Ensure staff entering the room use appropriate respiratory protection.',
      "E. Notify the appropriate clinical team of suspected airborne infection and initiate the facility's isolation process.",
      'F. Explain the reason for the precautions to the client.'
    ],
    correctAnswer: "Place a surgical mask on the client.|Move the client promptly to an airborne infection isolation room.|Notify the appropriate clinical team of suspected airborne infection and initiate the facility's isolation process.|Ensure staff entering the room use appropriate respiratory protection.|Explain the reason for the precautions to the client.|Arrange collection of appropriate respiratory specimens according to the diagnostic plan.",
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Prioritization of infection-control actions for a client with suspected pulmonary TB in a shared waiting area.

**Correct Order:**

1st (B) Place a surgical mask on the client — Source control is the immediate priority. The client is in a shared waiting area with other vulnerable people nearby. Masking the client reduces the release of infectious droplet nuclei into the environment. This action takes seconds and can be performed immediately.

2nd (C) Move the client to an airborne infection isolation room — The client must be removed from the shared space as quickly as possible. The longer the client remains in the waiting area, the greater the exposure risk to others.

3rd (E) Notify the clinical team and initiate the isolation process — Once the client is masked and isolated, the nurse activates the broader response: informing providers, infection control, and initiating contact tracing if needed.

4th (D) Ensure staff use appropriate respiratory protection — With the client in an AIIR, staff who enter must wear N95 or higher-level respirators. This is done after the client is isolated because the immediate environmental risk to others has been addressed.

5th (F) Explain the reason for the precautions to the client — Client education is essential but does not take priority over source control, environmental isolation, and team notification. Once the client is isolated and the system is activated, the nurse provides clear, compassionate explanation.

6th (A) Arrange collection of respiratory specimens — Diagnostic specimens are critical for confirming TB, but collection does not supersede the infection-control priorities. The client must be isolated and the team notified before diagnostic activities are arranged.

**NURSING EXAM KEYS REASONING:** The question tests the principle that protecting others from a transmissible pathogen takes priority over diagnostics and education. The order follows a logical chain: stop the source, remove the hazard, activate the system, protect staff, educate the client, and then proceed with diagnostics.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The critical thinking error to avoid is placing specimen collection or client education before source control and isolation. No matter how important diagnosis and understanding are, they cannot be done safely until the client is no longer exposing others.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: "Complete the sentence.",
    clozeTemplate: "The client's new finding is most consistent with {{blank1}} and is concerning because pulmonary TB can {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'worsening hemoptysis',
          'hematemesis',
          'epistaxis'
        ],
        optionsText: '',
        correctAnswer: 'worsening hemoptysis'
      },
      {
        key: 'blank2',
        options: [
          'damage pulmonary or bronchial vessels within diseased lung tissue',
          'cause acute gastric ulcer perforation',
          'obstruct the upper airway through tonsillar enlargement'
        ],
        optionsText: '',
        correctAnswer: 'damage pulmonary or bronchial vessels within diseased lung tissue'
      }
    ],
    correctAnswer: {
      blank1: 'worsening hemoptysis',
      blank2: 'damage pulmonary or bronchial vessels within diseased lung tissue'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Distinguishing hemoptysis from other sources of bleeding and understanding the mechanism of TB-related hemorrhage.

**Correct:**

Blank 1: Worsening hemoptysis. The client has a history of blood-streaked sputum and has now produced approximately 30 mL of bright-red blood from the respiratory tract during coughing. Hemoptysis is defined as the expectoration of blood originating from below the glottis. The blood appeared in the emesis basin during a coughing episode and was mixed with sputum — this is hemoptysis, not vomiting of blood.

Blank 2: Damage pulmonary or bronchial vessels within diseased lung tissue. Cavitary TB progressively destroys lung parenchyma. As cavities expand, they can erode into adjacent pulmonary or bronchial arteries (Rasmussen aneurysm is a well-known complication). The client's imaging already shows bilateral upper-lobe cavitary disease, which is the anatomic substrate for vessel erosion and significant bleeding.

**Incorrect:**

Hematemesis — This refers to vomiting of blood originating from the gastrointestinal tract. The blood in this scenario was produced during coughing, was mixed with sputum, and the client has confirmed pulmonary disease with cavitary changes. There is no evidence of GI bleeding.

Epistaxis — This refers to bleeding from the nasal passages. The blood originated from below the glottis, not the nose. The client coughed it up, it was mixed with sputum, and cavitary pulmonary disease provides a clear mechanism.

Acute gastric ulcer perforation — TB does not directly cause gastric ulcer perforation. This option confuses GI pathology with pulmonary pathology.

Upper airway obstruction through tonsillar enlargement — TB can cause tonsillar involvement, but the mechanism of hemorrhage described here is vessel erosion within cavitary lung disease, not tonsillar obstruction.

**NURSING EXAM KEYS REASONING:** The distinction between hemoptysis and hematemesis is clinically important because the differential diagnosis, urgency, and management differ. The key is to identify the source of bleeding by the clinical context: coughing, sputum, and cavitary lung disease point to hemoptysis.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When a client with confirmed cavitary TB develops new bleeding, the nurse should anticipate that the bleeding may worsen. The structural damage is progressive. Even if the initial volume is modest, the underlying mechanism — vessel erosion within a cavity — has the potential for life-threatening hemorrhage.`
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'Which actions should the nurse take immediately?',
    options: [
      'A. Activate emergency assistance and remain with the client.',
      'B. Support airway and oxygenation while preparing for suction and advanced airway management if required.',
      'C. Quantify or estimate the bleeding while continuing stabilization efforts.',
      'D. Encourage the client to repeatedly swallow the blood to reduce coughing.',
      'E. Maintain airborne precautions during emergency care using appropriate respiratory protection.',
      'F. Delay emergency interventions until a chest radiograph confirms the bleeding source.'
    ],
    correctAnswer: ['A', 'B', 'C', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Emergency nursing actions for massive hemoptysis in a client with confirmed pulmonary TB.

**Correct:**

A. Activate emergency assistance and remain with the client — The client is experiencing active, large-volume hemoptysis with rapid deterioration (SpO2 84%, HR 132, RR 34, BP falling). This is a life-threatening emergency requiring immediate additional support. The nurse must not leave the client alone.

B. Support airway and oxygenation while preparing for suction and advanced airway management if required — The two immediate threats are airway compromise from aspirated blood and hypoxemia. The nurse supports the airway, applies supplemental oxygen, and prepares for suctioning or intubation if the airway becomes obstructed.

C. Quantify or estimate the bleeding while continuing stabilization efforts — Estimating blood loss (the emesis basin contains a substantially larger volume than the earlier 30 mL) informs the severity assessment and guides resuscitation. This is done concurrently with stabilization, not as a separate step.

E. Maintain airborne precautions during emergency care using appropriate respiratory protection — TB remains transmissible. The emergency does not suspend infection-control requirements. All personnel entering the room must continue to use N95 or equivalent respiratory protection.

**Incorrect:**

D. Encourage the client to repeatedly swallow the blood to reduce coughing — Swallowing blood does not protect the airway. It can cause vomiting, aspiration of gastric contents, and does nothing to address the respiratory source of bleeding. The priority is airway protection, not suppression of the cough.

F. Delay emergency interventions until a chest radiograph confirms the bleeding source — The client is actively hemorrhaging and becoming hypoxemic. Waiting for imaging is inappropriate in an unstable client. Stabilization and airway management take absolute priority over diagnostic confirmation.

**NURSING EXAM KEYS REASONING:** This question tests the nurse's ability to simultaneously manage two problems: a life-threatening hemorrhage and an infectious disease. The correct actions address both. The incorrect actions either fail to protect the airway (D) or delay necessary care for diagnostics (F).

**CLOSEST DISTRACTOR:** Option D may appeal to candidates who focus narrowly on "stopping the cough" without considering what happens to swallowed blood. The correct principle is that airway protection requires keeping the airway clear, not diverting blood to the stomach.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** In emergencies involving an infectious disease, the nurse must maintain infection control without allowing it to delay life-saving interventions. The correct response integrates both priorities simultaneously.`
  },

  // ── LAYER 5: Take Action — Multiple-Choice ──
  {
    type: 'multiple-choice',
    questionText: 'While definitive airway and hemorrhage management are being mobilized, which position is most appropriate if the bleeding is believed to originate predominantly from the right lung?',
    options: [
      'A. Right side down',
      'B. Left side down',
      'C. Supine with legs elevated',
      'D. Trendelenburg'
    ],
    correctAnswer: 'A',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Lateral positioning to protect the unaffected lung during unilateral pulmonary hemorrhage.

**Correct:** Right side down. When hemoptysis originates predominantly from one lung, the nurse positions the client with the bleeding lung in the dependent position (right side down when the right lung is the source). This uses gravity to prevent blood from draining into the healthy lung. Blood in the non-bleeding left lung would compromise its gas exchange capacity, which would be catastrophic because the right lung is already compromised by both the underlying TB and the bleeding.

**Incorrect:**

B. Left side down — This would place the healthy (non-bleeding) left lung in the dependent position. Blood from the right lung would drain into the left lung by gravity, potentially causing bilateral pulmonary compromise and loss of the only functional lung.

C. Supine with legs elevated — Supine positioning does not prevent blood from the bleeding lung entering the healthy lung. The client would be at risk for aspirating blood into the left lung.

D. Trendelenburg — Head-down positioning would increase the risk of blood draining from the right lung into the left lung and could worsen aspiration. It has no role in hemoptysis management.

**CLOSEST DISTRACTOR:** Left side down (B). Candidates who have studied oxygenation optimization may recall that placing the "good lung down" improves ventilation-perfusion matching in conditions like unilateral pneumonia or atelectasis. However, massive hemoptysis creates a different problem: the risk is not V/Q mismatch — it is blood flooding the healthy lung and destroying its function. In hemoptysis, the goal is to keep blood out of the healthy lung, so the bleeding lung goes down. Applying a principle from one clinical scenario to a different scenario is a common NCLEX distractor strategy.

**NURSING EXAM KEYS REASONING:** The key distinction is between protecting oxygenation (good lung down) and protecting the airway from blood (bleeding lung down). These are different clinical problems with different positional strategies. The nurse must match the intervention to the specific problem.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When a candidate recognizes a familiar principle (good lung down for oxygenation) but the clinical situation involves a different threat (hemorrhage into the healthy lung), the candidate must adjust. Rigidly applying a principle outside its context is a judgment error.`
  },

  // ── LAYER 6: Evaluate Outcomes — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding or statement, indicate whether it represents Clinical Improvement or Requires Continued Intervention/Follow-Up.',
    matrixColumns: [
      'Clinical Improvement',
      'Requires Continued Intervention / Follow-Up'
    ],
    matrixRows: [
      { rowText: 'No recurrence of large-volume hemoptysis', rowLabel: 'No recurrence of large-volume hemoptysis', correctColumns: [0] },
      { rowText: 'RR decreased to 18/min', rowLabel: 'RR decreased to 18/min', correctColumns: [0] },
      { rowText: 'SpO2 95% on reduced oxygen support', rowLabel: 'SpO2 95% on reduced oxygen support', correctColumns: [0] },
      { rowText: 'Temperature decreased to 37.4°C', rowLabel: 'Temperature decreased to 37.4°C', correctColumns: [0] },
      { rowText: 'Appetite improving', rowLabel: 'Appetite improving', correctColumns: [0] },
      { rowText: 'Occasional blood-streaked sputum persists', rowLabel: 'Occasional blood-streaked sputum persists', correctColumns: [1] },
      { rowText: 'Client believes feeling better means airborne precautions can automatically stop', rowLabel: 'Client believes feeling better means airborne precautions can automatically stop', correctColumns: [1] },
      { rowText: 'Ongoing assessment of infectiousness is still required', rowLabel: 'Ongoing assessment of infectiousness is still required', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Distinguishing clinical improvement from findings requiring continued vigilance in a client recovering from TB-related hemoptysis.

**Correct — Clinical Improvement:**

No recurrence of large-volume hemoptysis — Bleeding has been controlled, indicating that definitive management was effective.

RR decreased to 18/min — Normal from a previously tachypneic state (34/min at worst), reflecting improved respiratory status.

SpO2 95% on reduced oxygen support — The client maintains adequate oxygenation on less supplemental oxygen, demonstrating meaningful pulmonary recovery.

Temperature decreased to 37.4°C — Down from 38.1°C on presentation, suggesting early response to antituberculous therapy.

Appetite improving — The client is beginning to recover from the catabolic state associated with active TB. Nutritional recovery supports immune function and healing.

**Correct — Requires Continued Intervention/Follow-Up:**

Occasional blood-streaked sputum persists — Although large-volume bleeding has stopped, persistent blood-streaked sputum indicates ongoing vascular involvement. The nurse must continue monitoring for recurrence. This finding requires continued surveillance and clinical follow-up.

Client believes feeling better means airborne precautions can automatically stop — This is a knowledge deficit that could lead to premature discontinuation of precautions. Feeling better after 48 hours of therapy does not mean the client is no longer infectious. The nurse must provide education about the criteria for discontinuing airborne precautions, which is based on serial negative sputum acid-fast bacillus smears and cultures, not subjective symptom improvement.

Ongoing assessment of infectiousness is still required — The client has been on therapy for only 48 hours. Conversion from infectious to non-infectious status typically requires weeks of effective multidrug therapy and documented negative sputum studies. The nurse must continue to enforce precautions and monitor for infectiousness.

**NURSING EXAM KEYS REASONING:** Clinical improvement and resolution of infectiousness are related but not identical concepts. A client can feel markedly better while still harboring viable, transmissible organisms. The nurse evaluates two separate questions: Is the client medically improving? And is the client still a transmission risk? Both must be answered independently.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The nurse must not allow the client's subjective improvement to become the standard for discontinuing precautions. The evidence-based criteria — serial negative sputum studies — determine when airborne precautions can be safely removed. Client education about this distinction is part of the nurse's evaluative role.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client With "Pneumonia" Who Has Been Coughing for Weeks',
  category: 'Adult Health',
  clientNeed: 'Safety and Infection Control',
  type: '6-question',
  scenario: `A 43-year-old client arrives at the ED reporting worsening weakness, shortness of breath, and a persistent cough. The client says, "I thought it was just a bad cold, but it won't go away." Reports being treated at an urgent care clinic 3 weeks ago for presumed community-acquired pneumonia. Completed oral antibiotics without improvement. No documented chronic pulmonary disease. During triage, the nurse notices the client appears thin, fatigued, and repeatedly covers the mouth while coughing.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 19 — Tuberculosis / Airborne Precautions / Hemoptysis ===');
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
