/**
 * Insert RN Case Study: RSV Bronchiolitis in an Infant
 * 
 * 6-Layer NGN Case Study with SATA, Matrix, Cloze Dropdown, MC, Fill-Blank, and Drag-Drop.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_RSVBronchiolitis.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_RSVBronchiolitis.js --apply       # insert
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
    title: 'Initial Emergency Department Presentation',
    content: `A 4-month-old infant is brought to the emergency department after 3 days of nasal congestion and cough. The parent reports that today the infant is breathing faster, taking much less formula, and is becoming increasingly difficult to console.

Age: 4 months. Weight: 6.4 kg. Nasal congestion and cough for 3 days. Temperature: 38.1\u00b0C (100.6\u00b0F). HR: 166/min. RR: 64/min. SpO\u2082: 89% on room air. Nasal flaring. Moderate subcostal and intercostal retractions. Diffuse wheezing and fine crackles. Infant takes approximately 30 mL per feeding compared with usual 120 mL. Two wet diapers during the past 12 hours. Infant remains awake and irritable.`,
    versions: [{ label: 'Initial Emergency Department Presentation', content: '' }]
  },
  {
    sectionId: 'layer2-rsv',
    title: 'RSV Confirmation and Initial Treatment',
    content: `A respiratory viral test is positive for RSV. After gentle nasal saline and suctioning: Copious nasal secretions removed. RR 60/min. SpO\u2082 88% on room air. Moderate retractions remain. Diffuse wheezing and crackles. Mucous membranes dry. Capillary refill 3 seconds. Infant refuses most of the next feeding.

Prescriptions include: Supplemental oxygen for persistent hypoxemia. Nasal saline and gentle suctioning as needed, particularly before feeding. Strict intake and output. Hydration support because oral intake is inadequate. Appropriate infection-control precautions.`,
    versions: [{ label: 'RSV Confirmation and Initial Treatment', content: '' }]
  },
  {
    sectionId: 'layer3-worsening',
    title: 'Worsening Respiratory Status',
    content: `Despite suctioning, oxygen, and hydration support, the infant's respiratory status worsens. HR 174/min. RR 70/min. SpO\u2082 90% with supplemental oxygen. Marked subcostal and intercostal retractions. Nasal flaring. Head bobbing. Expiratory wheezing. Breath sounds becoming less prominent than earlier. Feeding is stopped because the infant cannot safely coordinate sucking, swallowing, and breathing. Infant is increasingly irritable.`,
    versions: [{ label: 'Worsening Respiratory Status', content: '' }]
  },
  {
    sectionId: 'layer4-exhaustion',
    title: 'Respiratory Exhaustion',
    content: `The nurse reassesses the infant. RR has decreased from 70/min to 42/min. Respirations are now shallow and irregular. Retractions remain present but respiratory effort appears weaker. SpO\u2082 84% despite supplemental oxygen. Infant is difficult to arouse. Cry is weak. Muscle tone decreased. Breath sounds are markedly diminished bilaterally. Intermittent apnea lasting 10\u201312 seconds is observed. HR 158/min.`,
    versions: [{ label: 'Respiratory Exhaustion', content: '' }]
  },
  {
    sectionId: 'layer5-fluid',
    title: 'Fluid Bolus Prescription',
    content: `Emergency respiratory support is initiated. The provider also prescribes an isotonic fluid bolus for impaired hydration and perfusion: 0.9% sodium chloride 20 mL/kg IV. Infant's weight: 6.4 kg.`,
    versions: [{ label: 'Fluid Bolus Prescription', content: '' }]
  },
  {
    sectionId: 'layer6-recovery',
    title: 'Recovery and Discharge Preparation',
    content: `After respiratory support and continued supportive treatment, the infant improves. Awake and interacting with parent. RR 38/min. No apnea. SpO\u2082 95% on room air while awake. Minimal subcostal retractions. Improved air movement. Nasal secretions decreased. Taking smaller, more frequent feedings without significant respiratory distress. Six wet diapers during the past 24 hours. Mucous membranes moist. Capillary refill less than 2 seconds. The infant is being evaluated for discharge.`,
    versions: [{ label: 'Recovery and Discharge Preparation', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── Q1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up by the nurse? Select all that apply.',
    options: [
      'A. RR 64/min with retractions',
      'B. SpO\u2082 89% on room air',
      'C. Intake decreased from 120 mL to approximately 30 mL per feeding',
      'D. Two wet diapers during the past 12 hours',
      'E. Nasal flaring',
      'F. Temperature 38.1\u00b0C (100.6\u00b0F)'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial'],
    visibleSectionVersions: [],
    rationale: `MAJOR CONCEPT
This infant has two interconnected problems: worsening respiratory distress from RSV bronchiolitis and inadequate hydration from inability to feed while struggling to breathe. RSV inflames the small airways, increasing resistance and work of breathing. The same increased effort makes coordinated sucking/swallowing difficult, so intake drops and dehydration develops.

CORRECT OPTIONS
\u2022 A (RR 64/min with retractions) — significantly increased work of breathing in a 4-month-old.
\u2022 B (SpO\u2082 89% on room air) — hypoxemia requiring intervention.
\u2022 C (Intake decreased from 120 mL to approximately 30 mL per feeding) — 75% reduction combined with insensible losses creates serious dehydration risk.
\u2022 D (Two wet diapers during the past 12 hours) — below expected minimum, confirms inadequate hydration.
\u2022 E (Nasal flaring) — sign of increased respiratory effort in an infant.

INCORRECT OPTIONS
\u2022 F (Temperature 38.1\u00b0C) — supports the diagnosis but is not immediately dangerous compared to hypoxemia, tachypnea, and dehydration.

CLOSEST DISTRACTOR
F — students may select it because it is abnormal, but NCLEX requires distinguishing findings that need urgent intervention from those that merely support the diagnosis. The five correct findings represent the two priority problems: respiratory compromise and fluid-volume deficit.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: RSV causes inflammation and obstruction of the small airways, producing tachypnea, retractions, hypoxemia, and increased work of breathing. Increased respiratory effort impairs coordinated feeding, leading to inadequate oral intake and fluid-volume deficit from the combination of poor feeding and increased insensible losses.`
  },

  // ── Q2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each intervention, indicate whether it is Appropriate or Not Routinely Appropriate for an infant with RSV bronchiolitis.',
    matrixColumns: [
      'Appropriate',
      'Not Routinely Appropriate'
    ],
    matrixRows: [
      { rowText: 'Gentle nasal saline and suctioning', rowLabel: 'Gentle nasal saline and suctioning', correctColumns: [0] },
      { rowText: 'Supplemental oxygen for persistent hypoxemia', rowLabel: 'Supplemental oxygen for persistent hypoxemia', correctColumns: [0] },
      { rowText: 'Provide prescribed enteral or IV hydration when oral intake is inadequate', rowLabel: 'Provide prescribed enteral or IV hydration when oral intake is inadequate', correctColumns: [0] },
      { rowText: 'Give antibiotics routinely because RSV is present', rowLabel: 'Give antibiotics routinely because RSV is present', correctColumns: [1] },
      { rowText: 'Administer scheduled corticosteroids routinely for uncomplicated bronchiolitis', rowLabel: 'Administer scheduled corticosteroids routinely for uncomplicated bronchiolitis', correctColumns: [1] },
      { rowText: 'Monitor intake, urine output, respiratory effort, and oxygenation', rowLabel: 'Monitor intake, urine output, respiratory effort, and oxygenation', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial', 'layer2-rsv'],
    visibleSectionVersions: [],
    rationale: `MAJOR CONCEPT
Bronchiolitis treatment is primarily supportive. Expect interventions that maintain airway patency, correct hypoxemia, ensure hydration, and allow close monitoring.

CORRECT OPTIONS
\u2022 Gentle nasal saline and suctioning — clears secretions narrowing the infant's small airways.
\u2022 Supplemental oxygen for persistent hypoxemia — corrects SpO\u2082 below acceptable range.
\u2022 Enteral or IV hydration when oral intake is inadequate — prevents dehydration from poor feeding + increased insensible losses.
\u2022 Monitor intake, urine output, respiratory effort, and oxygenation — detects worsening or improvement.

INCORRECT OPTIONS
\u2022 Routine antibiotics for RSV — RSV is viral; antibiotics do not treat the underlying infection.
\u2022 Routine corticosteroids for uncomplicated bronchiolitis — not recommended despite wheezing.

CLOSEST DISTRACTOR
Corticosteroids — the infant is wheezing, so students may reflexively associate steroids with wheezing. NCLEX requires distinguishing bronchiolitis wheezing (inflammatory obstruction) from asthma wheezing (reversible bronchospasm).

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Wheezing in bronchiolitis is from airway inflammation and obstruction from the viral infection itself, not from bronchospasm as in asthma. This is why steroids (which target inflammation in asthma) are not routinely effective.`
  },

  // ── Q3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the statement.',
    clozeTemplate: "The infant's worsening retractions, head bobbing, and tachypnea indicate {{blank1}}. The increasingly faint breath sounds are concerning because they may indicate {{blank2}}. If this process continues, the infant is at greatest risk for {{blank3}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'increasing respiratory effort',
          'improving airway clearance',
          'resolution of bronchiolitis'
        ],
        optionsText: '',
        correctAnswer: 'increasing respiratory effort'
      },
      {
        key: 'blank2',
        options: [
          'decreasing air movement through severely narrowed airways',
          'complete resolution of wheezing',
          'improved alveolar ventilation'
        ],
        optionsText: '',
        correctAnswer: 'decreasing air movement through severely narrowed airways'
      },
      {
        key: 'blank3',
        options: [
          'respiratory muscle fatigue and respiratory failure',
          'isolated hypertension',
          'metabolic alkalosis from overfeeding'
        ],
        optionsText: '',
        correctAnswer: 'respiratory muscle fatigue and respiratory failure'
      }
    ],
    correctAnswer: {
      blank1: 'increasing respiratory effort',
      blank2: 'decreasing air movement through severely narrowed airways',
      blank3: 'respiratory muscle fatigue and respiratory failure'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer2-rsv', 'layer3-worsening'],
    visibleSectionVersions: [],
    rationale: `MAJOR CONCEPT
Worsening retractions, head bobbing, and tachypnea = increasing respiratory effort through more obstructed airways. The more dangerous finding is fainter breath sounds — wheezing requires airflow to produce sound. As obstruction worsens and airflow diminishes, wheezing becomes quieter ("silent chest"), signaling critical airway obstruction, NOT improvement.

CORRECT OPTIONS
\u2022 Blank 1: Increasing respiratory effort — retractions, head bobbing, and tachypnea are all signs of increased work of breathing.
\u2022 Blank 2: Decreasing air movement through severely narrowed airways — fainter sounds mean less airflow, not resolution.
\u2022 Blank 3: Respiratory muscle fatigue and respiratory failure — the end result if obstruction and effort continue unchecked.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Louder is not always worse and quieter is not always better. Fainter breath sounds + increasing effort = working harder but moving less air. Continued progression leads to respiratory muscle fatigue, decreased effort, ventilation failure, and respiratory arrest. This principle applies to asthma, bronchiolitis, and any obstructive airway disease. TRAPS: A falling RR with shallow irregular respirations in the context of prior tachypnea = exhaustion, not recovery.`
  },

  // ── Q4: Take Action — MC ──
  {
    type: 'multiple-choice',
    questionText: 'Which action should the nurse take first?',
    options: [
      'A. Document improvement because the respiratory rate has decreased from 70/min to 42/min.',
      'B. Attempt an oral feeding because the lower respiratory rate should improve feeding tolerance.',
      'C. Activate emergency respiratory support, maintain the airway, provide assisted oxygenation/ventilation as indicated, and prepare for escalation of ventilatory support.',
      'D. Reduce oxygen administration because excessive oxygen is causing the infant to become sleepy.'
    ],
    correctAnswer: 'C',
    difficulty: 'hard',
    visibleSectionIds: ['layer3-worsening', 'layer4-exhaustion'],
    visibleSectionVersions: [],
    rationale: `MAJOR CONCEPT
This is the respiratory exhaustion trap. The infant's RR fell from 70/min to 42/min, but every other finding indicates deterioration: shallow irregular respirations, SpO\u2082 84% despite oxygen, difficult to arouse, weak cry, decreased tone, markedly diminished breath sounds, intermittent apnea. The infant is exhausted, not improving.

CORRECT OPTION
\u2022 C — Activate emergency respiratory support, maintain airway, provide assisted oxygenation/ventilation, prepare for escalation.

INCORRECT OPTIONS
\u2022 A (Document improvement) — treats the number instead of the patient. Would delay life-saving intervention.
\u2022 B (Attempt feeding) — unsafe; infant cannot coordinate sucking/swallowing/breathing, aspiration risk.
\u2022 D (Reduce oxygen) — assumes somnolence is from oxygen, not from hypercapnia and fatigue from failing ventilation.

CLOSEST DISTRACTOR
A — the number 42 looks better than 70. A nurse who evaluates only the rate without synthesizing the full picture may incorrectly conclude improvement. NCLEX requires pattern recognition: falling RR + shallow irregular respirations + apnea + hypoxemia + decreased responsiveness + diminished breath sounds = exhaustion, not recovery.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: A falling RR in the context of worsening oxygenation, decreasing LOC, and apnea = cardinal sign of respiratory muscle fatigue and impending respiratory failure.`
  },

  // ── Q5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'Prescription: 0.9% sodium chloride 20 mL/kg IV. Weight: 6.4 kg. How many milliliters should the nurse prepare for the prescribed bolus? ________ mL',
    options: [],
    correctAnswer: '128',
    difficulty: 'hard',
    visibleSectionIds: ['layer5-fluid'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING
CALCULATION: 20 mL/kg \u00d7 6.4 kg = 128 mL. The nurse should prepare 128 mL of 0.9% sodium chloride for the prescribed IV bolus. TRAPS: The question asks for total volume, not a pump rate or infusion time. Read the prescription carefully before calculating.`
  },

  // ── Q6: Evaluate Outcomes — Drag-Drop ──
  {
    type: 'drag-drop',
    questionText: 'Place the parent-teaching priorities in order, beginning with the teaching that addresses the most immediately life-threatening reason to seek emergency care.',
    options: [
      'Seek emergency care for apnea, cyanosis, severe breathing difficulty, or inability to arouse the infant normally.',
      'Recognize increasing retractions, nasal flaring, head bobbing, or worsening respiratory effort as warning signs.',
      'Monitor feeding ability and wet diapers for evidence of adequate hydration.',
      'Use gentle nasal saline and suctioning as instructed, particularly when secretions interfere with feeding or breathing.',
      'Offer smaller, more frequent feedings while recovering, as tolerated.',
      'Perform careful hand hygiene and reduce exposure to respiratory illness and tobacco smoke.'
    ],
    correctAnswer: 'Seek emergency care for apnea, cyanosis, severe breathing difficulty, or inability to arouse the infant normally.|Recognize increasing retractions, nasal flaring, head bobbing, or worsening respiratory effort as warning signs.|Monitor feeding ability and wet diapers for evidence of adequate hydration.|Use gentle nasal saline and suctioning as instructed, particularly when secretions interfere with feeding or breathing.|Offer smaller, more frequent feedings while recovering, as tolerated.|Perform careful hand hygiene and reduce exposure to respiratory illness and tobacco smoke.',
    difficulty: 'hard',
    visibleSectionIds: ['layer6-recovery'],
    visibleSectionVersions: [],
    rationale: `MAJOR CONCEPT
Discharge teaching priorities follow the same framework as clinical care: address the most dangerous possibility first.

CORRECT OPTIONS
1. Seek emergency care for apnea, cyanosis, severe breathing difficulty, or inability to arouse — immediate life-threatening deterioration requiring urgent intervention.
2. Recognize increasing retractions, nasal flaring, head bobbing, or worsening respiratory effort as warning signs — earlier signs so care is sought before crisis.
3. Monitor feeding ability and wet diapers for evidence of adequate hydration — RSV impairs feeding and increases insensible losses.
4. Use gentle nasal saline and suctioning as instructed, particularly when secretions interfere with feeding or breathing — home secretions management.
5. Offer smaller, more frequent feedings while recovering, as tolerated — maintains intake while recovering.
6. Perform careful hand hygiene and reduce exposure to respiratory illness and tobacco smoke — infection prevention and airway protection.

NURSING EXAM KEYS REASONING
PEARLS: NCLEX prioritization for discharge teaching = same as clinical prioritization: life-threatening first, then early warning signs, then ongoing management, then prevention.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'RSV Bronchiolitis in an Infant \u2014 Acute Respiratory Distress, Dehydration, and Impending Respiratory Failure',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 4-month-old infant is brought to the emergency department after 3 days of nasal congestion and cough. The parent reports that today the infant is breathing faster, taking much less formula, and is becoming increasingly difficult to console.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: RSV Bronchiolitis ===');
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
      console.log('WARNING: No linked Question found \u2014 creating one now...');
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
