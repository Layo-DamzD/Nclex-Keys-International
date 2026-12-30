/**
 * Insert RN Case Study: COPD Exacerbation / Hypercapnic Respiratory Failure
 * 
 * 6-Layer NGN Case Study with SATA, Matrix (3-col), Cloze Dropdown, Fill-Blank, and MC.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_COPD.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_COPD.js --apply       # insert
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
    sectionId: 'layer1-assessment',
    title: 'Emergency Department Initial Assessment',
    content: `A 68-year-old client is brought to the emergency department by the client's daughter because of worsening shortness of breath, increased sputum production, and increasing fatigue.

The client has a 45-pack-year smoking history and was diagnosed with severe chronic obstructive pulmonary disease 8 years ago. The medical history also includes hypertension, pulmonary hypertension, and chronic right-sided heart failure.

The client normally uses tiotropium daily, an inhaled corticosteroid and long-acting bronchodilator combination twice daily, and albuterol as needed.

Home oxygen is prescribed at 2 L/min by nasal cannula during sleep and activity.

The daughter reports that the client developed nasal congestion and increased coughing 4 days ago. During the previous 24 hours, the sputum changed from scant clear secretions to thick yellow-green secretions.

This morning, the client became too short of breath to walk from the bedroom to the bathroom.

The daughter tells the nurse, "Usually Dad knows exactly what's happening with his breathing. Today he just keeps saying he's tired."`,
    versions: [{ label: 'Emergency Department Initial Assessment', content: '' }]
  },
  {
    sectionId: 'layer1-vitals',
    title: 'Initial Vital Signs and Physical Findings',
    content: `Respiratory rate: 30/min
Heart rate: 112/min
Oxygen saturation: 82% on room air
Use of accessory muscles
Diffuse expiratory wheezing
Diminished breath sounds at both bases
Speaks in short phrases
New difficulty remaining attentive during conversation`,
    versions: [{ label: 'Initial Vital Signs and Physical Findings', content: '' }]
  },
  {
    sectionId: 'layer2-treatment',
    title: 'Initial Treatment and Orders',
    content: `Controlled oxygen is initiated by Venturi mask.

The health care provider prescribes the following:
Nebulized albuterol and ipratropium
IV methylprednisolone
Chest radiograph
Arterial blood gas
CBC and metabolic panel
Sputum specimen if obtainable
Continuous cardiac and oxygen saturation monitoring`,
    versions: [{ label: 'Initial Treatment and Orders', content: '' }]
  },
  {
    sectionId: 'layer2-abg',
    title: 'First Arterial Blood Gas and Additional Results',
    content: `ARTERIAL BLOOD GAS (on controlled supplemental oxygen)
pH: 7.28
PaCO2: 68 mmHg
PaO2: 58 mmHg
HCO3: 31 mEq/L

ADDITIONAL RESULTS
WBC: 15,600/mm3
Temperature: 38.1 degrees C (100.6 degrees F)
Chest radiograph: hyperinflation with a new right lower lobe infiltrate`,
    versions: [{ label: 'First Arterial Blood Gas and Additional Results', content: '' }]
  },
  {
    sectionId: 'layer3-deterioration',
    title: 'Deterioration 30 Minutes Later',
    content: `The client has received bronchodilator therapy, systemic corticosteroid treatment, and prescribed antibiotics. Controlled oxygen continues.

Current findings:
Respiratory rate: 32/min
Heart rate: 116/min
Oxygen saturation: 90%
Use of accessory muscles continues
Client is increasingly drowsy but can be aroused
Breath sounds remain markedly diminished with scattered wheezing

REPEAT ARTERIAL BLOOD GAS
pH: 7.24
PaCO2: 76 mmHg
PaO2: 61 mmHg
HCO3: 32 mEq/L`,
    versions: [{ label: 'Deterioration 30 Minutes Later', content: '' }]
  },
  {
    sectionId: 'layer4-nippv',
    title: 'Noninvasive Positive-Pressure Ventilation',
    content: `The provider prescribes bilevel positive airway pressure (BiPAP).

Settings are initiated according to respiratory therapy protocol.

The nurse prepares the client and explains the mask.`,
    versions: [{ label: 'Noninvasive Positive-Pressure Ventilation', content: '' }]
  },
  {
    sectionId: 'layer5-medication',
    title: 'Medication Order',
    content: `The client is prescribed methylprednisolone 60 mg IV.

The medication supplied is methylprednisolone 125 mg in 2 mL.`,
    versions: [{ label: 'Medication Order', content: '' }]
  },
  {
    sectionId: 'layer6-post-nippv',
    title: 'Reassessment 60 Minutes After NIPPV',
    content: `The nurse reassesses the client.

The client is now difficult to awaken and repeatedly attempts to remove the mask when stimulated.

Respirations are shallow.
Secretions are pooling in the mouth, and the client has a weak cough.

Current findings:
Respiratory rate: 12/min
Heart rate: 110/min
Blood pressure: 108/66 mmHg
Oxygen saturation: 91% on noninvasive ventilation
Minimal accessory muscle use because respiratory effort has decreased
Breath sounds markedly diminished

REPEAT ARTERIAL BLOOD GAS
pH: 7.17
PaCO2: 88 mmHg
PaO2: 64 mmHg
HCO3: 32 mEq/L`,
    versions: [{ label: 'Reassessment 60 Minutes After NIPPV', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up because they suggest a significant acute deterioration from the client\'s chronic respiratory baseline?',
    options: [
      'A. Oxygen saturation 82% on room air',
      'B. Respiratory rate 30/min with accessory muscle use',
      'C. Thick yellow-green sputum',
      'D. Inability to walk to the bathroom because of dyspnea',
      'E. New difficulty remaining attentive during conversation',
      'F. Ability to speak only in short phrases'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-assessment', 'layer1-vitals'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

A client with severe COPD may have chronic dyspnea, reduced exercise tolerance, abnormal breath sounds, and lower baseline oxygen saturation than a healthy adult. The nurse must therefore determine which findings represent the client's usual condition and which represent acute deterioration. This client's current findings strongly suggest an acute COPD exacerbation with worsening gas exchange and increasing risk for respiratory failure. An acute COPD exacerbation typically involves worsening dyspnea, increased sputum volume, increased sputum purulence, or a combination of these findings.

The most concerning cues go beyond increased coughing. The client is now severely hypoxemic, tachypneic, using accessory muscles, unable to perform a basic activity that was previously manageable, speaking only in short phrases, and demonstrating a new change in mental status. The change in attention is especially concerning because it may represent worsening hypoxemia, rising carbon dioxide, respiratory muscle fatigue, or a combination of these processes.

A. Oxygen saturation 82% on room air — An oxygen saturation of 82% represents significant hypoxemia. Although some clients with advanced COPD may have chronically lower oxygen saturation than healthy adults, 82% is not a finding that should be dismissed as normal. The nurse should immediately initiate prescribed controlled oxygen therapy and evaluate the client's response. Oxygen therapy should be titrated carefully, but concern about carbon dioxide retention should never be used as a reason to leave a severely hypoxemic client untreated.

B. Respiratory rate 30/min with accessory muscle use — Tachypnea combined with accessory muscle use indicates increased work of breathing. The client is recruiting additional muscles because ordinary respiratory effort is insufficient to maintain effective ventilation. Persistent increased work of breathing consumes substantial energy and can eventually lead to respiratory muscle fatigue.

C. Thick yellow-green sputum — The change in sputum character supports an acute infectious or inflammatory trigger for the COPD exacerbation. Purulent sputum does not independently prove bacterial infection, but in the context of increased dyspnea and worsening respiratory symptoms it requires further evaluation.

D. Inability to walk to the bathroom because of dyspnea — This represents a major decline in functional respiratory capacity. A client with chronic COPD may have limited endurance, but the sudden inability to complete an activity that was previously possible indicates worsening disease severity and significantly reduced respiratory reserve.

E. New difficulty remaining attentive — This is one of the most dangerous findings. Altered attention, confusion, drowsiness, or decreased responsiveness can result from severe hypoxemia or hypercapnia. In a client with COPD, worsening mental status should prompt rapid evaluation of oxygenation, ventilation, and arterial blood gases. The nurse should not assume that the client is simply tired from poor sleep.

F. Speaking only in short phrases — Speech requires coordination of breathing and exhalation. A client who repeatedly interrupts speech to breathe has limited ventilatory reserve. This supports significant respiratory distress.

The key is change from baseline. The pattern is: chronic COPD, followed by possible respiratory infection, followed by increased airway inflammation and mucus, followed by worsening airflow obstruction, followed by hypoxemia and increased work of breathing, followed by functional decline and altered mentation. This client requires urgent respiratory treatment and close monitoring for hypercapnic respiratory failure.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (3 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it primarily supports Acute Ventilatory Failure, Infectious Exacerbation, or Chronic Compensation.',
    matrixColumns: [
      'Acute Ventilatory Failure',
      'Infectious Exacerbation',
      'Chronic Compensation'
    ],
    matrixRows: [
      { rowText: 'pH 7.28', rowLabel: 'pH 7.28', correctColumns: [0] },
      { rowText: 'PaCO2 68 mmHg', rowLabel: 'PaCO2 68 mmHg', correctColumns: [0] },
      { rowText: 'HCO3 31 mEq/L', rowLabel: 'HCO3 31 mEq/L', correctColumns: [2] },
      { rowText: 'Right lower lobe infiltrate', rowLabel: 'Right lower lobe infiltrate', correctColumns: [1] },
      { rowText: 'WBC 15,600/mm3', rowLabel: 'WBC 15,600/mm3', correctColumns: [1] },
      { rowText: 'Purulent sputum', rowLabel: 'Purulent sputum', correctColumns: [1] },
      { rowText: 'Increasing drowsiness', rowLabel: 'Increasing drowsiness', correctColumns: [0] },
      { rowText: 'Long-standing severe COPD', rowLabel: 'Long-standing severe COPD', correctColumns: [2] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-assessment', 'layer1-vitals', 'layer2-treatment', 'layer2-abg'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client has more than one respiratory process occurring simultaneously. The client has severe chronic COPD with chronic carbon dioxide retention and renal bicarbonate compensation. A new lower respiratory infection has triggered worsening airflow obstruction. The client is now developing an acute respiratory acidosis superimposed on chronic compensated hypercapnia. This pattern is often described clinically as acute-on-chronic hypercapnic respiratory failure.

The nurse must avoid making the common mistake of interpreting every abnormal blood gas value as entirely new. The elevated bicarbonate provides evidence that the kidneys have been retaining bicarbonate over time to compensate for chronic carbon dioxide elevation. However, the current pH is acidemic, indicating that compensation is no longer sufficient for the current degree of carbon dioxide retention.

pH 7.28 — Acute Ventilatory Failure. A pH of 7.28 indicates acidemia. In this client, the elevated PaCO2 identifies respiratory acidosis as the major cause. The low pH demonstrates that the client's current respiratory deterioration exceeds the ability of chronic renal compensation to maintain near-normal acid-base balance.

PaCO2 68 mmHg — Acute Ventilatory Failure. A PaCO2 of 68 mmHg indicates substantial carbon dioxide retention. COPD can impair alveolar ventilation because of airflow obstruction, air trapping, increased dead-space ventilation, and respiratory muscle fatigue. The combination of high PaCO2, low pH, and altered mental status is particularly concerning for acute ventilatory failure.

HCO3 31 mEq/L — Chronic Compensation. The elevated bicarbonate suggests renal compensation for long-standing respiratory acidosis. When carbon dioxide remains chronically elevated, the kidneys retain bicarbonate and increase hydrogen ion excretion. This adaptive response helps return the pH toward normal.

Right lower lobe infiltrate — Infectious Exacerbation. A new focal infiltrate on chest radiograph supports pneumonia. Pneumonia can worsen COPD by increasing airway inflammation, secretions, ventilation-perfusion mismatch, and oxygen demands.

WBC 15,600/mm3 — Infectious Exacerbation. Leukocytosis supports an acute inflammatory or infectious process. It must be interpreted with the fever, sputum change, and radiographic infiltrate rather than used alone.

Purulent sputum — Infectious Exacerbation. The transition from clear to yellow-green sputum supports worsening airway infection or inflammation.

Increasing drowsiness — Acute Ventilatory Failure. Increasing carbon dioxide can depress central nervous system function. Hypercapnia may initially cause headache, confusion, or restlessness and can progress to drowsiness, reduced responsiveness, and coma. The client's mental status therefore provides an important bedside indication of worsening ventilation.

Long-standing severe COPD — Chronic Compensation. The chronic pulmonary disorder makes long-standing carbon dioxide retention and renal bicarbonate compensation physiologically plausible.

Interpret the ABG as a story. Chronic COPD leads to chronic CO2 retention, which leads to renal bicarbonate retention. Then an acute infection worsens airflow obstruction. CO2 rises further. The kidneys cannot compensate immediately for the new increase. The pH falls. That is why this client has evidence of both chronic compensation and acute respiratory failure.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's worsening acidemia and increasing PaCO2 most strongly indicate {{blank1}} and the most appropriate next respiratory support is {{blank2}}",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'acute-on-chronic hypercapnic respiratory failure',
          'metabolic acidosis caused by diarrhea',
          'isolated hypoxemia without ventilatory impairment'
        ],
        optionsText: '',
        correctAnswer: 'acute-on-chronic hypercapnic respiratory failure'
      },
      {
        key: 'blank2',
        options: [
          'noninvasive positive-pressure ventilation if no contraindication exists',
          'immediate removal of supplemental oxygen',
          'incentive spirometry every hour while awake'
        ],
        optionsText: '',
        correctAnswer: 'noninvasive positive-pressure ventilation if no contraindication exists'
      }
    ],
    correctAnswer: {
      blank1: 'acute-on-chronic hypercapnic respiratory failure',
      blank2: 'noninvasive positive-pressure ventilation if no contraindication exists'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-assessment', 'layer1-vitals', 'layer2-treatment', 'layer2-abg', 'layer3-deterioration'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The client's PaCO2 has increased from 68 to 76 mmHg while the pH has fallen from 7.28 to 7.24. This is objective evidence that ventilation is worsening despite initial treatment. The client is retaining more carbon dioxide and becoming more acidemic. The elevated bicarbonate confirms that chronic compensation exists, but chronic compensation cannot prevent deterioration when the acute ventilatory burden becomes too severe.

The combination of severe COPD, elevated bicarbonate, markedly elevated PaCO2, falling pH, respiratory distress, and increasing drowsiness indicates acute respiratory failure superimposed on chronic respiratory disease. The trend is more important than either ABG alone. Earlier: PaCO2 68 with pH 7.28. Now: PaCO2 76 with pH 7.24. Ventilation is getting worse.

Noninvasive positive-pressure ventilation provides inspiratory pressure support and expiratory positive airway pressure. This can improve tidal volume, reduce respiratory muscle workload, and enhance carbon dioxide elimination. The client is drowsy but currently arousable and may still be able to protect the airway and cooperate sufficiently for a trial, assuming there are no contraindications. The nurse must closely monitor the response because worsening mental status or inability to protect the airway would make noninvasive ventilation unsafe.

Metabolic acidosis is incorrect because the bicarbonate is elevated rather than decreased and the major acid-base disturbance is respiratory. Isolated hypoxemia is incorrect because while the client certainly has hypoxemia, the critically abnormal PaCO2 and falling pH demonstrate substantial ventilatory failure. Removing supplemental oxygen is dangerous because the client remains hypoxemic; the possibility of worsening hypercapnia does not justify withholding oxygen from a hypoxemic client. Incentive spirometry does not provide the ventilatory support required to reverse severe hypercapnia and respiratory acidosis.

The closest distractor is removing supplemental oxygen. Candidates sometimes incorrectly believe that oxygen should be discontinued when PaCO2 rises in COPD. The safer principle is: treat hypoxemia, use controlled oxygen, monitor ventilation, and escalate ventilatory support when needed.`
  },

  // ── LAYER 4: Take Action — SATA ──
  {
    type: 'sata',
    questionText: 'Which nursing actions are appropriate while the client receives noninvasive positive-pressure ventilation?',
    options: [
      'A. Assess level of consciousness and ability to protect the airway frequently',
      'B. Ensure the mask fits securely while monitoring pressure areas on the skin',
      'C. Monitor respiratory rate, work of breathing, oxygen saturation, and ABG trends',
      'D. Remove the mask for prolonged periods whenever the client reports mild discomfort',
      'E. Keep emergency airway equipment readily available',
      'F. Assess for gastric distention, aspiration risk, and intolerance of therapy'
    ],
    correctAnswer: ['A', 'B', 'C', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer3-deterioration', 'layer4-nippv'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Noninvasive positive-pressure ventilation is useful only while the client can tolerate the interface and maintain sufficient airway protection. The nurse must continually evaluate whether the treatment is improving ventilation or whether the client is progressing toward invasive airway management.

A. Assess level of consciousness and airway protection — Worsening drowsiness may indicate increasing hypercapnia. A client who becomes unable to protect the airway, manage secretions, or cooperate with the mask may no longer be an appropriate candidate for noninvasive ventilation. Mental status therefore becomes a respiratory assessment parameter.

B. Ensure appropriate mask fit and protect the skin — The mask must seal sufficiently to deliver the prescribed pressures. Excessive leakage reduces therapeutic effectiveness. However, excessive strap pressure can cause skin breakdown over the bridge of the nose, cheeks, and other contact points. The nurse must balance an adequate seal with tissue protection.

C. Monitor respiratory status and ABG trends — Clinical improvement should include decreasing respiratory effort, better alertness, improved oxygenation, and improvement in pH and PaCO2. A normal oxygen saturation alone does not prove that ventilation is improving. The client may still be retaining carbon dioxide despite acceptable oxygenation.

E. Keep emergency airway equipment available — The client is at substantial risk for noninvasive ventilation failure. If mental status worsens, respiratory effort collapses, hypoxemia becomes refractory, or carbon dioxide continues increasing, invasive airway management may become necessary. Preparation should occur before respiratory arrest.

F. Assess for gastric distention and aspiration risk — Positive pressure can force air into the stomach. Gastric distention can increase discomfort and may increase aspiration risk. The nurse should also assess nausea, vomiting, secretion management, and overall tolerance of the mask.

D. Remove the mask for prolonged periods for mild discomfort is incorrect. Brief breaks may sometimes be necessary for oral care, secretion management, or nutrition when clinically safe. However, prolonged removal in a client with acute respiratory failure may rapidly worsen ventilation. The nurse should first address discomfort by checking fit, pressure points, anxiety, and equipment settings rather than routinely discontinuing therapy.

The closest distractor is D. Comfort matters, but respiratory stabilization has priority. A client with severe acute hypercapnic failure may quickly deteriorate when ventilatory support is interrupted.`
  },

  // ── LAYER 5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'The client is prescribed methylprednisolone 60 mg IV. The medication supplied is methylprednisolone 125 mg in 2 mL. How many milliliters should the nurse administer? Round to the nearest tenth if necessary. Enter the number only.',
    options: [],
    correctAnswer: '1.0',
    difficulty: 'medium',
    visibleSectionIds: ['layer5-medication'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Use the desired dose divided by the available dose multiplied by the available volume.

Desired dose: 60 mg
Available dose: 125 mg in 2 mL

60 divided by 125 multiplied by 2 equals 0.96 mL.

Rounded to the nearest tenth: 1.0 mL.

Keep units aligned. The dose requested and available dose are both expressed in milligrams, so no unit conversion is required.`
  },

  // ── LAYER 6: Evaluate Outcomes — Single Best Answer ──
  {
    type: 'multiple-choice',
    questionText: 'Which action should the nurse take first?',
    options: [
      'A. Increase the time between respiratory assessments to allow uninterrupted rest',
      'B. Prepare for endotracheal intubation and invasive mechanical ventilation',
      'C. Encourage the client to cough forcefully and continue the current therapy',
      'D. Remove noninvasive ventilation and administer oxygen by nasal cannula only'
    ],
    correctAnswer: 'B',
    difficulty: 'hard',
    visibleSectionIds: ['layer6-post-nippv'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The client has failed noninvasive ventilation. This conclusion should not be based on one number alone. The nurse should recognize the complete pattern: the client is increasingly difficult to arouse, the cough is weak, secretions are pooling, the respiratory rate has fallen from 32 to 12/min, respirations are shallow, the pH has fallen to 7.17, and PaCO2 has risen to 88 mmHg. The client is no longer protecting the airway reliably and is unable to maintain adequate ventilation. At this stage, continuing noninvasive ventilation can delay necessary definitive airway management.

B. Prepare for endotracheal intubation and invasive mechanical ventilation — Endotracheal intubation provides a protected airway and allows controlled mechanical ventilation. The client now demonstrates clear signs that noninvasive support is failing: worsening hypercapnia, worsening acidemia, declining mental status, weak cough, pooling secretions, shallow respirations, and reduced respiratory effort. The decreasing respiratory rate must not be interpreted as improvement. Earlier, the client was tachypneic because the body was attempting to maintain ventilation. Now the respiratory muscles and central respiratory drive are failing. The client may progress rapidly to respiratory arrest.

A. Increase time between assessments is unsafe. The client's condition is unstable and worsening. More frequent observation and immediate escalation are required.

C. Encourage forceful coughing is incorrect because the client is too drowsy to reliably protect the airway or generate an effective cough. Command-based respiratory exercises are no longer appropriate.

D. Remove noninvasive ventilation and use nasal cannula oxygen only would remove ventilatory support from a client who is already severely hypercapnic. Oxygen alone can improve oxygen saturation but cannot correct the failing ventilation responsible for the rising PaCO2.

The closest distractor is C. This might be reasonable if the client remained awake, cooperative, and able to clear secretions. The critical difference is that this client now has impaired consciousness and a weak cough. Noninvasive ventilation is no longer sufficiently safe or effective.

The dangerous COPD client is not simply the client with a low oxygen saturation. The more important question is whether the client can still ventilate. A client can receive oxygen and achieve a better oxygen saturation while carbon dioxide continues accumulating. Watch the trends in mental status, respiratory effort, respiratory rate, PaCO2, pH, airway protection, secretion clearance, and response to noninvasive ventilation. The ominous progression is: tachypnea and increased effort, followed by rising PaCO2, followed by worsening acidemia, followed by increasing drowsiness, followed by shallow respirations and weak cough, followed by inability to protect the airway, followed by respiratory arrest.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Who Becomes Drowsy After Increasing Oxygen Requirements',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 68-year-old client is brought to the emergency department by the client's daughter because of worsening shortness of breath, increased sputum production, and increasing fatigue.

The client has a 45-pack-year smoking history and was diagnosed with severe chronic obstructive pulmonary disease 8 years ago. The medical history also includes hypertension, pulmonary hypertension, and chronic right-sided heart failure.

The client normally uses tiotropium daily, an inhaled corticosteroid and long-acting bronchodilator combination twice daily, and albuterol as needed.

Home oxygen is prescribed at 2 L/min by nasal cannula during sleep and activity.

The daughter reports that the client developed nasal congestion and increased coughing 4 days ago. During the previous 24 hours, the sputum changed from scant clear secretions to thick yellow-green secretions.

This morning, the client became too short of breath to walk from the bedroom to the bathroom.

The daughter tells the nurse, "Usually Dad knows exactly what's happening with his breathing. Today he just keeps saying he's tired."`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: COPD Exacerbation ===');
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
