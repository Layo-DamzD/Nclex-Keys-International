/**
 * Insert RN Case Study 12: The Stroke Client Who Begins Coughing During Dinner
 * 
 * Six-Layer Unfolding Case Study — Aspiration Pneumonia
 * SATA, Matrix, Cloze Dropdown, Drag-Drop, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_Aspiration.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_Aspiration.js --apply       # insert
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
    content: `Recent ischemic stroke
Left-sided facial weakness
Modified-texture diet
Daughter assisting with feeding
Repeated coughing after drinking liquids
Wet, gurgling voice after swallowing
Food remains inside the left cheek
Client requires several attempts to swallow one mouthful
Small amount of liquid drains from the left corner of the mouth
SpO2 decreased from 96% before the meal to 92% on room air
Client states, "I'm swallowing fine."`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `The nurse immediately stops the feeding and positions the client upright. The client continues coughing for several minutes. Oral suctioning removes food particles and thin secretions. Thirty minutes later, the client reports feeling better.

Temperature: 37.0°C (98.6°F)
Heart rate: 96/min
Respiratory rate: 24/min
Blood pressure: 146/82 mmHg
SpO2: 93% on room air

Breath sounds are slightly diminished at the right base. No wheezing is present. The client is awake and denies shortness of breath.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `During the night, the client becomes increasingly restless. At 0630:

Temperature: 38.7°C (101.7°F)
Heart rate: 116/min
Respiratory rate: 30/min
Blood pressure: 118/70 mmHg
SpO2: 87% on room air

The client now has a productive cough with thick tan secretions. Coarse crackles are present over the right lower lung field. The client reports right-sided discomfort with deep inspiration.

WBC: 17,800/mm³

Chest radiograph demonstrates a new dependent right lower lobe infiltrate.`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `The provider prescribes:

Supplemental oxygen
IV antimicrobial therapy
IV isotonic fluids at a prescribed maintenance rate
Sputum culture if an adequate specimen can be obtained
Pulmonary hygiene
Continued NPO status pending swallowing evaluation
Continuous pulse oximetry`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `Despite initial treatment, the nurse notes that the client is becoming increasingly fatigued.

Respiratory rate: 34/min
SpO2: 89% despite increasing supplemental oxygen
Heart rate: 122/min
Blood pressure: 104/64 mmHg

The client is intermittently confused. Breathing is shallow between episodes of productive coughing.

ABG: pH 7.31, PaCO2 51 mmHg, PaO2 59 mmHg, HCO3 25 mEq/L

Earlier ABG: pH 7.45, PaCO2 32 mmHg, PaO2 62 mmHg, HCO3 22 mEq/L`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `The client is transferred to the ICU and receives advanced respiratory support. Antimicrobial therapy and pulmonary hygiene continue. Forty-eight hours later:

Temperature: 37.4°C (99.3°F)
Heart rate: 88/min
Respiratory rate: 20/min
Blood pressure: 126/72 mmHg
SpO2: 95% on substantially reduced oxygen support

Client is awake and follows commands. Secretions are thinner and less copious.

WBC decreased from 17,800/mm³ to 11,900/mm³

Repeat ABG: pH 7.40, PaCO2 40 mmHg, PaO2 78 mmHg, HCO3 24 mEq/L

Breath sounds remain mildly diminished with scattered crackles at the right base.`,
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
    questionText: 'Which findings most strongly suggest impaired swallowing with aspiration risk? Select all that apply.',
    options: [
      'A. Repeated coughing after drinking liquids',
      'B. Wet, gurgling voice after swallowing',
      'C. Pocketing of food inside the left cheek',
      'D. Multiple attempts required to swallow one mouthful',
      'E. Liquid leaking from the left side of the mouth',
      'F. SpO2 decreased from 96% to 92%'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Stroke can impair several components of swallowing. A client may have difficulty controlling food in the oral cavity, initiating an effective swallow, protecting the airway, or clearing material that enters the pharynx. The nurse should not rely on the client's statement that swallowing is normal. Neurologic injury can impair awareness of deficits, and aspiration can occur even when the client does not recognize the problem. All six findings form a cluster strongly concerning for dysphagia with aspiration risk.

A. Repeated coughing after liquids indicates material may have entered or approached the airway. B. Wet, gurgling voice suggests retained secretions or liquid near laryngeal structures. C. Pocketing food indicates impaired oral motor control from facial weakness. D. Multiple swallow attempts suggest inefficient swallowing. E. Liquid leaking indicates poor lip seal from facial weakness. F. Decreasing SpO2 during a meal alongside coughing increases concern for aspiration.

NURSING EXAM KEYS REASONING: Do not anchor on the fact that the client previously passed a swallowing screen. Neurologic function can change. A screen does not guarantee that every food consistency will remain safe. The current bedside findings override earlier reassurance.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each nursing action, indicate whether it is Appropriate Now or Not Appropriate Now.',
    matrixColumns: [
      'Appropriate Now',
      'Not Appropriate Now'
    ],
    matrixRows: [
      { rowText: 'Keep the client NPO pending swallowing reassessment', rowLabel: 'Keep the client NPO pending swallowing reassessment', correctColumns: [0] },
      { rowText: 'Request formal swallowing evaluation', rowLabel: 'Request formal swallowing evaluation', correctColumns: [0] },
      { rowText: 'Maintain upright positioning', rowLabel: 'Maintain upright positioning', correctColumns: [0] },
      { rowText: 'Resume thin liquids because coughing has stopped', rowLabel: 'Resume thin liquids because coughing has stopped', correctColumns: [1] },
      { rowText: 'Perform frequent respiratory assessment', rowLabel: 'Perform frequent respiratory assessment', correctColumns: [0] },
      { rowText: 'Give oral medications with water before the swallowing evaluation', rowLabel: 'Give oral medications with water before the swallowing evaluation', correctColumns: [1] },
      { rowText: 'Ensure suction equipment remains available', rowLabel: 'Ensure suction equipment remains available', correctColumns: [0] },
      { rowText: 'Document the swallowing-related findings and interventions', rowLabel: 'Document the swallowing-related findings and interventions', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The immediate coughing episode has ended, but the aspiration risk has not disappeared. The priority is preventing additional aspiration while determining the severity and mechanism of the swallowing impairment.

Keep NPO (Appropriate): Additional food, fluids, and oral medications may result in another aspiration event. Request formal swallowing evaluation (Appropriate): The evaluation can determine which consistencies, positioning strategies, or swallowing techniques are safe. Maintain upright positioning (Appropriate): Reduces aspiration risk and supports pulmonary expansion. Resume thin liquids (Not Appropriate): The absence of current coughing does not establish safe swallowing. Repeating the exposure could produce additional aspiration. Give oral medications with water (Not Appropriate): NPO includes avoiding oral medications unless an appropriate alternative is established. Perform frequent respiratory assessment (Appropriate): Aspiration complications may not become fully apparent immediately. Ensure suction equipment (Appropriate): The client has impaired airway protection. Document findings (Appropriate): The nurse should document the observed swallowing difficulty, respiratory changes, interventions, and response.

CLOSEST DISTRACTOR: Resume thin liquids. The client feels better and is no longer coughing. That does not mean the underlying dysphagia has resolved. The nurse treats the risk, not simply the visible coughing episode.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Drop-Down ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's new findings are most consistent with {{blank1}}, most likely resulting from {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'aspiration pneumonia',
          'acute cardiogenic pulmonary edema',
          'spontaneous pneumothorax'
        ],
        optionsText: '',
        correctAnswer: 'aspiration pneumonia'
      },
      {
        key: 'blank2',
        options: [
          'entry of oropharyngeal or gastric material into the lower respiratory tract',
          'acute left ventricular failure',
          'rupture of a pleural bleb'
        ],
        optionsText: '',
        correctAnswer: 'entry of oropharyngeal or gastric material into the lower respiratory tract'
      }
    ],
    correctAnswer: {
      blank1: 'aspiration pneumonia',
      blank2: 'entry of oropharyngeal or gastric material into the lower respiratory tract'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The clinical picture has changed. Layer 1 demonstrated aspiration risk. Layer 2 focused on preventing additional aspiration. Layer 3 provides evidence of a pulmonary infectious complication. The strongest cues are: documented aspiration-type event, new fever, leukocytosis, productive cough, purulent-appearing secretions, focal crackles, new dependent infiltrate, worsening hypoxemia. Together, these findings strongly support aspiration pneumonia. Aspiration pneumonia develops when contaminated oropharyngeal or gastric material enters the lower respiratory tract. Neurologic impairment and dysphagia significantly increase risk. Dependent lung regions are commonly affected because aspirated material follows gravity. The new right lower lobe infiltrate is clinically compatible with aspiration into a dependent pulmonary region.

Incorrect options: Cardiogenic pulmonary edema is more commonly associated with bilateral findings and evidence of cardiac congestion. The fever, leukocytosis, purulent secretions, focal infiltrate, and preceding aspiration event make pneumonia more likely. Spontaneous pneumothorax would cause sudden dyspnea, unilateral diminished or absent breath sounds, and possibly hyperresonance. It does not explain the fever, leukocytosis, productive cough, and focal infiltrate.

NURSING EXAM KEYS REASONING: Follow the timeline. Stroke, dysphagia, aspiration event, material enters dependent lung region, inflammatory and infectious response develops, fever plus leukocytosis plus secretions plus infiltrate plus hypoxemia. The timeline is part of the diagnosis.`
  },

  // ── LAYER 4: Generate Solutions — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'The nurse enters the room and finds the client coughing forcefully, with SpO2 85% and increased work of breathing. Place the nursing actions in the order they should be performed.',
    options: [
      'A. Administer the prescribed IV antimicrobial therapy.',
      'B. Reassess oxygen saturation, breath sounds, respiratory effort, and mental status.',
      'C. Position the client upright and assess airway patency.',
      'D. Apply or titrate prescribed supplemental oxygen.',
      'E. Assist with secretion clearance and suction as clinically indicated.',
      'F. Obtain the prescribed sputum specimen if an adequate sample becomes available without delaying stabilization.'
    ],
    correctAnswer: 'Position the client upright and assess airway patency.|Apply or titrate prescribed supplemental oxygen.|Assist with secretion clearance and suction as clinically indicated.|Reassess oxygen saturation, breath sounds, respiratory effort, and mental status.|Obtain the prescribed sputum specimen if an adequate sample becomes available without delaying stabilization.|Administer the prescribed IV antimicrobial therapy.',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The nurse prioritizes immediate threats using airway and breathing principles. The client is acutely hypoxemic. Culture collection and antimicrobial administration are important but neither takes priority over immediate respiratory stabilization.

1st (C) Position upright and assess airway: Promotes lung expansion and reduces the likelihood that secretions will further compromise ventilation. 2nd (D) Apply supplemental oxygen: SpO2 of 85% represents significant hypoxemia. Oxygenation must be supported immediately. 3rd (E) Secretion clearance: Retained secretions can worsen ventilation-perfusion mismatch and airway obstruction. 4th (B) Reassess: Determine whether interventions improved SpO2, respiratory effort, air movement, breath sounds, and mental status. 5th (F) Obtain sputum specimen: Ideally obtained before antimicrobial regimen substantially affects culture yield, but must never delay stabilization. 6th (A) Administer antimicrobial therapy: Should be initiated promptly after immediate respiratory priorities and appropriate cultures.

Nursing Exam Keys CLINICAL JUDGMENT: Never prioritize a diagnostic specimen over an unstable client's airway and breathing.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 most likely complication, 2 actions the nurse should take, 2 parameters to monitor',
    bowtieCondition: [
      'Impending acute respiratory failure',
      'Compensated metabolic alkalosis',
      'Stable aspiration pneumonia responding to treatment',
      'Acute hyperglycemic crisis'
    ],
    bowtieActions: [
      'Escalate care immediately and prepare for advanced ventilatory support',
      'Maintain oxygen therapy and continuous respiratory monitoring',
      'Encourage the client to sleep and reassess in 2 hours',
      'Give oral fluids to thin secretions',
      'Place the client flat to decrease energy expenditure',
      'Discontinue oxygen because PaCO2 is elevated'
    ],
    bowtieParameters: [
      'Level of consciousness and respiratory effort',
      'ABG trend and oxygen saturation',
      'Bowel sounds and abdominal girth',
      'Serum calcium and phosphate',
      'Pupillary accommodation',
      'Urine ketones'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This layer deliberately changes the meaning of the respiratory rate. Earlier, the client was tachypneic with a PaCO2 of 32 mmHg. The low PaCO2 showed that the client was still able to increase ventilation and eliminate carbon dioxide. Now the client remains tachypneic but PaCO2 has risen to 51 mmHg. That is dangerous. A severely distressed client who should be hyperventilating but instead begins retaining carbon dioxide may be losing the ability to sustain adequate alveolar ventilation. Combine that with shallow respirations, increasing fatigue, confusion, persistent hypoxemia, and falling pH. The pattern supports impending acute respiratory failure.

The ABG trend is critical: Earlier pH 7.45/PaCO2 32, now pH 7.31/PaCO2 51. The client has shifted from respiratory alkalosis to acute respiratory acidosis. The respiratory muscles may be tiring while pulmonary disease impairs gas exchange.

Correct Actions: Escalate care immediately and prepare for ventilatory support (index 0) — the nurse should immediately notify the appropriate rapid-response or critical-care team. Maintain oxygen therapy and continuous respiratory monitoring (index 1) — an elevated PaCO2 is not a reason to abruptly remove oxygen from a hypoxemic client.

Incorrect: Encourage sleep (index 2) — increasing somnolence may represent respiratory failure. Give oral fluids (index 3) — the client remains NPO due to severe dysphagia. Place flat (index 4) — supine positioning impairs lung expansion. Discontinue oxygen (index 5) — dangerous; the client has persistent hypoxemia.

Correct Parameters: Level of consciousness and respiratory effort (index 0) — deteriorating consciousness may signal progression toward respiratory arrest. ABG trend and oxygen saturation (index 1) — PaCO2 and pH provide critical information about ventilation.

CLOSEST DISTRACTOR: Stable aspiration pneumonia responding to treatment. The diagnosis remains present, but the question asks for the new complication. The candidate must update the hypothesis when new data appear.`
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
      { rowText: 'Client awake and follows commands', rowLabel: 'Client awake and follows commands', correctColumns: [0] },
      { rowText: 'PaCO2 decreased from 51 to 40 mmHg', rowLabel: 'PaCO2 decreased from 51 to 40 mmHg', correctColumns: [0] },
      { rowText: 'pH increased from 7.31 to 7.40', rowLabel: 'pH increased from 7.31 to 7.40', correctColumns: [0] },
      { rowText: 'WBC decreased to 11,900/mm³', rowLabel: 'WBC decreased to 11,900/mm³', correctColumns: [0] },
      { rowText: 'SpO2 95% on reduced oxygen support', rowLabel: 'SpO2 95% on reduced oxygen support', correctColumns: [0] },
      { rowText: 'Secretions are thinner and less copious', rowLabel: 'Secretions are thinner and less copious', correctColumns: [0] },
      { rowText: 'Persistent right-basilar crackles', rowLabel: 'Persistent right-basilar crackles', correctColumns: [1] },
      { rowText: 'Continued need for supplemental oxygen', rowLabel: 'Continued need for supplemental oxygen', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Successful treatment should improve both the infection and the respiratory failure. This client demonstrates substantial improvement but not complete resolution. The nurse should recognize both facts simultaneously.

Improvement: Awake and follows commands (earlier confusion resolved with improved cerebral oxygenation). PaCO2 40 mmHg (major improvement from 51). pH 7.40 (resolution of respiratory acidemia). WBC 11,900/mm³ (downward trend from 17,800 suggests improving infection control, though not fully normalized). SpO2 95% on reduced oxygen (stronger evidence of improvement than achieving 95% on escalating oxygen — the client maintains adequate saturation while requiring less support). Secretions thinner and less copious (supports resolution of pulmonary inflammatory process).

Requires Continued Follow-Up: Persistent right-basilar crackles (residual crackles suggest the affected pulmonary region has not completely recovered; continue respiratory assessment and prescribed pulmonary hygiene). Continued supplemental oxygen requirement (oxygenation has improved but the client has not yet returned fully to baseline; continue and reassess as prescribed).

NURSING EXAM KEYS REASONING: Compare the dangerous point with the recovery point. During deterioration: PaCO2 51, pH 7.31, PaO2 59, confusion, shallow breathing, increasing oxygen requirement. After treatment: PaCO2 40, pH 7.40, PaO2 78, awake, RR 20, reduced oxygen requirement. The direction of change is what tells the story.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Stroke Client Who Begins Coughing During Dinner',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 77-year-old client is hospitalized on a neurologic step-down unit 2 days after an acute ischemic stroke involving the right cerebral hemisphere. The client's medical history includes hypertension, atrial fibrillation, type 2 diabetes mellitus, and gastroesophageal reflux disease. The client has left-sided facial weakness and mild left hemiparesis. Earlier in the admission, the client passed an initial bedside swallowing screen and was prescribed a modified-texture diet. During the evening meal, the client's daughter assists with feeding. Approximately halfway through the meal, the daughter activates the call bell and tells the nurse, "He keeps coughing when he drinks. He says he's okay, but his voice sounds strange." The nurse enters the room.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 12 — Aspiration Pneumonia ===');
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
