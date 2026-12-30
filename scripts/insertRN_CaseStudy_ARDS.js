/**
 * Insert RN Case Study: ARDS / Refractory Hypoxemia
 * 
 * 7-Layer NGN Case Study with SATA, Matrix (2-col), Cloze Dropdown, Fill-Blank.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_ARDS.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_ARDS.js --apply       # insert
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
    sectionId: 'layer1-scenario',
    title: 'Client Scenario',
    content: `A 63-year-old client is admitted to the ICU with septic shock secondary to severe community-acquired pneumonia. Medical history includes type 2 diabetes mellitus, hypertension, and chronic kidney disease stage 2. No history of heart failure or chronic lung disease. During the previous 24 hours, received IV antibiotics, crystalloid fluid resuscitation, and vasopressor support. Blood cultures positive.

Early this morning, the bedside nurse notices the respiratory status changing. The client repeatedly removes the oxygen device and says, "I feel like I'm breathing, but the oxygen isn't getting into me." The nurse notices increasing restlessness and respiratory effort despite progressively increasing supplemental oxygen.`,
    versions: [{ label: 'Client Scenario', content: '' }]
  },
  {
    sectionId: 'layer1-findings',
    title: 'Vital Signs and Physical Findings',
    content: `Respiratory rate: 34/min
Heart rate: 118/min
Blood pressure: 104/64 mmHg (on vasopressor)
Oxygen saturation: 84% on nonrebreather mask
Diffuse bilateral crackles
Increasing accessory muscle use
Increasing restlessness and difficulty concentrating
Chest radiograph: new diffuse bilateral pulmonary opacities
Urine output: 32 mL/hr`,
    versions: [{ label: 'Vital Signs and Physical Findings', content: '' }]
  },
  {
    sectionId: 'layer2-abg',
    title: 'Arterial Blood Gas and Cardiac Assessment',
    content: `ARTERIAL BLOOD GAS (on FiO2 0.80)
pH: 7.46
PaCO2: 31 mmHg
PaO2: 54 mmHg
HCO3: 22 mEq/L

The provider documents bilateral opacities not explained by cardiac failure.

Bedside cardiac assessment shows preserved left ventricular systolic function.`,
    versions: [{ label: 'Arterial Blood Gas and Cardiac Assessment', content: '' }]
  },
  {
    sectionId: 'layer3-vent',
    title: 'Mechanical Ventilation Initiated',
    content: `The client is intubated and mechanical ventilation is initiated.

Two hours later:
FiO2: 0.70
PEEP: 10 cm H2O
Respiratory rate: 24/min (set)
Oxygen saturation: 89%
PaO2: 60 mmHg
Peak pressures are increasing
Reduced lung compliance noted
Bilateral coarse crackles persist`,
    versions: [{ label: 'Mechanical Ventilation Initiated', content: '' }]
  },
  {
    sectionId: 'layer4-lungprotective',
    title: 'Lung-Protective Ventilation and Prone Positioning',
    content: `The provider prescribes lung-protective mechanical ventilation with PEEP titration.

Predicted body weight: 60 kg.

The team is considering prone positioning.`,
    versions: [{ label: 'Lung-Protective Ventilation and Prone Positioning', content: '' }]
  },
  {
    sectionId: 'layer5-tidalvolume',
    title: 'Tidal Volume Prescription',
    content: `The provider prescribes tidal volume at 6 mL/kg predicted body weight.

Predicted body weight: 60 kg.`,
    versions: [{ label: 'Tidal Volume Prescription', content: '' }]
  },
  {
    sectionId: 'layer6-reassessment',
    title: 'Reassessment After Prone Positioning',
    content: `Four hours after prone positioning:
FiO2 decreased from 0.70 to 0.50
PEEP: 10 cm H2O
Oxygen saturation: 95%

ARTERIAL BLOOD GAS
pH: 7.40
PaCO2: 38 mmHg
PaO2: 82 mmHg

Blood pressure: stable on decreasing vasopressor support
Urine output: 40 mL/hr
Peak and plateau pressures: not increased from prior`,
    versions: [{ label: 'Reassessment After Prone Positioning', content: '' }]
  }
];

// ── All section IDs (every question sees all tabs) ──
const ALL_SECTION_IDS = [
  'layer1-scenario',
  'layer1-findings',
  'layer2-abg',
  'layer3-vent',
  'layer4-lungprotective',
  'layer5-tidalvolume',
  'layer6-reassessment'
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up suggesting progression to severe acute hypoxemic respiratory failure?',
    options: [
      'A. SpO2 84% despite high-concentration oxygen',
      'B. Respiratory rate 34/min with accessory muscle use',
      'C. New diffuse bilateral pulmonary opacities',
      'D. Increasing restlessness and difficulty concentrating',
      'E. Diffuse bilateral crackles',
      'F. Heart rate 118/min'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client has septic shock, which is one of the major precipitating conditions for ARDS. ARDS develops when a systemic inflammatory response causes diffuse injury to the alveolar-capillary membrane, increasing permeability and allowing protein-rich fluid to enter the alveolar space. This process leads to surfactant dysfunction, alveolar collapse, ventilation-perfusion mismatch, and intrapulmonary shunting. The defining concern in ARDS is hypoxemia that becomes progressively more difficult to correct despite increasing supplemental oxygen, a condition known as refractory hypoxemia.

A. SpO2 84% on high-concentration oxygen — This is the most concerning finding. Refractory hypoxemia suggests that intrapulmonary shunting is occurring, where blood passes through nonventilated alveoli without participating in gas exchange. Simply increasing the FiO2 will not correct shunting because the blood is not reaching functional alveoli in the first place.

B. Respiratory rate 34/min with accessory muscle use — Tachypnea with accessory muscle recruitment indicates increased work of breathing. The lungs are becoming progressively noncompliant, and the client must generate greater effort to maintain ventilation.

C. New diffuse bilateral pulmonary opacities — Diffuse bilateral involvement on chest radiograph indicates widespread pulmonary pathology affecting both lungs, consistent with the diffuse alveolar damage seen in ARDS.

D. Increasing restlessness and difficulty concentrating — These are early signs of cerebral hypoxemia. The brain is highly sensitive to decreases in oxygen delivery, and altered behavior or attention may be the first indication that tissue oxygenation is critically impaired.

E. Diffuse bilateral crackles — Crackles reflect the presence of fluid or collapsed alveoli throughout the lung fields. In this clinical context, bilateral crackles are consistent with noncardiogenic pulmonary edema, which is the hallmark of ARDS.

F. Heart rate 118/min — Tachycardia represents a sympathetic nervous system response to hypoxemia and physiologic stress. The body is attempting to compensate for impaired oxygen delivery by increasing cardiac output.

The overall pathophysiologic pattern is: severe infection triggers a systemic inflammatory response, which causes diffuse alveolar-capillary injury, leading to protein-rich pulmonary edema, surfactant dysfunction, alveolar collapse, decreased lung compliance, ventilation-perfusion mismatch and intrapulmonary shunting, and ultimately refractory hypoxemia.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it supports ARDS/Impaired Oxygenation or does not specifically support.',
    matrixColumns: [
      'Supports ARDS/Impaired Oxygenation',
      'Does Not Specifically Support'
    ],
    matrixRows: [
      { rowText: 'PaO2 54 mmHg on FiO2 0.80', rowLabel: 'PaO2 54 mmHg on FiO2 0.80', correctColumns: [0] },
      { rowText: 'Diffuse bilateral pulmonary opacities', rowLabel: 'Diffuse bilateral pulmonary opacities', correctColumns: [0] },
      { rowText: 'Severe pneumonia and sepsis', rowLabel: 'Severe pneumonia and sepsis', correctColumns: [0] },
      { rowText: 'Preserved LV systolic function', rowLabel: 'Preserved LV systolic function', correctColumns: [0] },
      { rowText: 'PaCO2 31 mmHg', rowLabel: 'PaCO2 31 mmHg', correctColumns: [0] },
      { rowText: 'Sodium 139 mEq/L', rowLabel: 'Sodium 139 mEq/L', correctColumns: [1] },
      { rowText: 'Platelets 176,000/mm3', rowLabel: 'Platelets 176,000/mm3', correctColumns: [1] },
      { rowText: 'Increasing oxygen requirement', rowLabel: 'Increasing oxygen requirement', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The diagnosis of ARDS requires several elements to be present simultaneously: a known precipitating insult, acute onset of respiratory deterioration, bilateral radiographic abnormalities, severe oxygenation impairment that cannot be explained by cardiac failure or fluid overload. The nurse must be able to distinguish which findings directly support the ARDS diagnosis from findings that are incidental, non-specific, or within normal limits.

PaO2 54 mmHg on FiO2 0.80 — Supports ARDS/Impaired Oxygenation. The PaO2 to FiO2 ratio (P/F ratio) is approximately 54 divided by 0.80, which equals approximately 68. A P/F ratio below 100 indicates profound oxygenation impairment consistent with severe ARDS.

Diffuse bilateral pulmonary opacities — Supports ARDS/Impaired Oxygenation. Bilateral diffuse opacities on chest imaging are a required criterion for ARDS and indicate widespread alveolar involvement rather than a focal process.

Severe pneumonia and sepsis — Supports ARDS/Impaired Oxygenation. Both are recognized major precipitating conditions for ARDS. Sepsis is the most common cause of ARDS in clinical practice.

Preserved LV systolic function — Supports ARDS/Impaired Oxygenation. Although preserved function may seem like a negative finding, it is diagnostically critical because it helps exclude cardiogenic pulmonary edema as the cause of the bilateral opacities and hypoxemia. ARDS is, by definition, noncardiogenic.

PaCO2 31 mmHg — Supports ARDS/Impaired Oxygenation. This low PaCO2 indicates hyperventilation. Importantly, it demonstrates that the client's problem is primarily with oxygenation rather than ventilation. The client is still able to eliminate carbon dioxide through the alveoli that remain functional, but shunting through nonventilated alveoli causes severe hypoxemia. This pattern of adequate CO2 removal with profound hypoxemia is characteristic of early ARDS.

Sodium 139 mEq/L — Does Not Specifically Support. This value is within the normal range and does not help establish the diagnosis of ARDS.

Platelets 176,000/mm3 — Does Not Specifically Support. This value is within the normal range and does not help establish the diagnosis of ARDS. While thrombocytopenia can occur in sepsis and ARDS, a normal platelet count is not specific for or against the diagnosis.

Increasing oxygen requirement — Supports ARDS/Impaired Oxygenation. A progressively increasing oxygen requirement indicates worsening gas exchange and intrapulmonary shunting, which is the hallmark of ARDS progression.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's persistent hypoxemia despite mechanical ventilation most likely results from {{blank1}} and increasing PEEP is intended primarily to {{blank2}}",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'intrapulmonary shunting through poorly ventilated alveoli',
          'isolated upper-airway obstruction',
          'excessive renal bicarbonate loss'
        ],
        optionsText: '',
        correctAnswer: 'intrapulmonary shunting through poorly ventilated alveoli'
      },
      {
        key: 'blank2',
        options: [
          'recruit collapsed alveoli and improve oxygenation',
          'directly dissolve alveolar inflammatory fluid',
          'reduce pulmonary blood flow to zero'
        ],
        optionsText: '',
        correctAnswer: 'recruit collapsed alveoli and improve oxygenation'
      }
    ],
    correctAnswer: {
      blank1: 'intrapulmonary shunting through poorly ventilated alveoli',
      blank2: 'recruit collapsed alveoli and improve oxygenation'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The central problem in ARDS is intrapulmonary shunting. In ARDS, some alveoli become filled with protein-rich inflammatory fluid or collapse entirely due to surfactant dysfunction. Blood continues to flow through the capillaries surrounding these nonventilated alveoli, but no gas exchange occurs because the alveoli are not functioning. This is called intrapulmonary shunting, and it is the primary reason why simply increasing the FiO2 is insufficient to correct the hypoxemia. The blood bypasses the ventilated portions of the lung and returns to the left atrium unoxygenated.

Isolated upper-airway obstruction would cause increased work of breathing but would not produce the refractory hypoxemia and bilateral infiltrates seen in this client. Excessive renal bicarbonate loss would cause metabolic acidosis, not the severe hypoxemia observed here.

Positive end-expiratory pressure (PEEP) is applied to maintain positive pressure in the alveoli at the end of expiration, preventing alveolar collapse and helping to recruit previously collapsed alveoli. This increases functional residual capacity and improves the surface area available for gas exchange, thereby improving oxygenation. PEEP does not directly dissolve or remove inflammatory fluid from the alveoli, nor does it reduce pulmonary blood flow to zero. The goal is to make more lung units available for ventilation so that shunted blood can participate in gas exchange.

Understanding the difference between shunting and V/Q mismatch is essential. In simple V/Q mismatch, increasing FiO2 can improve oxygenation because some gas exchange is still occurring in underventilated alveoli. In shunting, blood passes through completely nonventilated alveoli, and no amount of supplemental oxygen will help because the oxygen never reaches the blood. PEEP addresses shunting by reopening those collapsed alveoli so they can participate in gas exchange again.`
  },

  // ── LAYER 4: Take Action — SATA ──
  {
    type: 'sata',
    questionText: 'Which interventions are appropriate for a client with severe ARDS?',
    options: [
      'A. Use low tidal-volume ventilation based on predicted body weight',
      'B. Monitor plateau pressure to assess for ventilator-induced lung injury',
      'C. Collaborate with the interprofessional team regarding prone positioning',
      'D. Maintain the highest possible FiO2 indefinitely to maximize oxygenation',
      'E. Assess hemodynamic tolerance when PEEP is increased',
      'F. Implement interventions to reduce complications of mechanical ventilation and immobility'
    ],
    correctAnswer: ['A', 'B', 'C', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

ARDS management is centered on lung-protective strategies that support oxygenation while minimizing further ventilator-induced lung injury. The nurse plays a critical role in implementing these strategies, monitoring the client's response, and preventing complications.

A. Use low tidal-volume ventilation based on predicted body weight — Lung-protective ventilation uses approximately 6 mL/kg of predicted body weight rather than traditional higher tidal volumes. This reduces alveolar overdistention and decreases the risk of ventilator-induced lung injury. Predicted body weight is used because lung size correlates more closely with height and sex than with actual body weight.

B. Monitor plateau pressure — Plateau pressure reflects alveolar pressure during an inspiratory hold when no airflow is occurring. Elevated plateau pressures indicate excessive alveolar distending pressure and increased risk of barotrauma and further lung injury. Monitoring plateau pressure is a standard component of lung-protective ventilation.

C. Collaborate regarding prone positioning — Prone positioning improves ventilation-perfusion distribution by recruiting dependent lung regions, reducing dorsal atelectasis, and improving diaphragmatic movement. In moderate to severe ARDS, prone positioning for extended periods has been shown to reduce mortality. It requires coordinated interprofessional effort for safe implementation, including multiple staff members, secure airway management, and careful positioning to prevent pressure injuries and dislodgment of tubes and lines.

E. Assess hemodynamic tolerance when PEEP is increased — PEEP increases intrathoracic pressure, which can reduce venous return and cardiac output. In a client who is already hemodynamically compromised from septic shock and receiving vasopressor support, even modest reductions in venous return may be significant. The nurse should monitor blood pressure, heart rate, urine output, and other indicators of tissue perfusion when PEEP is adjusted.

F. Implement interventions to reduce complications of mechanical ventilation and immobility — Critically ill clients receiving mechanical ventilation are at high risk for pressure injuries, venous thromboembolism, ventilator-associated events including pneumonia, gastrointestinal bleeding, and ICU-acquired weakness. Nursing care includes regular repositioning, DVT prophylaxis, oral care, early mobilization when feasible, and coordinated weaning assessment.

D. Maintain the highest possible FiO2 indefinitely is incorrect. While high FiO2 may be necessary initially to achieve adequate oxygenation, prolonged exposure to high concentrations of oxygen can cause oxygen toxicity, including oxidative lung injury, absorption atelectasis, and worsening of existing lung damage. The clinical goal is to use the lowest FiO2 that maintains adequate oxygenation, typically targeting an SpO2 of 88 to 95% or a PaO2 of 55 to 80 mmHg, while using PEEP and other strategies to support oxygenation.`
  },

  // ── LAYER 5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'The provider prescribes tidal volume at 6 mL/kg predicted body weight. The predicted body weight is 60 kg. What tidal volume in milliliters should be set? Enter the number only.',
    options: [],
    correctAnswer: '360',
    difficulty: 'medium',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Calculate the prescribed tidal volume by multiplying the prescribed volume per kilogram by the predicted body weight.

6 mL/kg multiplied by 60 kg equals 360 mL.

Predicted body weight is used rather than actual body weight because lung size correlates more closely with height and sex than with actual body weight. Using actual body weight in an overweight or obese client would result in excessively large tidal volumes, increasing the risk of alveolar overdistention and ventilator-induced lung injury. Using predicted body weight helps ensure that the tidal volume is appropriate for the client's lung size.`
  },

  // ── LAYER 6: Evaluate Outcomes — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding after prone positioning, indicate whether it represents Improvement or Requires Continued Concern.',
    matrixColumns: [
      'Improvement',
      'Requires Continued Concern'
    ],
    matrixRows: [
      { rowText: 'FiO2 decreased from 0.70 to 0.50 while SpO2 95%', rowLabel: 'FiO2 decreased from 0.70 to 0.50 while SpO2 95%', correctColumns: [0] },
      { rowText: 'PaO2 increased from 60 to 82 mmHg', rowLabel: 'PaO2 increased from 60 to 82 mmHg', correctColumns: [0] },
      { rowText: 'PaCO2 38 mmHg', rowLabel: 'PaCO2 38 mmHg', correctColumns: [0] },
      { rowText: 'Blood pressure stable on decreasing vasopressor', rowLabel: 'Blood pressure stable on decreasing vasopressor', correctColumns: [0] },
      { rowText: 'Urine output 40 mL/hr', rowLabel: 'Urine output 40 mL/hr', correctColumns: [0] },
      { rowText: 'Plateau pressure not increased', rowLabel: 'Plateau pressure not increased', correctColumns: [0] },
      { rowText: 'Continued PEEP at 10 cm H2O', rowLabel: 'Continued PEEP at 10 cm H2O', correctColumns: [1] },
      { rowText: 'Still mechanically ventilated', rowLabel: 'Still mechanically ventilated', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The nurse must compare the client's current status with the pre-intervention baseline to determine whether the response to prone positioning represents meaningful improvement.

Earlier status: FiO2 0.70, SpO2 89%, PaO2 60 mmHg.
Current status: FiO2 0.50, SpO2 95%, PaO2 82 mmHg.

FiO2 decreased from 0.70 to 0.50 while SpO2 95% — Improvement. The client is now achieving better oxygenation on less supplemental oxygen. This indicates improved gas exchange efficiency and suggests that prone positioning has recruited additional functional lung units.

PaO2 increased from 60 to 82 mmHg — Improvement. This is a substantial improvement in arterial oxygenation, consistent with reduced intrapulmonary shunting and improved ventilation-perfusion matching.

PaCO2 38 mmHg — Improvement. The PaCO2 is now within the normal range. Earlier the client was hyperventilating with a PaCO2 of 31 mmHg. The return toward a normal PaCO2 suggests that less compensatory hyperventilation is required, which may indicate overall improvement in respiratory function.

Blood pressure stable on decreasing vasopressor — Improvement. The ability to decrease vasopressor support while maintaining blood pressure suggests improving hemodynamic status and potentially resolving septic shock.

Urine output 40 mL/hr — Improvement. An increase from 32 mL/hr to 40 mL/hr suggests improving renal perfusion. Adequate urine output is an important indicator of overall tissue perfusion and hemodynamic stability.

Plateau pressure not increased — Improvement. Stable plateau pressures indicate that lung mechanics have not worsened and that the current ventilator settings are not causing excessive alveolar distention.

Continued PEEP at 10 cm H2O — Requires Continued Concern. Although the client has improved, the continued need for PEEP at 10 cm H2O indicates that the client still requires substantial ventilatory support to maintain oxygenation. The client is improving but has not recovered.

Still mechanically ventilated — Requires Continued Concern. The client remains intubated and mechanically ventilated, which carries ongoing risks including ventilator-induced lung injury, ventilator-associated pneumonia, and complications of immobility. The client's condition warrants continued close monitoring.

The important concept is that improvement and continued concern can coexist. The client is clearly responding to treatment, but full recovery requires ongoing ventilatory support and intensive monitoring. The nurse should recognize and communicate both the positive response and the remaining vulnerabilities.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Whose Oxygenation Worsens Despite Increasing Oxygen',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 63-year-old client is admitted to the ICU with septic shock secondary to severe community-acquired pneumonia. Medical history includes type 2 diabetes mellitus, hypertension, and chronic kidney disease stage 2. No history of heart failure or chronic lung disease. During the previous 24 hours, received IV antibiotics, crystalloid fluid resuscitation, and vasopressor support. Blood cultures positive.

Early this morning, the bedside nurse notices the respiratory status changing. The client repeatedly removes the oxygen device and says, "I feel like I'm breathing, but the oxygen isn't getting into me." The nurse notices increasing restlessness and respiratory effort despite progressively increasing supplemental oxygen.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: ARDS / Refractory Hypoxemia ===');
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
