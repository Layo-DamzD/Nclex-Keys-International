/**
 * Insert RN Case Study: Acute Respiratory Failure From Severe Community-Acquired Pneumonia With Sepsis
 * 
 * 6-Layer NGN Case Study with SATA, Matrix, Cloze Dropdown, MC, Fill-Blank, and Drag-Drop.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_CAP_Sepsis.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_CAP_Sepsis.js --apply       # insert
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
    content: `A 72-year-old client presents to the emergency department after 4 days of worsening cough, fever, weakness, and shortness of breath. A family member reports that the client has become unusually sleepy and confused today.

Current findings:
Thick rust-colored sputum
Temperature: 39.2 degrees C (102.6 degrees F)
Heart rate: 122/min
Respiratory rate: 32/min
Blood pressure: 104/64 mm Hg
Oxygen saturation: 86% on room air
Crackles and bronchial breath sounds over the right lower lung field
Increasing fatigue`,
    versions: [{ label: 'Initial Emergency Department Presentation', content: '' }]
  },
  {
    sectionId: 'layer2-diagnostics',
    title: 'Diagnostic Results and Initial Treatment',
    content: `CHEST RADIOGRAPH
Dense right lower-lobe consolidation

LABORATORY RESULTS
WBC: 19,800/mm3
Neutrophils: 89%
Lactate: 2.8 mmol/L
Blood cultures obtained
Sputum specimen obtained

ARTERIAL BLOOD GAS (on supplemental oxygen)
pH: 7.46
PaCO2: 32 mm Hg
PaO2: 58 mm Hg
HCO3: 23 mEq/L

PRESCRIPTIONS
Supplemental oxygen
IV antimicrobials
IV crystalloids
Continuous pulse oximetry
Frequent respiratory and hemodynamic assessment`,
    versions: [{ label: 'Diagnostic Results and Initial Treatment', content: '' }]
  },
  {
    sectionId: 'layer3-worsening',
    title: 'Worsening Oxygenation and Perfusion',
    content: `Two hours later:
Oxygen saturation: 88% despite increasing supplemental oxygen
Respiratory rate: 36/min
Heart rate: 128/min
Blood pressure: 92/56 mm Hg
Client remains confused
Respiratory effort increased

REPEAT ARTERIAL BLOOD GAS
pH: 7.48
PaCO2: 30 mm Hg
PaO2: 52 mm Hg
HCO3: 22 mEq/L

Lactate: 3.7 mmol/L`,
    versions: [{ label: 'Worsening Oxygenation and Perfusion', content: '' }]
  },
  {
    sectionId: 'layer4-shock',
    title: 'Septic Shock',
    content: `Blood pressure: 78/44 mm Hg
Heart rate: 136/min
Respiratory rate: 38/min
Oxygen saturation: 84% despite high-concentration oxygen
Increasing work of breathing
Responds only to repeated verbal stimulation
Skin cool and mottled
Urine output: 10 mL in the last hour
Lactate: 5.4 mmol/L

Critical-care team at bedside.`,
    versions: [{ label: 'Septic Shock', content: '' }]
  },
  {
    sectionId: 'layer5-medication',
    title: 'Antimicrobial Infusion',
    content: `Ceftriaxone 2 g IV

Pharmacy supplies ceftriaxone 2 g in 100 mL.

Prescribed to infuse over 30 minutes using an electronic infusion pump.`,
    versions: [{ label: 'Antimicrobial Infusion', content: '' }]
  },
  {
    sectionId: 'layer6-recovery',
    title: 'Recovery',
    content: `Two days later:
Alert and oriented
Blood pressure: 116/70 mm Hg
Heart rate: 88/min
Respiratory rate: 20/min
Oxygen saturation: 94% on low-flow oxygen
Temperature: 37.4 degrees C (99.3 degrees F)
Urine output: 45 mL/hr
Lactate: 1.6 mmol/L
Respiratory effort markedly decreased
Cough remains productive but sputum volume decreased
Appetite improving`,
    versions: [{ label: 'Recovery', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up because they indicate significant respiratory and systemic deterioration? Select all that apply.',
    options: [
      'A. New confusion',
      'B. SpO2 86% on room air',
      'C. RR 32/min',
      'D. HR 122/min',
      'E. Temperature 39.2 degrees C (102.6 degrees F)',
      'F. Increasing fatigue'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This 72-year-old client presents with a 4-day history of worsening respiratory symptoms and systemic illness. The nurse must identify all findings that indicate the client is experiencing significant respiratory compromise and possible systemic infection. In older adults, the combination of infection, hypoxemia, tachypnea, tachycardia, and altered mental status creates a high-risk clinical picture that requires immediate intervention.

A. New confusion — Altered mental status in an older adult with respiratory symptoms is a critical finding. Confusion can result from hypoxemia, systemic infection, sepsis, or a combination. The nurse should never dismiss new confusion in an older adult as simply being tired orattributable to age. New confusion in this context is a red flag for worsening oxygenation and possible progression toward sepsis.

B. SpO2 86% on room air — An oxygen saturation of 86% represents significant hypoxemia. Normal oxygen saturation is generally 95% or above. A saturation of 86% indicates that the client's gas exchange is substantially impaired, likely from alveolar consolidation in severe pneumonia. This finding alone requires immediate supplemental oxygen and close monitoring.

C. RR 32/min — Tachypnea at 32 breaths per minute indicates increased work of breathing and respiratory distress. The respiratory system is compensating for impaired gas exchange by increasing minute ventilation. Persistent tachypnea also contributes to respiratory muscle fatigue.

D. HR 122/min — Tachycardia at 122/min is a response to hypoxemia, fever, infection, and possible early hypovolemia. In the setting of pneumonia, tachycardia supports systemic inflammatory response and may indicate early sepsis.

E. Temperature 39.2 degrees C (102.6 degrees F) — A significant fever supports active infection. Combined with the respiratory findings, it strongly suggests bacterial pneumonia. Fever also increases metabolic demand and oxygen consumption, worsening the respiratory burden.

F. Increasing fatigue — Fatigue in a client with tachypnea, hypoxemia, and infection raises concern for impending respiratory muscle exhaustion. As respiratory muscles fatigue, the client becomes less able to maintain adequate minute ventilation, which can lead to worsening hypercapnia and respiratory failure.

The critical pattern is: an older adult with infection, hypoxemia, tachypnea, tachycardia, fever, and new mental status changes. Each finding individually supports deterioration, and together they indicate a client at high risk for acute respiratory failure and sepsis. The most dangerous assumption is that the confusion is simply due to age or fatigue rather than hypoxemia and systemic illness.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it primarily supports Severe Pneumonia / Impaired Gas Exchange or Nonspecific Physiologic Stress.',
    matrixColumns: [
      'Supports Severe Pneumonia / Impaired Gas Exchange',
      'Nonspecific Physiologic Stress'
    ],
    matrixRows: [
      { rowText: 'Dense right lower-lobe consolidation', rowLabel: 'Dense right lower-lobe consolidation', correctColumns: [0] },
      { rowText: 'Rust-colored productive sputum', rowLabel: 'Rust-colored productive sputum', correctColumns: [0] },
      { rowText: 'Focal bronchial breath sounds', rowLabel: 'Focal bronchial breath sounds', correctColumns: [0] },
      { rowText: 'PaO2 58 mm Hg despite supplemental oxygen', rowLabel: 'PaO2 58 mm Hg despite supplemental oxygen', correctColumns: [0] },
      { rowText: 'WBC 19,800/mm3 with neutrophilia', rowLabel: 'WBC 19,800/mm3 with neutrophilia', correctColumns: [0] },
      { rowText: 'Lactate 2.8 mmol/L', rowLabel: 'Lactate 2.8 mmol/L', correctColumns: [1] },
      { rowText: 'Tachycardia', rowLabel: 'Tachycardia', correctColumns: [1] },
      { rowText: 'New confusion', rowLabel: 'New confusion', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial', 'layer2-diagnostics'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This question requires the nurse to distinguish findings that are relatively specific to pneumonia and impaired gas exchange from findings that can occur with many forms of physiologic stress. This distinction matters because the more specific findings help establish the diagnosis, while the nonspecific findings help assess severity but do not identify the cause.

Dense right lower-lobe consolidation — Severe Pneumonia / Impaired Gas Exchange. A focal area of consolidation on chest radiograph is characteristic of pneumonia. Consolidation occurs when alveoli fill with inflammatory exudate, pus, and fluid, preventing normal gas exchange. The location and density of the consolidation help assess the severity and extent of the pneumonia.

Rust-colored productive sputum — Severe Pneumonia / Impaired Gas Exchange. Rust-colored or blood-tinged sputum is classically associated with pneumococcal pneumonia, the most common cause of community-acquired pneumonia. The color results from hemolysis of red blood cells in the alveolar exudate. This finding is specific enough to support a particular type of pneumonia.

Focal bronchial breath sounds — Severe Pneumonia / Impaired Gas Exchange. Bronchial breath sounds over a peripheral lung field indicate that consolidated lung tissue is transmitting sounds from the larger airways more efficiently than normal aerated lung. This is a hallmark auscultatory finding of pneumonia. Normal peripheral lung fields produce vesicular breath sounds; when consolidation replaces normally aerated alveoli, the sound character changes.

PaO2 58 mm Hg despite supplemental oxygen — Severe Pneumonia / Impaired Gas Exchange. A PaO2 of 58 mm Hg on supplemental oxygen indicates that the alveolar-capillary membrane is significantly impaired. In pneumonia, consolidated alveoli cannot participate in gas exchange, creating areas of intrapulmonary shunt where blood passes through non-ventilated lung without being oxygenated. Supplemental oxygen has limited ability to correct hypoxemia from shunt because the problem is not insufficient inspired oxygen but rather blood that bypasses ventilated alveoli entirely.

WBC 19,800/mm3 with neutrophilia — Severe Pneumonia / Impaired Gas Exchange. Marked leukocytosis with neutrophil predominance supports an acute bacterial infection. While leukocytosis can occur with other conditions, the degree of elevation combined with the neutrophil predominance, fever, and pulmonary findings strongly supports bacterial pneumonia.

Lactate 2.8 mmol/L — Nonspecific Physiologic Stress. An elevated lactate indicates tissue hypoperfusion or increased anaerobic metabolism. It can result from sepsis, hypovolemia, hypoxemia, or impaired oxygen utilization. While critically important for assessing the severity of the client's condition, lactate elevation does not identify the cause. A client with pancreatitis, gastrointestinal hemorrhage, or cardiogenic shock could also have an elevated lactate.

Tachycardia — Nonspecific Physiologic Stress. Tachycardia is a common response to fever, hypoxemia, pain, anxiety, hypovolemia, and systemic inflammation. While it supports that the client is physiologically stressed, it is not specific to pneumonia.

New confusion — Nonspecific Physiologic Stress. Altered mental status can result from hypoxemia, sepsis, medications, metabolic derangements, dehydration, or infection. While extremely important for assessing severity and prognosis, confusion is not specific to pneumonia.

The closest distractor is lactate. Lactate is critically important in this case because it is an early indicator of tissue hypoperfusion that may precede frank hypotension. However, the question asks which findings support the diagnosis of severe pneumonia versus impaired gas exchange versus nonspecific stress. Lactate elevation is important for severity assessment but does not help identify pneumonia as the underlying cause.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's ABG is most consistent with {{blank1}}. The low PaCO2 most likely reflects {{blank2}}. The increasing lactate and falling blood pressure raise concern for {{blank3}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'acute respiratory alkalosis with severe hypoxemia',
          'acute respiratory acidosis with adequate oxygenation',
          'metabolic alkalosis with hyperoxemia'
        ],
        optionsText: '',
        correctAnswer: 'acute respiratory alkalosis with severe hypoxemia'
      },
      {
        key: 'blank2',
        options: [
          'increased minute ventilation from respiratory distress',
          'adequate resolution of the pneumonia',
          'progressive hypoventilation'
        ],
        optionsText: '',
        correctAnswer: 'increased minute ventilation from respiratory distress'
      },
      {
        key: 'blank3',
        options: [
          'worsening systemic perfusion associated with sepsis',
          'uncomplicated recovery',
          'isolated chronic hypertension'
        ],
        optionsText: '',
        correctAnswer: 'worsening systemic perfusion associated with sepsis'
      }
    ],
    correctAnswer: {
      blank1: 'acute respiratory alkalosis with severe hypoxemia',
      blank2: 'increased minute ventilation from respiratory distress',
      blank3: 'worsening systemic perfusion associated with sepsis'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer2-diagnostics', 'layer3-worsening'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The ABG interpretation is critical for understanding this client's respiratory status and trajectory.

Blank 1: The client's ABG shows pH 7.48, PaCO2 32 mm Hg, PaO2 52 mm Hg (worsening from 58), and HCO3 22 mEq/L. The pH is above 7.45, indicating alkalemia. The PaCO2 is low, identifying respiratory alkalosis as the primary disturbance. The HCO3 is normal, meaning there is no metabolic compensation for this acute process. The PaO2 of 52 mm Hg despite supplemental oxygen confirms severe hypoxemia. The correct interpretation is acute respiratory alkalosis with severe hypoxemia.

This pattern is fundamentally different from the hypercapnic respiratory failure seen in COPD exacerbations. This client is hyperventilating in response to severe pneumonia and hypoxemia, blowing off carbon dioxide and creating respiratory alkalosis. The danger is not carbon dioxide retention but rather progressive hypoxemia and respiratory muscle fatigue.

Blank 2: The low PaCO2 reflects the client's compensatory increase in minute ventilation. Tachypnea at 32 to 36 breaths per minute increases alveolar ventilation, which removes carbon dioxide faster than it is produced. This is the body's attempt to compensate for impaired gas exchange by increasing the volume of air reaching functional alveoli. This is not a sign of improvement. It is a sign of respiratory distress. If the underlying pneumonia worsens and respiratory muscles fatigue, the client may lose the ability to maintain this compensatory hyperventilation, at which point PaCO2 will begin to rise toward normal and then above normal, indicating ventilatory failure.

Blank 3: The lactate has risen from 2.8 to 3.7 mmol/L, and blood pressure has fallen to 92/56 mm Hg. Rising lactate with falling blood pressure is the hallmark pattern of worsening tissue perfusion. In a client with known bacterial pneumonia and systemic inflammatory response, this pattern strongly suggests progression toward septic shock. Sepsis causes distributive shock through vasodilation, capillary leak, and impaired cellular oxygen utilization. The combination of falling blood pressure and rising lactate indicates that end-organ perfusion is deteriorating and that the client is progressing along the sepsis continuum toward septic shock.

The closest distractor for blank 2 is adequate resolution of the pneumonia. A candidate might see a normal or low PaCO2 and assume the client is ventilating well. The critical error is failing to recognize that the low PaCO2 is a compensatory response to respiratory distress and hypoxemia, not evidence of improvement. The second ABG shows worsening PaO2, rising lactate, and falling blood pressure, confirming clinical deterioration despite the low PaCO2.`
  },

  // ── LAYER 4: Take Action — Multiple Choice (Priority) ──
  {
    type: 'multiple-choice',
    questionText: 'Which action should the nurse take first?',
    options: [
      'A. Encourage aggressive ambulation to improve lung expansion.',
      'B. Support airway and oxygenation while immediately implementing prescribed shock resuscitation and preparing for advanced ventilatory support.',
      'C. Give the client oral fluids and reassess the blood pressure in 30 minutes.',
      'D. Administer a sedative so the client\'s respiratory rate will decrease.'
    ],
    correctAnswer: 'B',
    difficulty: 'hard',
    visibleSectionIds: ['layer3-worsening', 'layer4-shock'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client now has two simultaneous life-threatening conditions: acute respiratory failure from severe pneumonia and septic shock. The nurse must address both threats simultaneously.

B. Support airway and oxygenation while immediately implementing prescribed shock resuscitation and preparing for advanced ventilatory support — This is the correct answer because it addresses both immediate threats. The client has a blood pressure of 78/44 mm Hg with a lactate of 5.4 mmol/L, meeting criteria for septic shock. Simultaneously, the oxygen saturation is 84% despite high-concentration oxygen, respiratory rate is 38/min, and the client responds only to repeated verbal stimulation. The nurse must support the airway and oxygenation while implementing fluid resuscitation, ensuring vasopressor access, and preparing for possible intubation and mechanical ventilation. The critical-care team is already at the bedside, indicating the severity of the situation. The nurse's role is to support airway patency, maintain oxygenation, administer prescribed IV fluids and antimicrobials, monitor hemodynamic response, and communicate changes in the client's condition.

A. Encourage aggressive ambulation is unsafe and inappropriate. The client is in septic shock with a blood pressure of 78/44 mm Hg, an oxygen saturation of 84%, and a depressed level of consciousness. Ambulation would increase oxygen demand, risk falls, and is contraindicated in an unstable critically ill client.

C. Give oral fluids and reassess in 30 minutes is unsafe. The client has septic shock and requires immediate IV fluid resuscitation, not oral fluids. Oral fluids are inappropriate for a client with depressed mental status due to aspiration risk. Waiting 30 minutes to reassess a client in septic shock with a lactate of 5.4 mmol/L allows further end-organ damage.

D. Administer a sedative is dangerous. The client's tachypnea is a compensatory response to severe hypoxemia and respiratory distress. Sedating the client would depress the respiratory drive, potentially eliminating the compensatory hyperventilation and accelerating respiratory failure. The client already has a depressed level of consciousness, and further sedation could progress to respiratory arrest.

The closest distractor is D. A candidate might think that reducing the respiratory rate would help the client conserve energy. The critical error is failing to recognize that the tachypnea is compensatory and necessary. Suppressing the respiratory drive in a client with severe hypoxemia and impending respiratory failure can be catastrophic. The two immediate threats are respiratory failure and shock. Both must be addressed together: support airway and breathing while implementing sepsis resuscitation.`
  },

  // ── LAYER 5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'Ceftriaxone 2 g in 100 mL. Infusion time: 30 minutes. Electronic infusion pump. At what rate should the nurse program the infusion pump? ________ mL/hr',
    options: [],
    correctAnswer: '200',
    difficulty: 'hard',
    visibleSectionIds: ['layer5-medication'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

To determine the infusion pump rate in mL/hr, divide the total volume by the infusion time in hours.

Total volume: 100 mL
Infusion time: 30 minutes

Convert minutes to hours: 30 minutes divided by 60 minutes per hour equals 0.5 hours.

Rate: 100 mL divided by 0.5 hours equals 200 mL/hr.

Verification: 200 mL/hr multiplied by 0.5 hours equals 100 mL. This confirms that the total volume will be delivered in the prescribed 30 minutes.

Electronic infusion pumps are programmed in mL/hr. The nurse must always convert the prescribed infusion time into hours when calculating the pump rate.`
  },

  // ── LAYER 6: Evaluate Outcomes — Drag and Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'Place the findings in order from the most important evidence of restored systemic perfusion to the finding that most directly demonstrates improvement of the pulmonary infection.',
    options: [
      'Lactate decreased to 1.6 mmol/L',
      'BP 116/70 mm Hg with HR 88/min',
      'Urine output 45 mL/hr',
      'Alert and oriented mental status',
      'SpO2 94% with markedly decreased work of breathing',
      'Afebrile with decreasing sputum production'
    ],
    correctAnswer: 'BP 116/70 mm Hg with HR 88/min|Lactate decreased to 1.6 mmol/L|Urine output 45 mL/hr|Alert and oriented mental status|SpO2 94% with markedly decreased work of breathing|Afebrile with decreasing sputum production',
    difficulty: 'hard',
    visibleSectionIds: ['layer6-recovery'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This question asks the nurse to organize recovery findings along two axes: systemic perfusion recovery (the sepsis/shock axis) and pulmonary infection recovery (the pneumonia axis). The ordering moves from systemic hemodynamic restoration through organ-level recovery and finally to resolution of the primary pulmonary infection.

1. BP 116/70 mm Hg with HR 88/min — Restored hemodynamic stability is the foundation of systemic perfusion recovery. This client was in septic shock with a blood pressure of 78/44 mm Hg. Normalizing blood pressure and heart rate indicates that fluid resuscitation and any vasopressor therapy have been effective and that circulatory volume and vascular tone have improved. Hemodynamic stabilization must precede and support the recovery of all other organ systems.

2. Lactate decreased to 1.6 mmol/L — Once hemodynamics improve, lactate should decrease as tissue perfusion is restored and anaerobic metabolism decreases. Lactate is a direct biochemical marker of tissue-level perfusion. The lactate had risen to 5.4 mmol/L during septic shock. A decrease to 1.6 mmol/L (near the upper limit of normal) indicates that systemic perfusion has improved significantly. Lactate clearance is a key indicator of sepsis resuscitation success.

3. Urine output 45 mL/hr — The kidneys are highly sensitive to perfusion pressure. Oliguria (this client had 10 mL in the prior hour) is a hallmark of inadequate renal perfusion in shock. A urine output of 45 mL/hr indicates that renal perfusion has been restored. This is an organ-level confirmation that the systemic hemodynamic improvements are translating into adequate end-organ blood flow.

4. Alert and oriented mental status — The central nervous system is also dependent on adequate perfusion. The client previously responded only to repeated verbal stimulation. Improved perfusion and improved oxygenation both contribute to neurologic recovery. Confusion in sepsis results from a combination of impaired cerebral perfusion, systemic inflammation, and the effects of medications. As perfusion and oxygenation improve, mental status typically recovers.

5. SpO2 94% with markedly decreased work of breathing — This finding primarily demonstrates pulmonary recovery. The oxygen saturation has improved from 84% to 94%, and the respiratory rate has decreased from 38/min to 20/min. Decreased work of breathing indicates that the pneumonia is resolving, alveolar gas exchange is improving, and the client no longer needs to maintain the extreme compensatory hyperventilation seen earlier. This finding bridges systemic recovery and pulmonary recovery because both improved perfusion and improved lung function contribute.

6. Afebrile with decreasing sputum production — This finding most directly demonstrates resolution of the pulmonary infection itself. The temperature has normalized and sputum volume has decreased, indicating that the antimicrobial therapy is effective and the inflammatory process in the lung is resolving. This is the most infection-specific recovery finding and therefore belongs last in the ordering.

The overall logic is: restore circulation first, then confirm tissue-level perfusion, then confirm organ-level perfusion, then neurologic recovery, then respiratory improvement, and finally infection resolution. Systemic perfusion must recover before organ function can reliably improve, and the infection must resolve for sustained pulmonary recovery.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'Acute Respiratory Failure From Severe Community-Acquired Pneumonia With Sepsis',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 72-year-old client presents to the emergency department after 4 days of worsening cough, fever, weakness, and shortness of breath. A family member reports that the client has become unusually sleepy and confused today.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: CAP Sepsis ===');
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
