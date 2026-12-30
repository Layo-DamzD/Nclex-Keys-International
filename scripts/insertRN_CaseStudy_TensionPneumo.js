/**
 * Insert RN Case Study: Tension Pneumothorax / Obstructive Shock
 * 
 * 6-Layer NGN Case Study with SATA, Matrix (2-col), Cloze Dropdown, Drag-Drop, Bow-Tie.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_TensionPneumo.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_TensionPneumo.js --apply       # insert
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
    content: `A 29-year-old client is brought to the emergency department after a high-speed motorcycle collision.

Emergency medical services report that the client was thrown approximately 6 meters from the motorcycle and landed against a roadside barrier.

The client was wearing a helmet and remained conscious at the scene.

A cervical collar is in place.

On arrival, the client is restless and repeatedly states, "My chest hurts when I breathe."

The trauma nurse begins the primary assessment.`,
    versions: [{ label: 'Client Scenario', content: '' }]
  },
  {
    sectionId: 'layer1-findings',
    title: 'Initial Vital Signs and Assessment',
    content: `High-speed motorcycle collision with blunt trauma to the right chest

Increasing shortness of breath

Right-sided chest pain

Respiratory rate: 30/min
Heart rate: 116/min
Blood pressure: 118/76 mmHg
SpO2: 90% on room air

Reduced movement of the right side of the chest
Markedly diminished breath sounds over the right lung
Right-sided hyperresonance to percussion
Client is restless`,
    versions: [{ label: 'Initial Vital Signs and Assessment', content: '' }]
  },
  {
    sectionId: 'layer2-reassessment',
    title: 'Ten-Minute Reassessment',
    content: `Supplemental oxygen is administered.

Two large-bore IV catheters are established.

The trauma team continues the primary survey.

Ten minutes later, the nurse reassesses the client.

Nurses' Notes:
The client is more anxious and states that breathing has become much harder.
The right side of the chest demonstrates minimal movement.
Breath sounds are now absent over the right lung.
The left lung remains clear.

Current Vital Signs:
Temperature: 36.8°C
Heart rate: 128/min
Respiratory rate: 36/min
Blood pressure: 96/62 mmHg
SpO2: 88% despite supplemental oxygen`,
    versions: [{ label: 'Ten-Minute Reassessment', content: '' }]
  },
  {
    sectionId: 'layer3-tension',
    title: 'Tension Pneumothorax Develops',
    content: `Five minutes later, the client suddenly becomes confused.

The nurse notes pronounced jugular venous distention.

The trachea appears displaced toward the left.

Right-sided breath sounds remain absent.

Vital Signs:
Heart rate: 142/min
Respiratory rate: 38/min and labored
Blood pressure: 74/42 mmHg
SpO2: 82% despite supplemental oxygen

Skin is cool and clammy.`,
    versions: [{ label: 'Tension Pneumothorax Develops', content: '' }]
  },
  {
    sectionId: 'layer4-treatment',
    title: 'Emergency Decompression',
    content: `The trauma provider is at the bedside and confirms that the client requires immediate emergency decompression.

The client is becoming increasingly difficult to arouse.`,
    versions: [{ label: 'Emergency Decompression', content: '' }]
  },
  {
    sectionId: 'layer5-chesttube',
    title: 'Chest Tube Placement and Air Leak Assessment',
    content: `Emergency decompression is performed.

A right-sided chest tube is subsequently inserted and connected to a water-seal drainage system with prescribed suction.

Twenty minutes later, the nurse notices continuous bubbling in the water-seal chamber.

The client is more alert.
SpO2 is 94% on supplemental oxygen.
Blood pressure is 102/66 mmHg.

The nurse checks the chest tube dressing and tubing.`,
    versions: [{ label: 'Chest Tube Placement and Air Leak Assessment', content: '' }]
  },
  {
    sectionId: 'layer6-reassessment',
    title: 'One-Hour Post-Treatment Reassessment',
    content: `The drainage-system connection is secured.

No further continuous bubbling is observed.

One hour after emergency decompression and chest tube placement, the nurse reassesses the client.

Nurses' Notes:
The client is awake, oriented, and states that breathing is significantly easier.
Right-sided chest expansion has improved.
Breath sounds are now audible over the right lung, although slightly diminished compared with the left.
Skin is warm and dry.

Vital Signs:
Heart rate: 92/min
Respiratory rate: 20/min
Blood pressure: 116/74 mmHg
SpO2: 96% on prescribed oxygen`,
    versions: [{ label: 'One-Hour Post-Treatment Reassessment', content: '' }]
  }
];

// ── All section IDs (every question sees all tabs) ──
const ALL_SECTION_IDS = [
  'layer1-scenario',
  'layer1-findings',
  'layer2-reassessment',
  'layer3-tension',
  'layer4-treatment',
  'layer5-chesttube',
  'layer6-reassessment'
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up because they suggest a potentially life-threatening pleural injury?',
    options: [
      'A. Markedly diminished right-sided breath sounds',
      'B. Hyperresonance over the right chest',
      'C. Reduced right-sided chest expansion',
      'D. SpO2 90% on room air',
      'E. Increasing dyspnea and restlessness',
      'F. Heart rate 116/min'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Following blunt chest trauma, the nurse must rapidly identify injuries that interfere with ventilation or circulation. This client's findings strongly suggest air accumulating in the right pleural space. Normally, the pleural space maintains negative pressure that helps keep the lung expanded. If air enters this space, the negative pressure is lost and the affected lung begins to collapse. At this stage, the client has findings compatible with a significant traumatic pneumothorax. The critical question is whether pressure will continue increasing and convert the injury into a tension pneumothorax. The nurse should therefore recognize the early pattern before hypotension and cardiovascular collapse occur.

A. Markedly Diminished Right-Sided Breath Sounds — A significant reduction in unilateral breath sounds suggests decreased ventilation of that lung. In pneumothorax, air accumulates between the visceral and parietal pleura. As the pleural air collection increases, the lung recoils inward and becomes partially or completely collapsed. Less air enters the affected lung during inspiration. Therefore, breath sounds become diminished or absent. Unilateral loss of breath sounds following chest trauma is a major finding requiring immediate investigation.

B. Hyperresonance Over the Right Chest — Hyperresonance indicates increased air beneath the area being percussed. In a pneumothorax, air accumulates in the pleural space and can produce a more resonant percussion note. This contrasts with conditions involving fluid or dense tissue, which are more likely to produce dullness. The combination of unilateral diminished breath sounds and hyperresonance strongly supports pleural air accumulation.

C. Reduced Right-Sided Chest Expansion — The affected lung cannot expand normally when pleural pressure rises. Reduced movement of one side of the chest therefore supports significant unilateral pulmonary compromise. The nurse should compare both sides rather than simply observing whether the client is breathing.

D. SpO2 90% on Room Air — The client's oxygen saturation is below the expected range and indicates impaired oxygenation. Loss of effective ventilation in part of the right lung reduces the surface area available for gas exchange and contributes to ventilation-perfusion mismatch. In a trauma client, deteriorating oxygenation must be treated promptly while the underlying cause is addressed.

E. Increasing Dyspnea and Restlessness — Increasing dyspnea indicates worsening respiratory compromise. Restlessness may be an early manifestation of hypoxemia. It can also reflect sympathetic activation associated with pain and physiologic stress. The nurse should never automatically attribute new restlessness in an unstable trauma client to anxiety.

F. Heart Rate 116/min — Tachycardia is nonspecific but important in context. It can reflect hypoxemia, pain, sympathetic activation, early circulatory compromise, or occult hemorrhage. Because trauma clients may have several simultaneous injuries, tachycardia should be interpreted with the complete assessment.

Start with the mechanism: blunt chest trauma → air enters the pleural space → negative intrapleural pressure is lost → affected lung begins to collapse → unilateral chest expansion decreases → breath sounds diminish → hyperresonance develops → oxygenation begins to deteriorate. At this point, the nurse should be highly concerned about traumatic pneumothorax and watch closely for progression.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it supports Worsening Pleural Pressure and Respiratory Compromise or Does Not Specifically Support Progression.',
    matrixColumns: [
      'Supports Progression',
      'Does Not Specifically Support Progression'
    ],
    matrixRows: [
      { rowText: 'Absent right-sided breath sounds', rowLabel: 'Absent right-sided breath sounds', correctColumns: [0] },
      { rowText: 'Respiratory rate 36/min', rowLabel: 'Respiratory rate 36/min', correctColumns: [0] },
      { rowText: 'SpO2 88% despite oxygen', rowLabel: 'SpO2 88% despite oxygen', correctColumns: [0] },
      { rowText: 'Blood pressure decreased to 96/62 mmHg', rowLabel: 'Blood pressure decreased to 96/62 mmHg', correctColumns: [0] },
      { rowText: 'Heart rate 128/min', rowLabel: 'Heart rate 128/min', correctColumns: [0] },
      { rowText: 'Increasing anxiety and dyspnea', rowLabel: 'Increasing anxiety and dyspnea', correctColumns: [0] },
      { rowText: 'Left lung remains clear', rowLabel: 'Left lung remains clear', correctColumns: [1] },
      { rowText: 'Temperature 36.8°C', rowLabel: 'Temperature 36.8°C', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The important feature of this layer is the trend. The client initially had diminished right-sided breath sounds, moderate hypoxemia, and preserved blood pressure. Now breath sounds are completely absent on the right, oxygenation is worsening despite oxygen, tachypnea and tachycardia have intensified, and blood pressure is beginning to fall. This suggests that pleural pressure is increasing. The process may be evolving from a simple pneumothorax into a tension physiology.

Absent Right-Sided Breath Sounds — This represents progression from the earlier finding of merely diminished breath sounds. The affected lung is now contributing even less to ventilation.

Respiratory Rate 36/min — The client is attempting to compensate for impaired gas exchange by increasing respiratory rate. Persistent severe tachypnea also increases respiratory muscle workload and cannot be maintained indefinitely.

SpO2 88% Despite Oxygen — This is more concerning than the earlier oxygen saturation of 90% on room air. The client now receives supplemental oxygen yet has worse saturation. The trajectory indicates worsening gas exchange.

Blood Pressure 96/62 mmHg — This is a critical evolving clue. Increasing intrathoracic pressure can begin interfering with venous return to the heart. As venous return decreases, preload and cardiac output decline. The falling blood pressure therefore raises concern that the pleural problem is beginning to affect circulation, not merely ventilation.

Heart Rate 128/min — The increasing heart rate reflects worsening physiologic stress and may represent compensation for falling cardiac output.

Increasing Anxiety and Dyspnea — These symptoms correlate with worsening hypoxemia and respiratory compromise.

Left Lung Remains Clear — This helps localize the primary pleural abnormality to the right side but does not independently demonstrate increasing pressure.

Temperature 36.8°C — The temperature does not explain the acute deterioration and does not support tension physiology.

Compare the two assessments. Earlier: diminished breath sounds, SpO2 90%, BP 118/76. Now: absent breath sounds, SpO2 88% despite oxygen, BP 96/62. The problem is progressing.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's deterioration most strongly indicates {{blank1}} and the severe hypotension is primarily caused by {{blank2}}",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'tension pneumothorax',
          'massive hemothorax',
          'acute pulmonary edema'
        ],
        optionsText: '',
        correctAnswer: 'tension pneumothorax'
      },
      {
        key: 'blank2',
        options: [
          'impaired venous return and reduced cardiac output',
          'excessive left ventricular preload',
          'acute systemic vasodilation'
        ],
        optionsText: '',
        correctAnswer: 'impaired venous return and reduced cardiac output'
      }
    ],
    correctAnswer: {
      blank1: 'tension pneumothorax',
      blank2: 'impaired venous return and reduced cardiac output'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The client has now developed the classic physiologic progression of tension pneumothorax. A tension pneumothorax occurs when air enters the pleural space but cannot escape effectively. With each breath, additional air becomes trapped. Intrapleural pressure rises progressively. Initially, the affected lung collapses. As pressure continues increasing, mediastinal structures are displaced. The increasing intrathoracic pressure then compresses the great veins and interferes with venous return to the heart. Cardiac preload falls. Cardiac output decreases. Profound hypotension develops. Therefore, tension pneumothorax is both a respiratory emergency and an obstructive shock state.

The strongest cues are: blunt chest trauma, absent unilateral breath sounds, hyperresonance documented earlier, progressive respiratory distress, severe hypoxemia, tracheal displacement away from the affected side, jugular venous distention, profound hypotension, tachycardia, and altered mental status. The nurse should recognize this pattern immediately. Treatment must not be delayed for routine imaging when the client is hemodynamically unstable and tension pneumothorax is strongly suspected.

Massive hemothorax can also produce unilateral absent or diminished breath sounds, respiratory distress, tachycardia, and hypotension. It is therefore an important competing diagnosis in trauma. However, the earlier hyperresonance supports air rather than a large volume of blood in the pleural space. Hemothorax is more likely to produce dullness to percussion. Jugular venous distention and tracheal displacement in this context also strengthen the case for tension physiology. This is the closest distractor.

Acute pulmonary edema would more commonly produce bilateral crackles and diffuse pulmonary findings rather than unilateral absent breath sounds and hyperresonance after blunt chest trauma.

The severe hypotension is caused by impaired venous return and reduced cardiac output. Increasing intrathoracic pressure compresses the vena cava and other mediastinal structures. Less venous blood returns to the right atrium. Preload decreases. Right ventricular filling falls. Less blood subsequently reaches the left ventricle. Systemic cardiac output drops. This explains the client's severe hypotension, cool clammy skin, and altered mental status. The problem is not excessive preload — cardiac filling is reduced. Systemic vasodilation is characteristic of distributive shock states such as septic or anaphylactic shock, whereas the mechanism here is mechanical obstruction to circulation.

Do not stop at "collapsed lung." Follow the cardiovascular consequences: trapped pleural air → rising intrathoracic pressure → lung collapse → mediastinal displacement → compression of venous return → decreased preload → decreased cardiac output → obstructive shock. That is why the falling blood pressure is such an important clue.`
  },

  // ── LAYER 4: Generate Solutions — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'Place the actions in the order they should occur.',
    options: [
      'B. Continue high-concentration supplemental oxygen and cardiopulmonary monitoring.',
      'E. Ensure emergency airway and resuscitation equipment is immediately available.',
      'C. Assist with immediate emergency pleural decompression as prescribed.',
      'F. Confirm that reliable IV access remains patent.',
      'A. Prepare for definitive chest tube placement after emergency decompression.',
      'D. Reassess breath sounds, oxygenation, blood pressure, and mental status.'
    ],
    correctAnswer: 'B. Continue high-concentration supplemental oxygen and cardiopulmonary monitoring.|E. Ensure emergency airway and resuscitation equipment is immediately available.|C. Assist with immediate emergency pleural decompression as prescribed.|F. Confirm that reliable IV access remains patent.|A. Prepare for definitive chest tube placement after emergency decompression.|D. Reassess breath sounds, oxygenation, blood pressure, and mental status.',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Tension pneumothorax is treated by rapidly relieving the trapped pleural pressure. The definitive principle is decompression. Oxygen and monitoring are essential supportive measures, but neither can remove the mechanical obstruction causing the client's shock.

First — Continue Oxygen and Monitoring: The client is profoundly hypoxemic. Existing oxygen therapy should be maintained while continuous cardiac and oxygen saturation monitoring continue. Supportive therapy occurs simultaneously with preparation for decompression.

Second — Ensure Emergency Airway and Resuscitation Equipment Is Available: The client is severely hypoxemic, hypotensive, and increasingly difficult to arouse. Cardiorespiratory arrest can occur rapidly. The team should therefore be prepared for immediate airway and resuscitative support. This preparation must not delay pleural decompression.

Third — Assist With Immediate Pleural Decompression: This addresses the underlying life-threatening mechanism. Trapped pleural pressure must be released. Once the pressure is relieved, venous return can improve and the compressed lung may begin to re-expand depending on the injury and subsequent chest drainage. The key NCLEX principle is that an unstable client with classic tension pneumothorax findings should not wait for routine diagnostic imaging before emergency treatment.

Fourth — Confirm IV Patency: Reliable IV access is important because the client may require medications, blood products if associated hemorrhage exists, or other resuscitative therapy. The client already has large-bore access, so the nurse confirms that it remains functional rather than delaying decompression to establish unnecessary additional access.

Fifth — Prepare for Definitive Chest Tube Placement: Emergency decompression is generally a temporizing lifesaving intervention. Definitive pleural drainage is subsequently required to continuously evacuate pleural air and allow lung re-expansion. The nurse should prepare the appropriate equipment and assist the provider.

Sixth — Reassess: Treatment is not complete merely because decompression has occurred. The nurse immediately reassesses breath sounds, chest expansion, respiratory effort, SpO2, heart rate, blood pressure, mental status, and skin perfusion. If the client's condition does not improve, the nurse must consider persistent tension, tube malfunction, hemorrhage, additional thoracic injury, or another simultaneous cause of shock.

Do not let supportive treatment delay definitive treatment. Oxygen supports the client. Decompression fixes the immediate mechanical problem. Chest drainage provides ongoing definitive pleural management.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 most likely problem, 2 actions the nurse should take, 2 parameters the nurse should monitor',
    bowtieCondition: [
      'Air leak within the chest drainage system',
      'Expected tidaling during normal respiration',
      'Acute pulmonary edema',
      'Complete resolution of the pneumothorax'
    ],
    bowtieActions: [
      'Assess the drainage tubing, connections, and insertion site for the source of an air leak',
      'Increase wall suction until bubbling disappears',
      'Ensure all drainage-system connections are secure',
      "Clamp the chest tube near the client's chest and leave it clamped",
      'Milk the chest tube vigorously toward the drainage chamber',
      'Disconnect the drainage system from the client to test airflow'
    ],
    bowtieParameters: [
      'Respiratory status and bilateral breath sounds',
      'Oxygen saturation and signs of recurrent respiratory distress',
      'Serum sodium concentration',
      'Bowel sounds',
      'Pupillary accommodation',
      'Urine ketones'
    ],
    correctAnswer: { condition: 0, actions: [0, 2], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The water-seal chamber allows air to leave the pleural space while helping prevent atmospheric air from returning to the client. Intermittent bubbling may occur when pleural air is being evacuated, particularly with coughing or expiration depending on the system and clinical situation. However, continuous bubbling in the water-seal chamber suggests an ongoing air leak. The leak may originate from the client, the insertion site, the tubing, a loose connection, or another part of the drainage system. The nurse should systematically assess the system and the client.

Air leak within the chest drainage system is the most likely problem. Continuous bubbling is not the same as normal tidaling. Tidaling refers to fluctuation of the fluid level with respiration. Continuous bubbling suggests that air is continuously entering the system. The nurse must determine whether the source is within the drainage apparatus or represents a continuing leak from the client's pleural space. Expected tidaling is the closest distractor because both tidaling and bubbling occur in the water-seal chamber, making this an important distinction. Tidaling means movement of the water level with respiration, whereas continuous bubbling suggests an air leak.

Assess the drainage tubing, connections, and insertion site for the source of an air leak — The nurse begins by inspecting the entire system. Look for loose connections, cracked tubing, disconnections, kinks, problems at the insertion site, and changes in the dressing. The client should also be assessed simultaneously because recurrent dyspnea or deterioration could indicate ineffective pleural drainage or recurrent pneumothorax.

Ensure all drainage-system connections are secure — A loose connection can allow atmospheric air to enter the drainage system and produce continuous bubbling. All connections should remain secure according to the device and institutional protocol.

Increasing wall suction does not correct an air leak. Excessive suction may also be inappropriate. The nurse should identify the source of bubbling rather than attempting to eliminate the visual sign by increasing suction.

Prolonged clamping of a functioning chest tube in a client who still has an air leak can trap air inside the pleural space. In a susceptible client, this could recreate tension physiology. Chest tubes should not be routinely clamped and left clamped unless there is a specific indication and appropriate clinical direction.

Routine aggressive milking can create excessive negative intrathoracic pressure and is generally avoided unless specifically indicated by policy or prescription. It does not address the suspected air leak.

Intentional disconnection exposes the system to atmospheric air and can create additional risk. The nurse should maintain a closed system whenever possible.

Respiratory status and bilateral breath sounds — The nurse must determine whether pleural drainage remains effective. Changes in respiratory rate, work of breathing, chest expansion, or breath sounds may indicate recurrent or worsening pneumothorax.

Oxygen saturation and signs of recurrent respiratory distress — A falling oxygen saturation or renewed dyspnea may indicate deterioration in pulmonary function. The drainage-system finding must always be interpreted together with the client's condition.

Serum sodium, bowel sounds, pupillary accommodation, and urine ketones do not evaluate the effectiveness of pleural drainage.`
  },

  // ── LAYER 6: Evaluate Outcomes — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it demonstrates Effective Treatment or Requires Continued Concern.',
    matrixColumns: [
      'Effective Treatment',
      'Requires Continued Concern'
    ],
    matrixRows: [
      { rowText: 'Blood pressure increased to 116/74 mmHg', rowLabel: 'Blood pressure increased to 116/74 mmHg', correctColumns: [0] },
      { rowText: 'Heart rate decreased to 92/min', rowLabel: 'Heart rate decreased to 92/min', correctColumns: [0] },
      { rowText: 'SpO2 increased to 96%', rowLabel: 'SpO2 increased to 96%', correctColumns: [0] },
      { rowText: 'Client is awake and oriented', rowLabel: 'Client is awake and oriented', correctColumns: [0] },
      { rowText: 'Right-sided breath sounds are now audible', rowLabel: 'Right-sided breath sounds are now audible', correctColumns: [0] },
      { rowText: 'Right-sided breath sounds remain slightly diminished compared with the left', rowLabel: 'Right-sided breath sounds remain slightly diminished compared with the left', correctColumns: [1] },
      { rowText: 'Respiratory rate decreased to 20/min', rowLabel: 'Respiratory rate decreased to 20/min', correctColumns: [0] },
      { rowText: 'Client reports substantially easier breathing', rowLabel: 'Client reports substantially easier breathing', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Successful treatment of tension pneumothorax should improve both respiratory function and circulation. This is because tension pneumothorax produces two simultaneous physiologic problems. First, the affected lung is compressed, impairing ventilation and oxygenation. Second, excessive intrathoracic pressure decreases venous return, reducing cardiac output and causing obstructive shock. Therefore, effective decompression should produce improvement in oxygenation, breath sounds, respiratory effort, blood pressure, heart rate, mental status, and peripheral perfusion. The nurse should evaluate all of these rather than relying on a single measurement.

Blood Pressure 116/74 mmHg — This represents major improvement from the client's lowest blood pressure of 74/42 mmHg. Relieving pleural pressure decreases compression of the great veins. Venous return improves. Cardiac preload improves. Cardiac output increases. Therefore, restoration of blood pressure provides strong evidence that the obstructive component of shock has improved.

Heart Rate 92/min — The client previously had severe compensatory tachycardia. As oxygenation and cardiac output improve, sympathetic stimulation decreases. The heart rate returning toward the expected range supports stabilization.

SpO2 96% — Improved oxygen saturation indicates improved gas exchange following lung re-expansion and pleural decompression. This should be interpreted alongside improved respiratory effort and breath sounds.

Awake and Oriented — Improved mental status suggests restoration of cerebral oxygen delivery and perfusion. Earlier confusion occurred during profound hypoxemia and hypotension. Neurologic recovery therefore provides meaningful evidence that treatment has been effective.

Right-Sided Breath Sounds Are Audible — The return of breath sounds suggests that ventilation of the affected lung has improved. This is expected after trapped pleural air is relieved and the lung begins re-expanding.

Respiratory Rate 20/min — The respiratory rate has decreased from 38/min to 20/min. When combined with improved oxygen saturation, improved mental status, and easier breathing, this represents decreased respiratory distress rather than fatigue. Context is critical. A falling respiratory rate accompanied by somnolence, hypoxemia, and shallow respirations would be dangerous. A falling respiratory rate accompanied by improved oxygenation and alertness indicates improvement.

Client Reports Easier Breathing — Subjective improvement supports the objective findings. The client's experience should not replace objective assessment, but it contributes to the overall picture of recovery.

Right-Sided Breath Sounds Remain Slightly Diminished — This finding requires continued assessment. The lung may not yet be completely re-expanded. Residual pleural air may remain. The chest tube may still be evacuating air. Additional thoracic injuries may also contribute. Slightly diminished breath sounds do not mean treatment failed because nearly every other parameter has improved substantially. However, the finding should not simply be ignored. The nurse should continue assessing respiratory status, chest tube function, drainage-system integrity, and ordered imaging.

Compare the client before and after decompression. Before: BP 74/42, HR 142, RR 38, SpO2 82%, confused, absent right breath sounds. After: BP 116/74, HR 92, RR 20, SpO2 96%, awake and oriented, right breath sounds present. This is clear improvement. But improvement does not eliminate the need for continued surveillance.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Trauma Client Whose Blood Pressure Suddenly Falls',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 29-year-old client is brought to the emergency department after a high-speed motorcycle collision.

Emergency medical services report that the client was thrown approximately 6 meters from the motorcycle and landed against a roadside barrier.

The client was wearing a helmet and remained conscious at the scene.

A cervical collar is in place.

On arrival, the client is restless and repeatedly states, "My chest hurts when I breathe."

The trauma nurse begins the primary assessment.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Tension Pneumothorax / Obstructive Shock ===');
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
