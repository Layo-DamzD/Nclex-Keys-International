/**
 * Insert RN Case Study: Pulmonary Embolism / Acute Right Ventricular Strain
 * 
 * 6-Layer NGN Case Study with SATA, Matrix (3-col), Cloze Dropdown, Drag-Drop, Fill-Blank.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_PE.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_PE.js --apply       # insert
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
    content: `A 57-year-old client is recovering on the orthopedic unit 2 days after open reduction and internal fixation of a right femoral fracture sustained in a motor vehicle collision.

The client's medical history includes obesity, hypertension, and varicose veins. The client reports smoking approximately one pack of cigarettes daily for 25 years.

Before surgery, the client was placed in skeletal traction for approximately 18 hours.

Postoperatively, the client has remained mostly in bed because of pain and reports that walking with physical therapy has been difficult.

Sequential compression devices were prescribed for the unaffected leg. The nurse notes during morning care that the device was removed several hours earlier because the client complained that it was uncomfortable.

The client has been receiving prescribed venous thromboembolism prophylaxis.

At 1015, the client suddenly activates the call light.

When the nurse enters the room, the client is sitting upright, gripping the side rails, and breathing rapidly.

The client states, "I can't get enough air. Something is very wrong."`,
    versions: [{ label: 'Client Scenario', content: '' }]
  },
  {
    sectionId: 'layer1-findings',
    title: 'Vital Signs and Physical Findings',
    content: `Postoperative day 2 following repair of a femoral fracture
Limited mobility
Obesity
Smoking history
Sudden onset shortness of breath
Sharp right-sided chest pain that worsens with inspiration
Respiratory rate: 32/min
Heart rate: 126/min
Blood pressure: 108/70 mmHg
Oxygen saturation: 86% on room air
Client is anxious and restless
Breath sounds are clear with slightly diminished bases
New tenderness and increased circumference of the left calf`,
    versions: [{ label: 'Vital Signs and Physical Findings', content: '' }]
  },
  {
    sectionId: 'layer2-diagnostics',
    title: 'Diagnostic Results',
    content: `The nurse applies supplemental oxygen, elevates the head of the bed, initiates continuous cardiac and oxygen saturation monitoring, and notifies the rapid response team and health care provider.

A 12-lead ECG, arterial blood gas, chest radiograph, laboratory studies, and CT pulmonary angiography are ordered.

ARTERIAL BLOOD GAS
pH: 7.48
PaCO2: 30 mmHg
PaO2: 58 mmHg
HCO3: 22 mEq/L

LABORATORY FINDINGS
Hemoglobin: 11.8 g/dL
Platelets: 214,000/mm3
Troponin: mildly elevated
BNP: elevated
Creatinine: 0.9 mg/dL

CHEST RADIOGRAPH
No focal consolidation and no pneumothorax.

CT PULMONARY ANGIOGRAPHY
Bilateral pulmonary emboli with a large clot burden involving the right main pulmonary artery.
The report also describes right ventricular enlargement.`,
    versions: [{ label: 'Diagnostic Results', content: '' }]
  },
  {
    sectionId: 'layer3-deterioration',
    title: 'Hemodynamic Deterioration',
    content: `Twenty minutes later, while treatment preparations are underway, the client suddenly reports worsening chest pressure and states, "I feel like I'm going to pass out."

The nurse reassesses the client:
Heart rate: 138/min
Respiratory rate: 36/min
Blood pressure: 78/46 mmHg
Oxygen saturation: 88% despite supplemental oxygen
Skin is pale, cool, and moist
The client is increasingly restless and confused
Jugular veins appear distended
Breath sounds remain clear bilaterally
The monitor shows sinus tachycardia.`,
    versions: [{ label: 'Hemodynamic Deterioration', content: '' }]
  },
  {
    sectionId: 'layer4-treatment',
    title: 'Emergency Treatment',
    content: `The rapid response team and provider are at the bedside.

The client remains hypotensive.

The provider identifies the pulmonary embolism as high risk with hemodynamic instability and begins evaluating the client for emergency reperfusion therapy.`,
    versions: [{ label: 'Emergency Treatment', content: '' }]
  },
  {
    sectionId: 'layer5-heparin',
    title: 'Heparin Prescription',
    content: `The provider prescribes unfractionated heparin 80 units/kg IV bolus.

The client weighs 82 kg.

The pharmacy supplies heparin 1,000 units/mL.`,
    versions: [{ label: 'Heparin Prescription', content: '' }]
  },
  {
    sectionId: 'layer6-reassessment',
    title: 'ICU Reassessment',
    content: `The client receives emergency treatment and is transferred to the intensive care unit.

Several hours later, the nurse performs reassessment.

The client is awake and answers questions appropriately.
The client reports that breathing is easier and denies dizziness.

Heart rate: 94/min
Respiratory rate: 20/min
Blood pressure: 112/72 mmHg
Oxygen saturation: 95% on prescribed supplemental oxygen
Skin is warm and dry
Urine output: 42 mL/hr
Repeat lactate has decreased from 4.9 mmol/L during the period of hypotension to 1.9 mmol/L
No new bleeding is observed.`,
    versions: [{ label: 'ICU Reassessment', content: '' }]
  }
];

// ── All section IDs (every question sees all tabs) ──
const ALL_SECTION_IDS = [
  'layer1-scenario',
  'layer1-findings',
  'layer2-diagnostics',
  'layer3-deterioration',
  'layer4-treatment',
  'layer5-heparin',
  'layer6-reassessment'
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings most strongly increase the nurse\'s concern for an acute pulmonary embolism?',
    options: [
      'A. Sudden onset of shortness of breath',
      'B. Oxygen saturation of 86% on room air',
      'C. Sharp chest pain that worsens with inspiration',
      'D. Heart rate of 126 per minute',
      'E. New unilateral calf tenderness and increased circumference',
      'F. Clear breath sounds despite significant respiratory distress'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Pulmonary embolism occurs when material, most commonly a thrombus originating in the deep venous system, travels through the venous circulation and obstructs part of the pulmonary arterial circulation. The presentation varies considerably depending on the size and location of the embolus, the client's cardiopulmonary reserve, and the amount of pulmonary vasculature obstructed. The nurse should not expect every client with pulmonary embolism to have dramatic abnormal lung sounds. In fact, one of the important clinical clues can be severe dyspnea and hypoxemia with relatively unimpressive pulmonary auscultation findings.

This client has several strong risk factors for venous thromboembolism. Major orthopedic trauma and surgery increase coagulation activation. Limited mobility promotes venous stasis. Obesity and cigarette smoking further increase thrombotic risk. The new unilateral calf findings suggest a possible deep vein thrombosis, while the sudden dyspnea, pleuritic chest pain, tachycardia, and hypoxemia suggest embolization to the pulmonary circulation. The nurse should connect the risk factors and symptoms rather than treating each finding as an isolated problem.

A. Sudden onset of shortness of breath — Abrupt unexplained dyspnea is one of the most important manifestations of pulmonary embolism. When a thrombus obstructs pulmonary arterial blood flow, areas of the lung may continue receiving ventilation but receive little or no perfusion. This creates increased physiologic dead space and significant ventilation-perfusion mismatch. The client experiences a sudden sensation of breathlessness because pulmonary gas exchange and cardiopulmonary efficiency deteriorate abruptly. The sudden onset is particularly important. Postoperative clients can experience mild dyspnea from pain, atelectasis, or deconditioning, but an abrupt major change should raise concern for an acute complication.

B. Oxygen saturation of 86% on room air — The oxygen saturation demonstrates significant hypoxemia. Pulmonary embolism can impair oxygenation through ventilation-perfusion mismatch, redistribution of pulmonary blood flow, reduced mixed venous oxygen content, and other physiologic mechanisms. An oxygen saturation of 86% in a client with sudden dyspnea requires immediate intervention regardless of the final diagnosis.

C. Sharp chest pain that worsens with inspiration — Pleuritic chest pain is commonly associated with peripheral pulmonary emboli that irritate the pleural surface. The pain typically worsens during inspiration because movement of the inflamed pleural surfaces intensifies discomfort. Not every client with pulmonary embolism experiences pleuritic pain, but its presence in this clinical setting strengthens suspicion.

D. Heart rate of 126 per minute — Tachycardia may result from hypoxemia, sympathetic activation, pain, anxiety, or hemodynamic stress. In pulmonary embolism, increasing obstruction of pulmonary blood flow also raises right ventricular workload. The heart attempts to maintain cardiac output by increasing the rate. Tachycardia alone is nonspecific, but combined with sudden dyspnea, hypoxemia, and thromboembolic risk factors, it becomes highly significant.

E. New unilateral calf tenderness and increased circumference — These findings raise concern for deep vein thrombosis. A thrombus originating in the deep veins of the lower extremity can dislodge, travel through the inferior vena cava and right side of the heart, and enter the pulmonary arterial circulation. The nurse should not massage or vigorously manipulate the affected extremity. The unilateral nature of the findings is particularly important because generalized postoperative edema would be less suggestive of a focal venous thrombus.

F. Clear breath sounds despite significant respiratory distress — This is a deliberately subtle cue. Pulmonary embolism is primarily a problem of pulmonary perfusion rather than an initial problem of fluid filling the alveoli or widespread bronchoconstriction. Therefore, the client may be profoundly dyspneic and hypoxemic while breath sounds remain relatively clear. The absence of dramatic crackles or wheezing does not rule out a life-threatening pulmonary vascular event.

Build the pattern: orthopedic trauma and surgery, followed by immobility and venous stasis, followed by possible lower-extremity thrombus, followed by sudden dyspnea and pleuritic chest pain, followed by tachycardia and hypoxemia — the nurse should strongly suspect pulmonary embolism.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (3 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it most strongly supports Impaired Pulmonary Gas Exchange, Right Ventricular Strain, or Neither Specifically.',
    matrixColumns: [
      'Impaired Pulmonary Gas Exchange',
      'Right Ventricular Strain',
      'Neither Specifically'
    ],
    matrixRows: [
      { rowText: 'PaO2 58 mmHg', rowLabel: 'PaO2 58 mmHg', correctColumns: [0] },
      { rowText: 'PaCO2 30 mmHg', rowLabel: 'PaCO2 30 mmHg', correctColumns: [0] },
      { rowText: 'Right ventricular enlargement', rowLabel: 'Right ventricular enlargement', correctColumns: [1] },
      { rowText: 'Mildly elevated troponin', rowLabel: 'Mildly elevated troponin', correctColumns: [1] },
      { rowText: 'Elevated BNP', rowLabel: 'Elevated BNP', correctColumns: [1] },
      { rowText: 'Platelets 214,000/mm3', rowLabel: 'Platelets 214,000/mm3', correctColumns: [2] },
      { rowText: 'pH 7.48', rowLabel: 'pH 7.48', correctColumns: [0] },
      { rowText: 'Creatinine 0.9 mg/dL', rowLabel: 'Creatinine 0.9 mg/dL', correctColumns: [2] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

A significant pulmonary embolism creates two major physiologic problems that the candidate must understand. The first is impaired pulmonary gas exchange. The second is an abrupt increase in right ventricular workload. The embolus obstructs blood flow through part of the pulmonary vascular bed. Ventilation may continue in affected alveoli, but perfusion is reduced. This creates ventilation without adequate perfusion and increases physiologic dead space. At the same time, pulmonary vascular resistance rises. The right ventricle must suddenly pump against this increased resistance. Unlike the left ventricle, the normal right ventricle is relatively thin walled and is not designed to tolerate a sudden major increase in afterload. As right ventricular pressure rises, the ventricle can dilate and begin to fail. The nurse should therefore interpret the laboratory and imaging findings in terms of both pulmonary gas exchange and cardiovascular consequences.

PaO2 58 mmHg — Impaired Pulmonary Gas Exchange. The PaO2 confirms significant arterial hypoxemia. This is consistent with severe ventilation-perfusion mismatch produced by pulmonary vascular obstruction. The embolized areas may continue to receive ventilation while pulmonary blood flow is redirected to other regions. This mismatch contributes to reduced arterial oxygenation.

PaCO2 30 mmHg — Impaired Pulmonary Gas Exchange. The low PaCO2 reflects increased ventilation. Clients with acute pulmonary embolism often become tachypneic because of hypoxemia, pain, anxiety, and stimulation of pulmonary receptors. Increased respiratory rate increases carbon dioxide elimination. Therefore, early pulmonary embolism commonly produces hypocapnia rather than carbon dioxide retention. A rising PaCO2 in a severely deteriorating client would be more ominous because it could suggest exhaustion or impending ventilatory failure.

pH 7.48 — Impaired Pulmonary Gas Exchange. The elevated pH combined with a low PaCO2 represents acute respiratory alkalosis. The client is hyperventilating in response to the acute cardiopulmonary insult. The pattern of high pH and low PaCO2 is therefore consistent with the physiologic response to pulmonary embolism.

Right ventricular enlargement — Right Ventricular Strain. This is direct structural evidence that the right ventricle is under increased pressure load. The pulmonary emboli obstruct pulmonary arterial circulation. The resulting increase in pulmonary vascular resistance raises right ventricular afterload. As the ventricle struggles against this resistance, dilation may develop. Right ventricular dysfunction is an important severity marker because it can progress to decreased left ventricular filling, systemic hypotension, obstructive shock, and cardiac arrest.

Mildly elevated troponin — Right Ventricular Strain. Troponin is often associated with myocardial infarction, but myocardial injury can occur for other reasons. In a significant pulmonary embolism, acute right ventricular pressure overload increases myocardial oxygen demand while coronary perfusion may become compromised. Right ventricular myocardial injury can therefore produce troponin elevation. The candidate should not automatically conclude that every elevated troponin represents acute coronary artery occlusion. Clinical context matters.

Elevated BNP — Right Ventricular Strain. BNP may increase when ventricular myocardial fibers are stretched. Acute right ventricular pressure overload and dilation can therefore increase BNP. In this case, elevated BNP together with right ventricular enlargement supports significant right heart strain.

Platelets 214,000/mm3 — Neither Specifically. The platelet count is within an expected range. It does not specifically demonstrate impaired pulmonary gas exchange or right ventricular strain. The value becomes important when evaluating the safety and monitoring of anticoagulant therapy.

Creatinine 0.9 mg/dL — Neither Specifically. The creatinine is within the expected range and does not specifically indicate either gas exchange impairment or right ventricular strain. Renal function is clinically relevant when selecting and dosing certain medications and when contrast imaging is being considered, but it does not explain the acute respiratory findings.

Think of pulmonary embolism as more than a clot in the lung. The clot causes pulmonary arterial obstruction, which causes two parallel problems. First: ventilation without adequate perfusion, which causes hypoxemia, tachypnea, hypocapnia, and respiratory alkalosis. Second: increased pulmonary vascular resistance, which causes right ventricular pressure overload, followed by right ventricular dilation and myocardial strain.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence using the most appropriate options.',
    clozeTemplate: "The client's sudden hypotension, jugular venous distention, worsening hypoxemia, and altered mental status most strongly indicate {{blank1}} and the nurse should recognize that the immediate threat is {{blank2}}",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'obstructive shock caused by acute right ventricular failure',
          'septic shock caused by postoperative pneumonia',
          'cardiogenic shock caused by left ventricular infarction'
        ],
        optionsText: '',
        correctAnswer: 'obstructive shock caused by acute right ventricular failure'
      },
      {
        key: 'blank2',
        options: [
          'critically reduced cardiac output',
          'acute fluid overload in the alveoli',
          'progressive metabolic alkalosis'
        ],
        optionsText: '',
        correctAnswer: 'critically reduced cardiac output'
      }
    ],
    correctAnswer: {
      blank1: 'obstructive shock caused by acute right ventricular failure',
      blank2: 'critically reduced cardiac output'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client is progressing from pulmonary embolism with right ventricular strain to hemodynamic collapse. The key mechanism is mechanical obstruction of the pulmonary circulation. A large pulmonary embolic burden suddenly increases pulmonary vascular resistance. The right ventricle must generate substantially greater pressure to move blood through the obstructed pulmonary circulation. The right ventricle dilates as it begins to fail. Right ventricular output decreases. Less blood reaches the left side of the heart. Left ventricular preload falls. Systemic cardiac output then decreases. This produces hypotension and shock. This is classified as obstructive shock because blood flow is being mechanically obstructed despite the presence of circulating volume.

Obstructive shock caused by acute right ventricular failure — The client now has confirmed large pulmonary embolic burden, right ventricular enlargement, tachycardia, severe hypotension, jugular venous distention, hypoxemia, altered mental status, and cool, clammy skin. These findings indicate inadequate systemic perfusion resulting from acute right ventricular failure caused by pulmonary vascular obstruction. Jugular venous distention is particularly informative. Pressure is accumulating on the right side of the circulation because the right ventricle cannot effectively eject blood through the obstructed pulmonary vasculature. At the same time, systemic blood pressure is falling because left ventricular filling and cardiac output are reduced.

Critically reduced cardiac output — The immediate threat is inadequate forward blood flow. If right ventricular output continues to fall, left ventricular preload and systemic cardiac output decline further. Coronary perfusion may deteriorate. This can produce a vicious cycle: right ventricular ischemia, followed by worsening right ventricular contractility, followed by further reduction in cardiac output, followed by more severe hypotension, followed by cardiovascular collapse.

Septic shock caused by postoperative pneumonia is incorrect. The client is postoperative, but the deterioration is abrupt and occurs in the setting of confirmed large pulmonary emboli and right ventricular strain. The clear breath sounds and absence of pneumonia on the earlier radiograph also make septic shock from pulmonary infection less likely.

Cardiogenic shock caused by left ventricular infarction is incorrect. Troponin is mildly elevated, but the imaging demonstrates right ventricular enlargement associated with significant pulmonary embolic obstruction. The clinical pattern is better explained by acute right ventricular pressure overload than primary left ventricular infarction. The elevated troponin can mislead the candidate. However, troponin identifies myocardial injury, not its cause. In massive pulmonary embolism, acute right ventricular strain can produce myocardial injury and troponin elevation. The entire clinical picture must be interpreted together.

Acute fluid overload in the alveoli is incorrect. Breath sounds remain clear. The principal problem is pulmonary vascular obstruction and reduced forward cardiac output rather than alveolar pulmonary edema.

Progressive metabolic alkalosis is incorrect. The client's acid-base status is not the immediate life-threatening problem. The profound hypotension and altered mental status indicate systemic hypoperfusion.`
  },

  // ── LAYER 4: Take Action — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'Place the nursing actions in the order they should be performed.',
    options: [
      'Prepare prescribed anticoagulation and emergency reperfusion therapy.',
      'Reassess hemodynamic, respiratory, and neurologic response to treatment.',
      'Maintain high-concentration supplemental oxygen and continuous monitoring.',
      'Establish or confirm reliable large-bore IV access.',
      'Notify and mobilize the appropriate emergency response and specialty teams.',
      'Prepare emergency airway and resuscitation equipment.'
    ],
    correctAnswer: 'Maintain high-concentration supplemental oxygen and continuous monitoring.|Notify and mobilize the appropriate emergency response and specialty teams.|Establish or confirm reliable large-bore IV access.|Prepare emergency airway and resuscitation equipment.|Prepare prescribed anticoagulation and emergency reperfusion therapy.|Reassess hemodynamic, respiratory, and neurologic response to treatment.',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

A client with pulmonary embolism and hemodynamic instability can deteriorate into cardiac arrest rapidly. The nurse's actions must simultaneously support oxygenation, circulation, emergency team activation, vascular access, airway preparedness, and definitive treatment of the pulmonary vascular obstruction.

First: Maintain high-concentration supplemental oxygen and continuous monitoring. The client is severely hypoxemic and unstable. Oxygen therapy should be maintained while continuous cardiac rhythm, blood pressure, and oxygen saturation monitoring continue. The nurse should not interrupt existing respiratory support while arranging definitive treatment.

Second: Notify and mobilize the appropriate emergency response and specialty teams. Massive or high-risk pulmonary embolism with hypotension requires immediate interdisciplinary management. The nurse should rapidly mobilize the provider, rapid response or resuscitation team, respiratory therapy, and other specialists according to institutional protocol. This is not a situation for routine notification followed by waiting for a response.

Third: Establish or confirm reliable large-bore IV access. Reliable vascular access is necessary for emergency medications, anticoagulation, vasopressor therapy if prescribed, fluid administration when appropriate, and reperfusion-related medications. The nurse should ensure access is functioning before the client's circulation deteriorates further.

Fourth: Prepare emergency airway and resuscitation equipment. The client is hypoxemic, confused, and severely hypotensive. Cardiopulmonary collapse is possible. Airway and resuscitation equipment should therefore be immediately available. However, airway management in severe right ventricular failure requires careful coordination because positive-pressure ventilation and sedative medications can further impair venous return and hemodynamics. The nurse's role is to anticipate deterioration and prepare the team rather than wait for respiratory arrest.

Fifth: Prepare prescribed anticoagulation and emergency reperfusion therapy. Anticoagulation prevents propagation of existing thrombus and formation of additional thrombi. However, anticoagulation does not rapidly dissolve an existing life-threatening obstruction. A client with pulmonary embolism and persistent hypotension may require urgent reperfusion therapy according to clinical assessment, bleeding risk, and provider determination. Possible approaches include systemic thrombolysis or catheter-based or surgical intervention. The nurse prepares the prescribed treatment while assessing for contraindications and bleeding risk.

Sixth: Reassess hemodynamic, respiratory, and neurologic response to treatment. Following intervention, the nurse evaluates blood pressure, heart rate, oxygen saturation, respiratory effort, level of consciousness, peripheral perfusion, cardiac rhythm, and evidence of bleeding. The client's condition can change within minutes. Reassessment is therefore continuous.

Candidates may want to administer the definitive medication before preparing for resuscitation. However, this client is already near cardiovascular collapse. The team must simultaneously prepare for both treatment and sudden deterioration.`
  },

  // ── LAYER 5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'How many milliliters of heparin should the nurse prepare for the IV bolus? Round to the nearest tenth if necessary. Enter the number only.',
    options: [],
    correctAnswer: '6.6',
    difficulty: 'medium',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This is a weight-based medication calculation. The nurse must first determine the prescribed number of units based on the client's weight, then convert those units into milliliters using the available concentration.

The prescribed dose is 80 units/kg. The client weighs 82 kg.

Multiply: 80 units × 82 kg = 6,560 units.

The available concentration is 1,000 units/mL.

Now determine the required volume: 6,560 units ÷ 1,000 units/mL = 6.56 mL.

Rounded to the nearest tenth: 6.6 mL.

There are two steps. First determine how many units the client needs. Then convert those units into milliliters using the available concentration. Do not divide the client's weight directly by the medication concentration.`
  },

  // ── LAYER 6: Evaluate Outcomes — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings provide the strongest evidence that treatment has improved systemic perfusion and cardiopulmonary stability?',
    options: [
      'A. Blood pressure 112/72 mmHg',
      'B. Heart rate 94 per minute',
      'C. Client is awake and answers questions appropriately',
      'D. Urine output 42 mL per hour',
      'E. Lactate decreased from 4.9 to 1.9 mmol/L',
      'F. Oxygen saturation 95% on prescribed supplemental oxygen'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Successful treatment of a hemodynamically significant pulmonary embolism should produce improvement in both pulmonary oxygenation and systemic circulation. The nurse should not use oxygen saturation alone to determine whether the client has recovered from obstructive shock. The client previously had impaired right ventricular output, severe hypotension, altered mental status, hypoxemia, and evidence of systemic hypoperfusion. Effective treatment should therefore improve multiple organ systems.

A. Blood pressure 112/72 mmHg — The client's blood pressure has improved substantially from 78/46 mmHg. This suggests restoration of effective systemic cardiac output. In obstructive shock from pulmonary embolism, blood pressure falls because right ventricular output decreases, which reduces left ventricular filling and systemic cardiac output. Improved blood pressure suggests that the circulatory obstruction and right ventricular performance have improved sufficiently to restore systemic perfusion.

B. Heart rate 94 per minute — The heart rate has decreased from 138 to 94 per minute. Earlier tachycardia represented compensation for hypoxemia and reduced cardiac output. As oxygenation and circulatory function improve, sympathetic stimulation decreases and the heart rate moves toward the expected range. A normalized heart rate alone would not prove recovery, but it strongly supports improvement when combined with the other findings.

C. Client is awake and answers questions appropriately — Improved mental status suggests restoration of cerebral perfusion and oxygen delivery. During deterioration, the client became restless and confused. Those findings reflected inadequate cerebral oxygenation, reduced perfusion, or both. The return of appropriate responsiveness is therefore a meaningful outcome.

D. Urine output 42 mL per hour — Urine output provides important information about renal perfusion. During shock, reduced cardiac output causes renal blood flow to decrease. When effective circulating perfusion improves, urine production generally increases. A urine output of 42 mL per hour in this adult supports adequate renal perfusion when interpreted with the improving blood pressure and mental status.

E. Lactate decreased from 4.9 to 1.9 mmol/L — This is one of the strongest indicators of improving tissue perfusion. During shock, inadequate oxygen delivery forces tissues toward increased anaerobic metabolism, contributing to lactate accumulation. A significant downward lactate trend following treatment suggests improved oxygen delivery and reduced systemic tissue hypoperfusion. The trend is more informative than a single isolated lactate value.

F. Oxygen saturation 95% on prescribed supplemental oxygen — Improved oxygen saturation indicates better arterial oxygenation following treatment. The client's oxygen saturation was previously 88% despite supplemental oxygen during deterioration. Improvement to 95% supports better pulmonary gas exchange. However, the candidate should recognize that oxygen saturation does not independently prove resolution of obstructive shock. The finding becomes powerful because blood pressure, mental status, urine output, heart rate, and lactate are also improving.

Evaluate both sides of the problem. Pulmonary embolism caused impaired oxygenation — therefore, oxygen saturation should improve. Pulmonary embolism also caused right ventricular failure and obstructive shock — therefore, systemic perfusion should improve. Look for improved blood pressure, lower compensatory heart rate, improved mental status, adequate urine output, falling lactate, and improved oxygenation. When these findings improve together, treatment is working.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Postoperative Client Who Suddenly Cannot Catch Her Breath',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 57-year-old client is recovering on the orthopedic unit 2 days after open reduction and internal fixation of a right femoral fracture sustained in a motor vehicle collision.

The client's medical history includes obesity, hypertension, and varicose veins. The client reports smoking approximately one pack of cigarettes daily for 25 years.

Before surgery, the client was placed in skeletal traction for approximately 18 hours.

Postoperatively, the client has remained mostly in bed because of pain and reports that walking with physical therapy has been difficult.

Sequential compression devices were prescribed for the unaffected leg. The nurse notes during morning care that the device was removed several hours earlier because the client complained that it was uncomfortable.

The client has been receiving prescribed venous thromboembolism prophylaxis.

At 1015, the client suddenly activates the call light.

When the nurse enters the room, the client is sitting upright, gripping the side rails, and breathing rapidly.

The client states, "I can't get enough air. Something is very wrong."`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Pulmonary Embolism / Acute Right Ventricular Strain ===');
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
