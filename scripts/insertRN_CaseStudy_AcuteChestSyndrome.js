/**
 * Insert RN Case Study: Acute Chest Syndrome in Sickle Cell Disease
 *
 * 6-Layer NGN Case Study with SATA, Matrix, Cloze Dropdown, MC (Priority),
 * Fill-Blank (Calculation), and Drag-Drop (Ordered Response).
 * Credited to super admin oluwalayomi2011@gmail.com
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_AcuteChestSyndrome.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_AcuteChestSyndrome.js --apply       # insert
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
    title: 'Initial Presentation',
    content: `A 26-year-old client with sickle cell disease is admitted for a vaso-occlusive pain crisis involving the lower back and legs. On the second hospital day, the client develops new chest discomfort and says, "It feels harder to breathe than it did this morning."

Vital Signs and Physical Findings:
Temperature: 38.5°C (101.3°F)
Heart rate: 118/min
Respiratory rate: 30/min
SpO₂: decreased from 96% to 88% on room air
New cough
Fine crackles at right lung base
Increasing fatigue
Leg and back pain remain present.`,
    versions: [{ label: 'Initial Presentation', content: '' }]
  },
  {
    sectionId: 'layer2-diagnostics',
    title: 'Diagnostic Results',
    content: `NEW INFORMATION:
Chest radiograph: new right lower-lobe pulmonary infiltrate
Hemoglobin: 7.4 g/dL (client's usual hemoglobin is approximately 8.5 g/dL)
WBC: 17,600/mm³
Reticulocyte count: elevated
SpO₂: 88% on room air
Continued fever and chest discomfort.`,
    versions: [{ label: 'Diagnostic Results', content: '' }]
  },
  {
    sectionId: 'layer3-treatment',
    title: 'Treatment Initiation and Progression',
    content: `NEW INFORMATION:
The provider diagnoses acute chest syndrome and initiates the following treatment:
• Supplemental oxygen
• Incentive spirometry
• IV antimicrobial therapy
• Carefully titrated analgesia
• IV fluids
• Continuous pulse oximetry
• Type and crossmatch
• Hematology consultation

Two hours later, the client's condition has worsened:
• Increasing oxygen requirements
• Repeat chest radiograph shows progression to bilateral pulmonary infiltrates
• SpO₂: 86% despite increasing supplemental oxygen
• Respiratory rate: 34/min`,
    versions: [{ label: 'Treatment Initiation and Progression', content: '' }]
  },
  {
    sectionId: 'layer4-deterioration',
    title: 'Acute Deterioration',
    content: `NEW INFORMATION:
SpO₂: 82% despite prescribed high-concentration oxygen
Respiratory rate: 38/min
Heart rate: 132/min
Increasing work of breathing
Difficulty speaking full sentences
Increasing restlessness
Bilateral crackles on auscultation
Bilateral infiltrates on chest radiograph
Hemoglobin: 6.9 g/dL`,
    versions: [{ label: 'Acute Deterioration', content: '' }]
  },
  {
    sectionId: 'layer5-transfusion',
    title: 'Transfusion Prescription',
    content: `NEW INFORMATION:
The provider prescribes packed red blood cells.

Transfuse 300 mL packed red blood cells over 2.5 hours.`,
    versions: [{ label: 'Transfusion Prescription', content: '' }]
  },
  {
    sectionId: 'layer6-recovery',
    title: 'Clinical Improvement',
    content: `NEW INFORMATION:
The client is now:
• Alert and oriented
• SpO₂: 94% on low-flow oxygen
• Respiratory rate: 20/min
• Heart rate: 88/min
• Work of breathing markedly decreased
• Pulmonary infiltrates improving
• Afebrile
• Chest discomfort decreased
• Using incentive spirometer consistently
• Hemoglobin: 8.4 g/dL

The client asks about reducing the risk of another severe pulmonary episode.`,
    versions: [{ label: 'Clinical Improvement', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── Q1: LAYER 1 — Recognize Cues (SATA) ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up because they may indicate a developing pulmonary complication? Select all that apply.',
    options: [
      'A. New chest discomfort',
      'B. SpO\u2082 decreased from 96% to 88% on room air',
      'C. Temperature 38.5\u00b0C (101.3\u00b0F)',
      'D. New cough',
      'E. RR 30/min',
      'F. Fine crackles at the right lung base'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Major Concept: Recognition of acute chest syndrome in a client hospitalized for vaso-occlusive crisis. Acute chest syndrome is the second most common cause of hospitalization and a leading cause of death in clients with sickle cell disease. It involves a new pulmonary infiltrate on chest imaging accompanied by at least one of the following: fever, chest pain, tachypnea, wheezing, or cough. The syndrome is caused by vaso-occlusion, infection, fat embolism from bone marrow infarction, or pulmonary infarction. Early recognition is critical because acute chest syndrome can progress rapidly to respiratory failure.

Correct:

A. New chest discomfort — New chest pain in a client with sickle cell disease is a cardinal sign of acute chest syndrome. Pulmonary vaso-occlusion, infarction, or infection may be developing. Chest discomfort in sickle cell disease should never be attributed solely to musculoskeletal causes without further evaluation. This finding alone warrants urgent clinical investigation.

B. SpO\u2082 decreased from 96% to 88% on room air — A drop in oxygen saturation of 8 percentage points represents significant new hypoxemia. In sickle cell disease, hypoxemia promotes further sickling of hemoglobin S, creating a dangerous cycle of worsening vaso-occlusion. The decrease is not explained by the client's baseline sickle cell disease and requires immediate evaluation.

C. Temperature 38.5\u00b0C (101.3\u00b0F) — Fever in a client with sickle cell disease who is already hospitalized is concerning. Infection is a known trigger for acute chest syndrome, and fever may also accompany pulmonary infarction. Febrile responses in this population warrant prompt assessment for pulmonary and systemic infection.

D. New cough — A new cough in a client with sickle cell disease may indicate developing pulmonary involvement. When combined with other findings such as fever, chest pain, and hypoxemia, new cough strongly supports the development of acute chest syndrome.

E. RR 30/min — Tachypnea at 30/min indicates increased work of breathing and may reflect hypoxemia, pulmonary involvement, pain-related splinting, or a combination of these factors. In the context of new chest symptoms and hypoxemia, tachypnea is an important indicator of pulmonary deterioration.

F. Fine crackles at the right lung base — Crackles suggest fluid, inflammation, or secretions in the alveoli or small airways. In a client with sickle cell disease and new respiratory symptoms, crackles support developing pulmonary pathology such as infection, infarction, or atelectasis consistent with acute chest syndrome.

Closest Distractor: None of these options are distractors. Every listed finding is clinically significant and consistent with a developing pulmonary complication in this client. The key NCLEX challenge is recognizing that the combination of new chest pain, new cough, fever, hypoxemia, tachypnea, and crackles in a client with sickle cell disease represents the classic presentation of acute chest syndrome requiring urgent intervention.

Nursing Exam Keys Reasoning: The nurse must connect the client's underlying sickle cell disease with the new pulmonary findings. Clients with sickle cell disease are at high risk for acute chest syndrome, particularly during or after vaso-occlusive pain episodes. The pattern of new chest pain, fever, cough, tachypnea, hypoxemia, and crackles is the hallmark presentation. The combination of findings is more important than any single finding. The nurse should immediately notify the health care provider, obtain pulse oximetry and vital signs, and prepare for diagnostic evaluation including chest radiograph and laboratory studies.`
  },

  // ── Q2: LAYER 2 — Analyze Cues (Matrix) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it supports a diagnosis of Acute Chest Syndrome or is Not Specific for Acute Chest Syndrome.',
    matrixColumns: [
      'Supports Acute Chest Syndrome',
      'Not Specific for Acute Chest Syndrome'
    ],
    matrixRows: [
      { rowText: 'New pulmonary infiltrate', rowLabel: 'New pulmonary infiltrate', correctColumns: [0] },
      { rowText: 'New hypoxemia', rowLabel: 'New hypoxemia', correctColumns: [0] },
      { rowText: 'Fever', rowLabel: 'Fever', correctColumns: [0] },
      { rowText: 'New chest discomfort', rowLabel: 'New chest discomfort', correctColumns: [0] },
      { rowText: 'New cough', rowLabel: 'New cough', correctColumns: [0] },
      { rowText: 'Elevated reticulocyte count', rowLabel: 'Elevated reticulocyte count', correctColumns: [1] },
      { rowText: 'Chronic sickle cell disease', rowLabel: 'Chronic sickle cell disease', correctColumns: [1] },
      { rowText: 'WBC 17,600/mm\u00b3', rowLabel: 'WBC 17,600/mm\u00b3', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial', 'layer2-diagnostics'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Major Concept: Distinguishing findings that specifically support acute chest syndrome from findings that are present in sickle cell disease more generally. Acute chest syndrome is defined as a new pulmonary infiltrate on chest imaging with at least one additional feature such as fever, chest pain, tachypnea, wheezing, or cough. The nurse must understand which findings are diagnostic criteria versus which are consistent with sickle cell disease or its complications in general.

Supports Acute Chest Syndrome:

New pulmonary infiltrate — A new infiltrate on chest radiograph is a required diagnostic criterion for acute chest syndrome. The infiltrate may be segmental, lobar, or diffuse and may progress rapidly. The new right lower-lobe infiltrate in this client is a defining finding.

New hypoxemia — The decrease in SpO\u2082 from 96% to 88% represents new hypoxemia that is not explained by the client's baseline condition. Hypoxemia is both a feature and a consequence of acute chest syndrome. Hypoxemia also promotes further sickling, creating a dangerous positive feedback loop.

Fever — Fever is one of the characteristic features of acute chest syndrome. It may result from pulmonary infection, pulmonary infarction, or the inflammatory response to vaso-occlusion. In a client with sickle cell disease, fever combined with new pulmonary findings is a strong indicator of acute chest syndrome.

New chest discomfort — New chest pain is a cardinal feature of acute chest syndrome. It may result from pulmonary infarction, pleural inflammation, infection, or rib infarction. In the context of new pulmonary findings, chest discomfort supports the diagnosis.

New cough — A new cough is a recognized feature of acute chest syndrome. It may be productive or nonproductive and reflects airway inflammation, infection, or pulmonary involvement.

Not Specific for Acute Chest Syndrome:

Elevated reticulocyte count — An elevated reticulocyte count is a chronic feature of sickle cell disease caused by ongoing hemolysis and the bone marrow's compensatory increase in red blood cell production. While reticulocytosis is expected in sickle cell disease, it does not specifically indicate acute chest syndrome. It is a baseline characteristic of the disease.

Chronic sickle cell disease — The underlying diagnosis of sickle cell disease is a risk factor for acute chest syndrome but is not itself diagnostic of an acute episode. The nurse must identify the acute change, not just the chronic condition. Sickle cell disease is the context in which acute chest syndrome occurs, not the evidence that it is occurring.

WBC 17,600/mm\u00b3 — Leukocytosis is common in sickle cell disease even at baseline because of chronic inflammation, ongoing hemolysis, and stress responses to vaso-occlusion. While infection can contribute to leukocytosis in acute chest syndrome, an elevated WBC alone is not specific for acute chest syndrome and must be interpreted alongside pulmonary-specific findings.

Nursing Exam Keys Reasoning: The key distinction is between findings that represent new pulmonary pathology (acute chest syndrome criteria) and findings that reflect the client's underlying sickle cell disease or general stress response. The diagnostic criteria for acute chest syndrome require a new pulmonary infiltrate plus at least one additional feature such as fever, chest pain, tachypnea, wheezing, or cough. The nurse should focus on identifying what is new and pulmonary-specific rather than attributing all abnormalities to sickle cell disease. This distinction guides appropriate urgency of intervention and notification.`
  },

  // ── Q3: LAYER 3 — Prioritize Hypotheses (Cloze Dropdown) ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the statement.',
    clozeTemplate: 'The progression from a localized infiltrate to {{blank1}}, accompanied by worsening hypoxemia, indicates {{blank2}}. The client\'s greatest immediate risk is {{blank3}}.',
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'bilateral pulmonary infiltrates',
          'isolated chronic anemia',
          'resolved pulmonary disease'
        ],
        optionsText: '',
        correctAnswer: 'bilateral pulmonary infiltrates'
      },
      {
        key: 'blank2',
        options: [
          'increasing severity of acute chest syndrome',
          'successful treatment response',
          'uncomplicated vaso-occlusive pain'
        ],
        optionsText: '',
        correctAnswer: 'increasing severity of acute chest syndrome'
      },
      {
        key: 'blank3',
        options: [
          'progressive acute hypoxemic respiratory failure',
          'chronic asymptomatic anemia',
          'medication nonadherence after discharge'
        ],
        optionsText: '',
        correctAnswer: 'progressive acute hypoxemic respiratory failure'
      }
    ],
    correctAnswer: {
      blank1: 'bilateral pulmonary infiltrates',
      blank2: 'increasing severity of acute chest syndrome',
      blank3: 'progressive acute hypoxemic respiratory failure'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial', 'layer2-diagnostics', 'layer3-treatment'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Major Concept: Recognizing clinical progression and identifying the most dangerous immediate risk in acute chest syndrome. Acute chest syndrome can worsen rapidly despite appropriate initial treatment. The nurse must be able to interpret serial clinical and radiographic findings to determine whether the client is improving, stabilizing, or deteriorating.

The progression from a localized right lower-lobe infiltrate to bilateral pulmonary infiltrates over two hours is a critical finding. Unilateral disease becoming bilateral indicates that the pulmonary process is spreading. In sickle cell disease, vaso-occlusion, fat embolism, infection, and infarction can extend rapidly through the pulmonary vasculature. Bilateral involvement significantly increases the surface area of lung affected, worsening ventilation-perfusion mismatch, increasing shunt fraction, and amplifying hypoxemia.

The accompanying worsening hypoxemia (SpO\u2082 declining from 88% to 86% despite increasing supplemental oxygen) confirms that gas exchange is deteriorating. When hypoxemia worsens despite increasing oxygen delivery, it indicates that the primary problem is not insufficient inspired oxygen but rather progressive pulmonary pathology such as worsening vaso-occlusion, pulmonary edema, or evolving acute respiratory distress syndrome. This is the clinical hallmark of worsening acute chest syndrome.

The client's greatest immediate risk is progressive acute hypoxemic respiratory failure. Acute chest syndrome is a leading cause of death in clients with sickle cell disease, and respiratory failure is the mechanism of death in severe cases. As pulmonary vaso-occlusion and infarction progress, the lung's ability to oxygenate blood declines. Hypoxemia promotes further sickling, creating a vicious cycle. If this cycle is not interrupted, the client may require mechanical ventilation and may progress to multiorgan dysfunction.

Isolated chronic anemia is incorrect. While the client does have chronic anemia from sickle cell disease, the acute concern is not the anemia itself but the rapidly worsening pulmonary process. Chronic asymptomatic anemia is incorrect because the client's current presentation is neither chronic nor asymptomatic. Successful treatment response is incorrect because the client is clearly deteriorating despite treatment. Uncomplicated vaso-occlusive pain is incorrect because the client now has documented pulmonary involvement that has progressed beyond simple vaso-occlusive pain. Medication nonadherence after discharge is incorrect because the client is currently hospitalized and deteriorating acutely.

Closest Distractor: Uncomplicated vaso-occlusive pain. The client was originally admitted for vaso-occlusive pain, and the nurse must recognize that the clinical picture has evolved well beyond this initial problem. The transition from isolated pain to a life-threatening pulmonary syndrome is the critical conceptual shift.

Nursing Exam Keys Reasoning: In acute chest syndrome, serial assessment is essential. The nurse should compare current findings to previous findings at every reassessment. Worsening oxygen requirements, spread of infiltrates on imaging, declining SpO\u2082, and increasing tachypnea are all indicators of deterioration. The nurse must anticipate potential respiratory failure, ensure that the provider is notified promptly of worsening findings, and prepare for possible escalation to intensive care, advanced respiratory support, and transfusion therapy.`
  },

  // ── Q4: LAYER 4 — Take Action (Multiple Choice / Priority) ──
  {
    type: 'multiple-choice',
    questionText: 'Which action should the nurse take first?',
    options: [
      'A. Encourage the client to ambulate to mobilize pulmonary secretions.',
      'B. Escalate emergency respiratory support and prepare for higher-level airway/ventilatory management and urgent transfusion therapy as prescribed.',
      'C. Increase the IV fluid rate rapidly to improve sickling.',
      'D. Administer additional sedating analgesic medication and reassess in 1 hour.'
    ],
    correctAnswer: 'B',
    difficulty: 'hard',
    visibleSectionIds: ['layer3-treatment', 'layer4-deterioration'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Major Concept: The nurse must prioritize actions for a client with acute chest syndrome who is deteriorating despite treatment. The client has severe hypoxemia (SpO\u2082 82% on high-concentration oxygen), marked tachypnea (RR 38/min), tachycardia (HR 132/min), increasing work of breathing, difficulty speaking full sentences, bilateral crackles, bilateral infiltrates, and a dropping hemoglobin (6.9 g/dL). This client is in acute respiratory distress and is failing current management.

Correct Answer:

B. Escalate emergency respiratory support and prepare for higher-level airway/ventilatory management and urgent transfusion therapy as prescribed — This is the priority action. The client is demonstrating clear signs of impending respiratory failure: severe hypoxemia despite high-concentration oxygen, rapidly increasing work of breathing, inability to speak full sentences, bilateral pulmonary involvement, and dropping hemoglobin. The nurse must immediately escalate respiratory support, notify the provider of the acute deterioration, and prepare for interventions that address the underlying pathophysiology. In acute chest syndrome, transfusion therapy can reduce the percentage of hemoglobin S, improve oxygen-carrying capacity, and interrupt the cycle of sickling and vaso-occlusion. Higher-level airway management such as noninvasive positive-pressure ventilation or intubation may be necessary if the client continues to deteriorate. The nurse should not delay escalation.

Incorrect Options:

A. Encourage the client to ambulate — Ambulation requires effort and increased oxygen consumption. A client with SpO\u2082 of 82%, bilateral crackles, and difficulty speaking full sentences is in no condition to ambulate safely. Ambulation may worsen hypoxemia and respiratory distress in a client who is already failing to maintain adequate oxygenation at rest.

C. Increase the IV fluid rate rapidly — While IV fluids are part of acute chest syndrome management to maintain hydration and reduce blood viscosity, rapid fluid administration in a client with bilateral pulmonary infiltrates and severe hypoxemia carries significant risk. Aggressive fluid loading can precipitate or worsen pulmonary edema, which would further compromise gas exchange in a client who already has bilateral pulmonary involvement. Fluids in this population must be administered carefully and monitored closely.

D. Administer additional sedating analgesic medication and reassess in 1 hour — Sedating medications can depress respiratory drive and reduce the client's ability to maintain adequate ventilation. In a client who is already hypoxemic, tachypneic, and struggling to breathe, administering a respiratory depressant is dangerous. Delaying reassessment for 1 hour is unsafe in a rapidly deteriorating client. Analgesia should be carefully titrated, and non-sedating or minimally sedating options should be preferred during acute respiratory deterioration.

Closest Distractor: C. Fluid management is important in sickle cell disease, and the nurse might reason that improving hydration reduces sickling. However, the timing is wrong. A client with bilateral pulmonary infiltrates and impending respiratory failure is at high risk for fluid overload. The immediate priority is addressing the respiratory failure and preparing for transfusion, not aggressively pushing fluids.

Nursing Exam Keys Reasoning: Use the ABC (Airway-Breathing-Circulation) framework. This client's breathing is failing. The nurse must address the most life-threatening problem first. Escalating respiratory support and preparing for transfusion addresses both the immediate oxygenation failure and the underlying sickling pathophysiology. The pattern of deterioration over hours despite treatment is the critical signal that the current management level is insufficient and the client needs higher-level intervention. Waiting, delaying reassessment, or performing non-urgent actions in a deteriorating client is unsafe.`
  },

  // ── Q5: LAYER 5 — Dosage Calculation (Fill Blank) ──
  {
    type: 'fill-blank',
    questionText: 'Packed red blood cells volume: 300 mL. Infusion time: 2.5 hours. Electronic infusion pump will be used. At what rate should the nurse program the infusion pump? Round to the nearest whole number if necessary. Enter the number only. ________ mL/hr',
    options: [],
    correctAnswer: '120',
    difficulty: 'hard',
    visibleSectionIds: ['layer5-transfusion'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

To determine the infusion pump rate, divide the total volume by the total infusion time.

Total volume: 300 mL
Infusion time: 2.5 hours

300 mL divided by 2.5 hours equals 120 mL/hr.

The nurse should program the electronic infusion pump to deliver 300 mL over 2.5 hours at a rate of 120 mL/hr.

No unit conversion is needed because both the volume and the time are in consistent units (mL and hours). The electronic infusion pump is set in mL/hr, which matches the calculated result.

In clinical practice, the nurse should also consider the client's cardiovascular status when setting transfusion rates. Clients with cardiac compromise or volume sensitivity may require slower transfusion rates. However, this question asks for the mathematical calculation based on the prescribed parameters. The prescribed rate of 120 mL/hr is a standard transfusion rate for a client who is hemodynamically stable enough to tolerate it.`
  },

  // ── Q6: LAYER 6 — Evaluate Outcomes (Drag-Drop / Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'Place the teaching priorities in the most logical order, beginning with the most immediate recognition and self-management priority.',
    options: [
      'Seek prompt medical evaluation for new chest pain, fever, cough, or increasing shortness of breath.',
      'Use prescribed incentive spirometry during hospitalization for vaso-occlusive pain episodes.',
      'Maintain adequate hydration according to the individualized care plan while avoiding indiscriminate overhydration.',
      'Take prescribed disease-modifying and other maintenance therapies consistently.',
      'Follow recommended vaccination and infection-prevention measures.',
      'Keep scheduled hematology and primary-care follow-up appointments.'
    ],
    correctAnswer: 'Seek prompt medical evaluation for new chest pain, fever, cough, or increasing shortness of breath.|Use prescribed incentive spirometry during hospitalization for vaso-occlusive pain episodes.|Maintain adequate hydration according to the individualized care plan while avoiding indiscriminate overhydration.|Take prescribed disease-modifying and other maintenance therapies consistently.|Follow recommended vaccination and infection-prevention measures.|Keep scheduled hematology and primary-care follow-up appointments.',
    difficulty: 'hard',
    visibleSectionIds: ['layer6-recovery'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Major Concept: Prioritizing discharge teaching for a client recovering from acute chest syndrome in sickle cell disease. The teaching priorities follow a logical sequence from the most immediately life-saving action (recognizing and responding to warning signs) through acute self-management during hospitalization, to ongoing maintenance and prevention strategies.

Priority 1: Seek prompt medical evaluation for new chest pain, fever, cough, or increasing shortness of breath — This is the highest priority because acute chest syndrome can be fatal if not recognized and treated promptly. The client and family must understand that new pulmonary symptoms during or after a vaso-occlusive crisis are not expected and require immediate medical attention. Early recognition and treatment of acute chest syndrome improve outcomes. Teaching the client to seek prompt evaluation for these specific warning signs is the most important self-management skill because it addresses the most immediately dangerous potential complication.

Priority 2: Use prescribed incentive spirometry during hospitalization for vaso-occlusive pain episodes — Atelectasis from shallow breathing during pain episodes is a contributing factor in the development of acute chest syndrome. Incentive spirometry helps maintain alveolar expansion and prevent atelectasis. This is a direct, actionable intervention during hospitalization that addresses a known pathophysiologic mechanism of acute chest syndrome. It is the most important specific self-management technique the client can use during future hospitalizations.

Priority 3: Maintain adequate hydration according to the individualized care plan while avoiding indiscriminate overhydration — Adequate hydration reduces blood viscosity and the risk of sickling. However, excessive hydration can cause complications including pulmonary edema, which is particularly dangerous in a client with a history of acute chest syndrome. The client must follow the individualized hydration plan rather than simply increasing fluid intake indiscriminately. This teaching addresses both the importance of hydration and the need for balance.

Priority 4: Take prescribed disease-modifying and other maintenance therapies consistently — Hydroxyurea and other disease-modifying therapies can reduce the frequency and severity of vaso-occlusive crises and acute chest syndrome episodes by increasing fetal hemoglobin production and reducing sickling. Consistent adherence to prescribed therapies is a longer-term strategy that reduces overall disease burden. While important, it is not the first teaching priority because its benefits are realized over weeks to months rather than in an acute situation.

Priority 5: Follow recommended vaccination and infection-prevention measures — Infection is a known trigger for acute chest syndrome. Vaccinations against encapsulated organisms (pneumococcus, Haemophilus influenzae type b) and influenza are important preventive measures. Infection prevention reduces the risk of future acute chest syndrome episodes triggered by respiratory infections. This is an important but more general preventive strategy that follows the more specific, immediate teaching priorities.

Priority 6: Keep scheduled hematology and primary-care follow-up appointments — Regular follow-up with hematology and primary care providers ensures ongoing monitoring, adjustment of disease-modifying therapy, and preventive care. This is important for long-term disease management but is the least immediately urgent of the teaching priorities. It supports continuity of care and comprehensive management.

Nursing Exam Keys Reasoning: The ordering principle is from most immediately life-saving to most general and long-term. The client who has just survived acute chest syndrome needs to know the warning signs that require emergency evaluation before anything else. Then the client needs specific techniques for preventing recurrence during future hospitalizations. Then broader maintenance strategies. Then general preventive care. Then routine follow-up. This is the Maslow-inspired and urgency-based prioritization sequence that NCLEX testing consistently rewards.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'Acute Chest Syndrome in Sickle Cell Disease',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 26-year-old client with sickle cell disease is admitted for a vaso-occlusive pain crisis involving the lower back and legs. On the second hospital day, the client develops new chest discomfort and says, "It feels harder to breathe than it did this morning."

Vital Signs and Physical Findings:
Temperature: 38.5\u00b0C (101.3\u00b0F)
Heart rate: 118/min
Respiratory rate: 30/min
SpO\u2082: decreased from 96% to 88% on room air
New cough
Fine crackles at right lung base
Increasing fatigue
Leg and back pain remain present.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Acute Chest Syndrome in Sickle Cell Disease ===');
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
