/**
 * Insert RN Case Study 41: The Client With Sudden Chest Pain After Forceful Vomiting
 * 
 * Six-Layer Unfolding Case Study — Esophageal Rupture / Boerhaave Syndrome / Septic Shock
 * SATA, Matrix, Cloze Dropdown, SATA, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_EsophagealRupture.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_EsophagealRupture.js --apply       # insert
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
    content: `Medical History
Chronic conditions: Hypertension, GERD
Pulmonary disease: None
Cardiac history: No known coronary artery disease
Recent illness: Repeated vomiting for approximately 6 hours
Recent trauma: Denies
Recent thoracic procedure: Denies
Smoking: Former smoker

Nurses' Notes — 1840
Client appears acutely ill and anxious. Reports sudden severe retrosternal and lower thoracic pain beginning immediately after forceful vomiting. Pain radiates toward the back and worsens with deep inspiration and swallowing. Client reports increasing dyspnea.

Vital Signs — 1840
T: 37.3°C | HR: 118/min | RR: 28/min | BP: 108/66 mmHg | SpO2: 91% RA

Respiratory Assessment — 1840
Respiratory effort: Increased
Breath sounds: Present bilaterally
Chest expansion: Symmetric
Neck: Mild swelling
Palpation: Fine crackling sensation over lower neck/upper chest
Stridor: Absent
Wheezing: Absent
Mental status: Alert, anxious`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `Nurses' Notes — 1855
Client continues to report severe chest pain and painful swallowing. Neck crepitus is more apparent. Client states, "It feels like the pain is deep inside my chest."

Vital Signs — 1840 and 1855
1840 — T: 37.3°C | HR: 118/min | RR: 28/min | BP: 108/66 mmHg | SpO2: 91% RA
1855 — T: 37.6°C | HR: 124/min | RR: 30/min | BP: 102/62 mmHg | SpO2: 93% on O2

Respiratory Assessment — 1855
Breath sounds: Bilateral
Neck/chest crepitus: Increased
Respiratory effort: Increased
Cough: Minimal
Secretions: Minimal

Laboratory Results — 1855
WBC: 14,600/mm³
Hemoglobin: 13.8 g/dL
Platelets: 241,000/mm³
Lactate: 2.3 mmol/L

Chest X-Ray — 1855
Air is visible outlining mediastinal structures.
Subcutaneous emphysema is present in the lower neck.
Small left pleural effusion is suspected.
No large tension pneumothorax is identified.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `CT Chest — 1910
Mediastinal air: Extensive
Esophagus: Distal wall defect suspected
Periesophageal tissue: Fluid and inflammatory changes present
Left pleural space: Small fluid collection
Pneumothorax: No tension physiology
Pulmonary arteries: No central pulmonary embolus`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `Provider Orders — 1915
1915 — Keep client strict NPO
1915 — Supplemental oxygen; titrate as prescribed
1915 — Establish large-bore IV access
1915 — Begin prescribed IV fluid resuscitation
1915 — Obtain ordered blood cultures
1915 — Administer prescribed broad-spectrum IV antimicrobial therapy
1915 — Urgent thoracic/GI surgical consultation
1915 — Continuous cardiac and SpO2 monitoring
1915 — Frequent hemodynamic and respiratory reassessment`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `Nurses' Notes — 1955
Client becomes restless and confused. Skin is cool and mottled. Dyspnea has increased despite supplemental oxygen. Urine output during the last hour is markedly decreased.

Vital Signs — 1955
T: 38.9°C | HR: 136/min | RR: 34/min | BP: 82/48 mmHg | SpO2: 88% despite O2

Laboratory Results — 1955
WBC: 18,900/mm³ (earlier: 14,600/mm³)
Lactate: 5.1 mmol/L (earlier: 2.3 mmol/L)

Respiratory Assessment — 1955
Respiratory effort: Markedly increased
Breath sounds: Diminished at left base
Mental status: Confused/restless
Skin: Cool, mottled
Peripheral pulses: Weak`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Nurses' Notes — Next Day 0800
Client is awake and follows commands. Hemodynamic status has improved following resuscitation and definitive treatment. Urine output has increased. Client remains NPO as prescribed.

Vital Signs — Next Day 0800
T: 37.8°C | HR: 96/min | BP: 112/68 mmHg | SpO2: 95% on prescribed O2

Laboratory Results — Next Day 0800
Lactate: 1.9 mmol/L (1955: 5.1 mmol/L)
WBC: 15,700/mm³ (1955: 18,900/mm³)

Respiratory Assessment — Next Day 0800
Respiratory effort: Improved
Mental status: Alert
Skin: Warm
Urine output: Improved
Oxygenation: Improved
Chest discomfort: Decreased`,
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
    questionText: 'Which findings require immediate follow-up?',
    options: [
      'A. Sudden severe chest pain after forceful vomiting',
      'B. Pain radiating toward the back',
      'C. Subcutaneous crackling over the neck and upper chest',
      'D. RR 28/min with increasing dyspnea',
      'E. SpO2 91% on room air',
      'F. History of hypertension'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Recognition of findings that raise concern for a serious structural thoracic emergency following forceful vomiting.

This is not simply "chest pain after vomiting." The combination of forceful vomiting, sudden severe thoracic pain, dyspnea, and subcutaneous emphysema raises concern for a serious disruption involving the esophagus and mediastinum.

**Correct:**

A. Sudden severe chest pain after forceful vomiting — The timing is highly significant. Sudden severe retrosternal and lower thoracic pain beginning immediately after forceful vomiting is the cardinal presenting feature of esophageal perforation (Boerhaave syndrome). A sudden structural complication must be considered when the pain onset is temporally linked to the precipitating event. This is not a gradual or vague discomfort — it is an abrupt, severe pain that signals a potential rupture.

B. Pain radiating toward the back — Retrosternal pain that radiates to the back supports a deep thoracic process involving structures posterior to the esophagus and anterior to the spine. Esophageal perforation often produces pain that radiates to the back because the perforation site and subsequent mediastinal inflammation involve the posterior mediastinum. This increases concern when combined with the other findings.

C. Subcutaneous crackling over the neck and upper chest — This is crepitus caused by air within subcutaneous tissue. When the nurse palpates crepitus, the critical question is: where did that air come from? Air is somewhere it should not be. In the context of forceful vomiting and sudden chest pain, subcutaneous emphysema suggests that air has escaped from a hollow viscus (the esophagus) into the mediastinum and tracked superiorly into the neck and chest wall soft tissues. This is a hallmark physical finding of esophageal rupture with pneumomediastinum.

D. RR 28/min with increasing dyspnea — Tachypnea and worsening dyspnea suggest evolving respiratory compromise. The client is breathing rapidly and reporting that breathing is becoming increasingly difficult. This may reflect pain with respiration, mediastinal air compressing or irritating adjacent structures, pleural involvement, or early developing sepsis. Tachypnea with subjective dyspnea requires prompt assessment and support.

E. SpO2 91% on room air — An SpO2 of 91% indicates impaired oxygenation requiring prompt assessment and support. In the context of the other findings, the hypoxemia may reflect several contributing factors: pleural effusion compressing lung tissue, pain-limited ventilation, mediastinal air compromising cardiopulmonary function, or early systemic inflammatory response. Hypoxemia adds urgency to the overall clinical picture.

**Incorrect:**

F. History of hypertension — Hypertension is part of the client's chronic medical history but does not explain the acute deterioration. While hypertension is relevant to the client's overall health profile, it does not contribute to the pattern of sudden severe chest pain, crepitus, dyspnea, and hypoxemia following forceful vomiting. The nurse should not be distracted by chronic conditions that are unrelated to the acute presentation.

**NURSING EXAM KEYS REASONING:** The nurse does not need to wait for imaging or confirmatory testing before recognizing that the clinical picture is concerning. Early recognition of the pattern — forceful vomiting, sudden severe chest pain, subcutaneous emphysema, dyspnea, and hypoxemia — triggers appropriate escalation and diagnostic workup. The cluster matters more than any single finding. When the nurse palpates crepitus, the question should be: where did that air come from? That question leads directly to the correct clinical concern.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When a client presents with multiple concurrent findings that form a recognizable dangerous pattern, the nurse's role is to recognize the pattern and escalate immediately. Delaying action because no single finding is definitive can be fatal in a condition like esophageal rupture, where time to treatment is a major determinant of survival.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'Classify each finding as Supports a Mediastinal/Esophageal Injury Process or Less Supportive of That Hypothesis.',
    matrixColumns: [
      'Supports a Mediastinal/Esophageal Injury Process',
      'Less Supportive of That Hypothesis'
    ],
    matrixRows: [
      { rowText: 'Sudden pain immediately after forceful vomiting', rowLabel: 'Sudden pain immediately after forceful vomiting', correctColumns: [0] },
      { rowText: 'Pneumomediastinum', rowLabel: 'Pneumomediastinum', correctColumns: [0] },
      { rowText: 'Subcutaneous emphysema', rowLabel: 'Subcutaneous emphysema', correctColumns: [0] },
      { rowText: 'Painful swallowing', rowLabel: 'Painful swallowing', correctColumns: [0] },
      { rowText: 'Small left pleural effusion', rowLabel: 'Small left pleural effusion', correctColumns: [0] },
      { rowText: 'Bilateral breath sounds', rowLabel: 'Bilateral breath sounds', correctColumns: [1] },
      { rowText: 'History of hypertension', rowLabel: 'History of hypertension', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Connecting diagnostic findings to the clinical concern for esophageal perforation (Boerhaave syndrome) by analyzing which data support the hypothesis and which do not.

The chest x-ray reveals pneumomediastinum. But pneumomediastinum is a finding — not yet the complete diagnosis. The nurse must connect it to the triggering event and analyze the full clinical picture.

**Correct — Supports a Mediastinal/Esophageal Injury Process:**

Sudden pain immediately after forceful vomiting — The temporal relationship is the most important clinical clue. The onset of severe chest pain immediately following forceful vomiting is the classic presentation of esophageal perforation. The mechanism involves a sudden increase in intraesophageal pressure against a closed glottis during vomiting, causing a full-thickness tear in the esophageal wall. This finding directly supports the hypothesized injury mechanism.

Pneumomediastinum — Air visible outlining mediastinal structures on chest x-ray is a direct radiographic sign that air has entered the mediastinal space. In the context of forceful vomiting and sudden chest pain, pneumomediastinum strongly suggests that air is escaping from a disrupted esophagus into the mediastinum. This is one of the hallmark imaging findings of esophageal rupture.

Subcutaneous emphysema — Air tracked from the mediastinum into the subcutaneous tissues of the neck and upper chest. The presence of crepitus on physical examination and radiographic confirmation of subcutaneous emphysema further support that air is escaping from a hollow viscus and dissecting along tissue planes. This finding is consistent with the pathway: esophageal rupture → mediastinal air → cervical subcutaneous emphysema.

Painful swallowing — Odynophagia is a highly relevant symptom. The client reports painful swallowing, which is consistent with a structural injury to the esophagus. When the esophageal wall is disrupted, swallowing introduces further irritation and pain at the perforation site. This symptom helps distinguish esophageal rupture from other causes of chest pain and pneumomediastinum.

Small left pleural effusion — A left-sided pleural effusion is common in esophageal perforation because the perforation typically occurs in the left posterolateral distal esophagus. Contaminated material from the perforation can leak into the left pleural space, causing a pleural effusion. Even a small effusion is supportive when it appears on the same side as the expected perforation location.

**Correct — Less Supportive of That Hypothesis:**

Bilateral breath sounds — Bilateral breath sounds are a normal finding. While reassuring that there is no large tension pneumothorax, the presence of bilateral breath sounds does not specifically support or refute the diagnosis of esophageal rupture. The nurse might expect unilateral findings if there were a large pleural complication, but the absence of unilateral findings does not make esophageal injury less likely. This is a "negative" finding that is not diagnostically informative in either direction.

History of hypertension — The client's chronic hypertension has no pathophysiologic relationship to esophageal rupture following forceful vomiting. It is a comorbidity that may be relevant to overall cardiovascular risk but does not support the hypothesized mediastinal or esophageal injury. This is an unrelated chronic condition.

**NURSING EXAM KEYS REASONING:** The nurse must analyze the data by connecting the triggering event (forceful vomiting) to the cascade of findings (sudden pain → odynophagia → pneumomediastinum → subcutaneous emphysema → pleural effusion). That combination raises major concern for esophageal perforation following forceful emesis, classically called Boerhaave syndrome. A spontaneous pneumomediastinum can occur without esophageal rupture. However, the forceful vomiting immediately preceding severe pain plus odynophagia and pleural/mediastinal findings makes esophageal injury much more concerning.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The matrix format tests the nurse's ability to classify findings systematically. Each finding must be evaluated in the context of the working hypothesis. The nurse asks: Does this finding support esophageal rupture, argue against it, or provide no useful information? This analytical process is essential for building and refining clinical hypotheses.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's findings are most consistent with {{blank1}}. The most dangerous consequence is {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'esophageal rupture with pneumomediastinum',
          'uncomplicated GERD',
          'isolated acute bronchospasm'
        ],
        optionsText: '',
        correctAnswer: 'esophageal rupture with pneumomediastinum'
      },
      {
        key: 'blank2',
        options: [
          'mediastinal contamination leading to severe infection and sepsis',
          'transient hypertension from pain',
          'isolated upper-airway bronchoconstriction'
        ],
        optionsText: '',
        correctAnswer: 'mediastinal contamination leading to severe infection and sepsis'
      }
    ],
    correctAnswer: {
      blank1: 'esophageal rupture with pneumomediastinum',
      blank2: 'mediastinal contamination leading to severe infection and sepsis'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Identifying esophageal rupture (Boerhaave syndrome) as the diagnosis and understanding that the most dangerous consequence is not the air leak itself but the contamination of the mediastinum with gastrointestinal contents.

An esophageal perforation allows contents from the gastrointestinal tract to escape into the mediastinum. This is dangerous because the mediastinum should be a sterile space. Leakage can introduce saliva, gastric contents, bacteria, and digestive material. The result can be rapidly progressive inflammation, mediastinitis, pleural contamination, sepsis, and shock.

**Correct:**

Blank 1: Esophageal rupture with pneumomediastinum. The clinical story and CT findings form a coherent diagnosis. The progression is: forceful vomiting → sudden esophageal disruption → air and contaminated material enter mediastinum → pneumomediastinum → inflammation/infection → potential septic deterioration. The CT chest confirms this: extensive mediastinal air, a suspected distal esophageal wall defect, periesophageal fluid and inflammatory changes, and a small left pleural fluid collection. Together with the clinical presentation of sudden severe chest pain after forceful vomiting, odynophagia, subcutaneous emphysema, and tachycardia, the findings are most consistent with esophageal rupture with pneumomediastinum.

Blank 2: Mediastinal contamination leading to severe infection and sepsis. The major danger is no longer just "air in the mediastinum." The question the nurse must ask is: what else may have entered that space? Contaminated gastrointestinal contents — saliva, gastric acid, food particles, and bacteria — have leaked through the perforation into the sterile mediastinum. This contamination can rapidly progress to mediastinitis, a life-threatening infection of the mediastinal connective tissue. From there, the inflammatory and infectious process can spread to the pleural spaces, bloodstream, and multiple organ systems, leading to sepsis and septic shock. The mortality of untreated esophageal rupture approaches 100% within 24 to 48 hours, primarily because of the devastating effects of mediastinal contamination.

**Incorrect:**

Uncomplicated GERD (Blank 1 distractor) — GERD can produce burning chest discomfort but does not explain an esophageal wall defect, extensive mediastinal air, periesophageal fluid and inflammation, subcutaneous emphysema, or pleural effusion. The CT findings of a distal esophageal wall defect with surrounding inflammatory changes are not consistent with simple reflux disease. GERD is a chronic condition that does not present with sudden severe chest pain following vomiting.

Isolated acute bronchospasm (Blank 1 distractor) — Bronchospasm does not explain this structural thoracic pattern. The findings of pneumomediastinum, subcutaneous emphysema, odynophagia, and an esophageal wall defect on CT are not caused by bronchospasm. While the client has dyspnea, this is better explained by the mediastinal process and pleural involvement than by isolated airway constriction.

Transient hypertension from pain (Blank 2 distractor) — While pain can cause transient sympathetic activation and blood pressure elevation, this is not the "most dangerous consequence" of esophageal rupture. The client's tachycardia is more likely related to the inflammatory response and early systemic involvement than to pain alone. The life-threatening consequence is the infectious and septic complication, not a hemodynamic response to pain.

Isolated upper-airway bronchoconstriction (Blank 2 distractor) — Upper-airway bronchoconstriction is not a consequence of esophageal rupture. There is no wheezing or stridor documented, and the clinical picture is dominated by a mediastinal and systemic process rather than an isolated airway problem.

**NURSING EXAM KEYS REASONING:** The major danger is no longer just "air in the mediastinum." The nurse must ask what else may have entered that space: contaminated gastrointestinal contents. That changes the emergency from a structural air leak to a potentially lethal infectious crisis. Understanding the difference between pneumomediastinum alone and pneumomediastinum plus mediastinal contamination is the key clinical judgment point.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When a hollow viscus ruptures into a body cavity, the air leak is visible and dramatic, but the contamination is the true killer. The nurse who recognizes this distinction will understand why the management priorities include NPO status, broad-spectrum antimicrobials, and urgent surgical consultation — not just respiratory monitoring.`
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'Which nursing actions are appropriate?',
    options: [
      'A. Maintain strict NPO status.',
      'B. Administer prescribed IV antimicrobials promptly.',
      'C. Prepare the client for urgent specialist/surgical management.',
      'D. Encourage oral fluids to determine whether swallowing improves.',
      'E. Monitor closely for respiratory and hemodynamic deterioration.',
      'F. Insert a nasogastric tube independently at the bedside without an order.'
    ],
    correctAnswer: ['A', 'B', 'C', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Selecting appropriate nursing actions for a client with suspected or confirmed esophageal rupture, focusing on preventing further contamination, treating infection, and preparing for definitive management.

**Correct:**

A. Maintain strict NPO status — Oral intake can worsen contamination through the perforation. Any food, liquid, or medication taken by mouth can pass through the esophageal defect and enter the mediastinum or pleural space, adding to the existing contamination. The client must remain strictly nothing by mouth to minimize the volume and severity of mediastinal soilage while awaiting definitive management.

B. Administer prescribed IV antimicrobials promptly — Contamination of the mediastinum with gastrointestinal flora creates a major infectious threat. Broad-spectrum IV antimicrobial therapy is a critical early intervention to combat the polymicrobial infection that develops when saliva, gastric contents, and bacteria enter the sterile mediastinal space. Delaying antimicrobial administration allows the infectious burden to increase and the inflammatory response to intensify. The nurse should administer prescribed antimicrobials as soon as they are available.

C. Prepare the client for urgent specialist/surgical management — Esophageal perforation requires rapid definitive evaluation and source-control planning. The client needs urgent thoracic and/or GI surgical consultation. The nurse should anticipate and prepare for possible surgical intervention, which may include primary repair, esophageal stenting, drainage of the mediastinum and pleural space, or esophagectomy in severe cases. Preparation includes ensuring IV access, monitoring, consent considerations, and readiness for transport to the operating room if needed.

E. Monitor closely for respiratory and hemodynamic deterioration — Respiratory failure, sepsis, and shock can evolve rapidly in esophageal rupture. The nurse should perform frequent reassessment of vital signs, respiratory status, mental status, urine output, and overall hemodynamic parameters. Any deterioration — worsening hypoxemia, falling blood pressure, increasing tachycardia, altered mental status, or decreasing urine output — requires immediate escalation because it may indicate progression to septic shock.

**Incorrect:**

D. Encourage oral fluids to determine whether swallowing improves — This is unsafe. Do not challenge a suspected perforated esophagus with oral intake. Giving oral fluids to "test" whether swallowing has improved could introduce additional material through the perforation into the mediastinum, worsening contamination and potentially accelerating the development of mediastinitis and sepsis. The diagnosis has already been strongly suggested by imaging and clinical findings. There is no clinical indication for an oral fluid challenge.

F. Insert a nasogastric tube independently at the bedside without an order — Blind instrumentation of the esophagus may worsen the injury. Nasogastric tube placement involves passing a tube through the nares, pharynx, and esophagus. If the esophagus is perforated, the tube could enlarge the defect, dislodge a clot, or push contaminated material further into the mediastinum. In this setting, any esophageal or gastric tube placement should occur only as part of the specialized management plan directed by the surgical or gastroenterology team, who can use appropriate techniques and imaging guidance to minimize risk.

**NURSING EXAM KEYS REASONING:** Do not perform a "test" that can make the injury worse. Giving oral fluids to assess swallowing is an example of an action that seems reasonable on the surface but is dangerous in context. The nurse must consider the potential harm of every intervention. When a hollow viscus is perforated, the priority is to prevent further contamination, treat existing infection, and prepare for source control.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The nurse's role in this layer is to implement prescribed interventions that address both the structural problem and the infectious threat simultaneously. NPO prevents further contamination. Antimicrobials fight the existing infection. Surgical preparation addresses the need for definitive source control. Monitoring detects deterioration early. The incorrect options either worsen the injury (D, F) or fail to address the urgency of the situation.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Esophageal Rupture — Complete the bow-tie by selecting: 1 condition, 2 actions, 2 parameters',
    bowtieCondition: [
      'Septic shock related to mediastinal contamination',
      'Stable spontaneous pneumomediastinum',
      'Uncomplicated GERD',
      'Isolated anxiety attack'
    ],
    bowtieActions: [
      'Activate emergency/critical-care escalation and support airway, breathing, and circulation',
      'Administer prescribed resuscitative fluids, antimicrobials, and other shock therapies without avoidable delay',
      'Give the client oral water',
      'Encourage ambulation',
      'Delay intervention until final culture results return',
      'Place the client alone in a quiet room'
    ],
    bowtieParameters: [
      'BP/MAP, perfusion, mental status, urine output, and lactate trend',
      'Respiratory effort, oxygenation, and ventilation',
      'Visual acuity',
      'Stool frequency',
      'Hearing acuity',
      'Calf circumference only'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Recognizing septic shock as the immediate life-threatening condition and responding with emergency escalation, resuscitative treatment, and appropriate monitoring parameters.

The client now demonstrates systemic circulatory failure. Look at the progression: temperature 38.9°C, HR 136/min, BP 82/48 mmHg, lactate 5.1 mmol/L, confusion, mottled skin, and low urine output. These are not simply signs of pain. They indicate severe infection with impaired tissue perfusion — septic shock physiology in the context of mediastinal contamination from the esophageal rupture.

**Correct — Condition:**

Septic shock related to mediastinal contamination — The client meets the criteria for septic shock. There is a known source of infection (mediastinal contamination from esophageal rupture), systemic inflammatory response (fever 38.9°C, WBC 18,900/mm³), and evidence of organ dysfunction from hypoperfusion: hypotension (BP 82/48 mmHg), elevated lactate (5.1 mmol/L), altered mental status (restless and confused), cool mottled skin, weak peripheral pulses, and decreased urine output. The client has progressed from esophageal rupture to mediastinitis to systemic sepsis to septic shock. At this stage, the immediate killer is shock with respiratory compromise.

**Correct — Actions:**

Activate emergency/critical-care escalation and support airway, breathing, and circulation (Action 1) — ABCs immediately matter. The client is both hypoxemic (SpO2 88% despite oxygen) and hypotensive (BP 82/48 mmHg). Emergency escalation is required. The nurse must activate the rapid response or critical-care team, ensure the airway is patent and supported, optimize oxygenation, and begin circulatory support. This is a life-threatening emergency that requires immediate coordinated intervention.

Administer prescribed resuscitative fluids, antimicrobials, and other shock therapies without avoidable delay (Action 2) — Source control and antimicrobial treatment are time-sensitive, while shock resuscitation supports tissue perfusion. The nurse implements prescribed emergency therapies without unnecessary delay. IV fluid resuscitation addresses the hypovolemic component of septic shock from vasodilation and capillary leak. Antimicrobials address the underlying infectious source. Vasopressors may be needed if fluid resuscitation alone does not restore adequate perfusion pressure. Every hour of delay in appropriate antimicrobial administration is associated with increased mortality in septic shock.

**Correct — Parameters:**

BP/MAP, perfusion, mental status, urine output, and lactate trend (Parameter 1) — These are the core parameters for monitoring septic shock resuscitation. Blood pressure and mean arterial pressure reflect circulatory adequacy. Perfusion assessment (skin temperature, color, capillary refill) provides bedside evidence of tissue blood flow. Mental status reflects cerebral perfusion. Urine output reflects renal perfusion. Lactate trend is the most important laboratory marker of tissue perfusion — a falling lactate indicates improving perfusion, while a rising or persistently elevated lactate indicates ongoing tissue hypoxia.

Respiratory effort, oxygenation, and ventilation (Parameter 2) — The client has respiratory compromise (SpO2 88% despite oxygen, RR 34/min, diminished breath sounds at left base, markedly increased respiratory effort). Monitoring respiratory effort, continuous pulse oximetry, and assessing ventilation adequacy are essential because the client may need advanced airway management if respiratory failure progresses. The combination of septic shock and respiratory compromise creates a high-risk situation for respiratory arrest.

**Incorrect — Conditions:**

Stable spontaneous pneumomediastinum — The client is critically unstable with septic shock. "Stable" and "spontaneous" are contradictory to the clinical picture. The client has progressed far beyond stable pneumomediastinum.

Uncomplicated GERD — GERD does not cause fever, hypotension, elevated lactate, confusion, mottled skin, or oliguria. This option ignores the entire clinical deterioration.

Isolated anxiety attack — The client's hemodynamic instability, fever, elevated WBC, and elevated lactate are not caused by anxiety. This option fails to recognize the life-threatening physiology.

**Incorrect — Actions:**

Give the client oral water — The client has a confirmed esophageal rupture and is in septic shock. Oral intake is absolutely contraindicated.

Encourage ambulation — The client is hypotensive, confused, and in septic shock. Ambulation is unsafe and inappropriate.

Delay intervention until final culture results return — The critically unstable client cannot wait for finalized microbiology before prescribed empiric treatment begins. Blood cultures should be obtained before antibiotics when possible, but treatment must not be delayed while waiting for results.

Place the client alone in a quiet room — The client is in septic shock and requires continuous monitoring, immediate intervention, and team-based emergency care. Isolation in a quiet room is dangerous.

**Incorrect — Parameters:**

Visual acuity, stool frequency, hearing acuity, and calf circumference only — These parameters are not relevant to monitoring septic shock or acute respiratory compromise in a client with esophageal rupture.

**NURSING EXAM KEYS REASONING:** Ask: What is killing the client now? At first, the major problem was an esophageal rupture. Now the immediate killer is shock with respiratory compromise. The nurse's priority must evolve with the client's physiology. The nurse who remains anchored to the original diagnosis of "esophageal rupture" without recognizing that the client has now progressed to septic shock will fail to prioritize correctly. NGN questions reward nurses who update their priorities as the client's condition changes.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The bow-tie format requires the nurse to simultaneously identify the current condition, select the correct actions, and choose the right monitoring parameters. The condition has evolved from the original presentation. The nurse must recognize that the client's current emergency is septic shock, not just esophageal rupture, and respond accordingly.`
  },

  // ── LAYER 6: Evaluate Outcomes — Matrix ──
  {
    type: 'matrix',
    questionText: 'Indicate whether each finding represents Improvement or Requires Continued Follow-Up.',
    matrixColumns: [
      'Improvement',
      'Requires Continued Follow-Up'
    ],
    matrixRows: [
      { rowText: 'BP increased from 82/48 to 112/68 mmHg', rowLabel: 'BP increased from 82/48 to 112/68 mmHg', correctColumns: [0] },
      { rowText: 'Lactate decreased from 5.1 to 1.9 mmol/L', rowLabel: 'Lactate decreased from 5.1 to 1.9 mmol/L', correctColumns: [0] },
      { rowText: 'Mental status improved', rowLabel: 'Mental status improved', correctColumns: [0] },
      { rowText: 'Urine output increased', rowLabel: 'Urine output increased', correctColumns: [0] },
      { rowText: 'Respiratory effort improved', rowLabel: 'Respiratory effort improved', correctColumns: [0] },
      { rowText: 'WBC remains 15,700/mm³', rowLabel: 'WBC remains 15,700/mm³', correctColumns: [1] },
      { rowText: 'Recent esophageal perforation with mediastinal contamination', rowLabel: 'Recent esophageal perforation with mediastinal contamination', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Distinguishing clinical improvement from findings requiring continued vigilance in a client recovering from septic shock following esophageal rupture.

The strongest evidence of recovery is not one isolated vital sign. Multiple markers of tissue perfusion have improved: BP rises, lactate falls, brain perfusion improves, urine output improves, and skin perfusion improves. That is a meaningful response.

**Correct — Improvement:**

BP increased from 82/48 to 112/68 mmHg — The blood pressure has improved from a clearly hypotensive state (82/48 mmHg, which gives a MAP of approximately 59 mmHg) to a near-normal range (112/68 mmHg, MAP approximately 83 mmHg). This indicates that circulatory volume and vascular tone have improved with fluid resuscitation and shock management. The client is no longer in the hypotensive range that defines shock.

Lactate decreased from 5.1 to 1.9 mmol/L — The lactate has fallen significantly from a markedly elevated level (5.1 mmol/L, indicating severe tissue hypoperfusion and anaerobic metabolism) to a near-normal level (1.9 mmol/L). This is one of the most important indicators that tissue perfusion has improved. Lactate clearance is a key marker of successful septic shock resuscitation.

Mental status improved — The client was previously restless and confused (at 1955), which indicated impaired cerebral perfusion from septic shock. Now the client is awake, alert, and follows commands. Improved mental status reflects restored cerebral blood flow and resolving encephalopathy.

Urine output increased — The client previously had markedly decreased urine output, indicating renal hypoperfusion from shock. Improved urine output indicates that renal blood flow has been restored and that overall cardiac output and systemic perfusion are adequate.

Respiratory effort improved — The client's respiratory effort has improved, oxygenation is better (SpO2 95% on prescribed oxygen), and chest discomfort has decreased. This reflects both improved respiratory mechanics and improved overall cardiopulmonary status following shock resuscitation.

**Correct — Requires Continued Follow-Up:**

WBC remains 15,700/mm³ — Although the WBC has decreased from 18,900/mm³, it remains significantly elevated above the normal range (approximately 4,500 to 11,000/mm³). Persistent leukocytosis indicates an ongoing inflammatory or infectious process. The client has had definitive surgical management of the perforation and is receiving antimicrobial therapy, but the elevated WBC requires continued monitoring and may indicate that the infection has not been fully resolved. The nurse should continue to track the WBC trend and report any further increase.

Recent esophageal perforation with mediastinal contamination — The underlying condition — esophageal rupture with mediastinal contamination — is a major surgical emergency with significant morbidity and mortality risk. Even though the client has improved from septic shock, the recent nature of the perforation means that complications can still develop, including persistent mediastinal infection, abscess formation, recurrent sepsis, esophageal leak, wound dehiscence, and respiratory complications. Continued close monitoring, prescribed antimicrobial therapy, NPO status, and follow-up imaging are essential. The client is not out of danger simply because shock has been temporarily reversed.

**NURSING EXAM KEYS REASONING:** Clinical improvement and complete recovery are related but not identical concepts. A client can show meaningful improvement from the acute crisis while still having significant ongoing risks. The nurse evaluates two separate questions: Has the client improved from the immediate life-threatening state? And is the client still at risk for complications? Both must be answered independently. The fact that shock has improved does not mean that the underlying injury and its complications have resolved.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The nurse must not become complacent when a critically ill client shows improvement. The client still has leukocytosis and recently experienced a major contaminated thoracic injury. The risk of ongoing infection and complications has not disappeared simply because shock has improved. Continued monitoring and prescribed treatment remain essential. The nurse's evaluative role includes recognizing what has improved and what still requires vigilance.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client With Sudden Chest Pain After Forceful Vomiting',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 46-year-old client presents to the emergency department after several hours of forceful vomiting. The client reports sudden severe chest pain that began immediately after the last episode of vomiting and says breathing is becoming increasingly difficult.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 41 — Esophageal Rupture / Boerhaave Syndrome / Septic Shock ===');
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
