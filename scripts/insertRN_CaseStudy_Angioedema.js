/**
 * Insert RN Case Study 39: The Client Whose Voice Changes Before the Oxygen Saturation Falls
 * 
 * Six-Layer Unfolding Case Study — Angioedema / ACE Inhibitor / Upper-Airway Emergency
 * SATA, Matrix, Cloze Dropdown, SATA, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_Angioedema.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_Angioedema.js --apply       # insert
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
Chronic conditions: Hypertension, hyperlipidemia
Previous airway disease: None
Asthma: Denies
Previous anaphylaxis: Denies
Food allergy: None known
Current infection: None reported

Medication Reconciliation
Lisinopril: Taken daily for 4 years
Atorvastatin: Taken nightly
Acetaminophen: PRN
New medications: None reported

Nurses' Notes — 1410
Client awake and anxious. Moderate swelling of lips noted. Tongue appears mildly enlarged. Client repeatedly clears throat and reports increasing difficulty swallowing saliva. Voice sounds slightly muffled compared with normal speech. No urticaria or generalized itching observed.

Vital Signs — 1410
Temperature: 36.7°C
Heart rate: 102/min
Respiratory rate: 20/min
Blood pressure: 154/88 mmHg
SpO2: 97% on room air`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `Nurses' Notes — 1425
Lip and tongue swelling have increased. Client is sitting upright and leaning forward. States, "It feels tighter." Speech is more difficult to understand. Client frequently spits saliva into a basin because swallowing has become difficult.

Vital Signs — 1410 and 1425
1410: HR 102/min, RR 20/min, BP 154/88 mmHg, SpO2 97% RA
1425: HR 116/min, RR 24/min, BP 150/84 mmHg, SpO2 96% RA

Focused Assessment — 1425
Lips: Increasing edema
Tongue: Increasing edema
Voice: Muffled
Secretions: Increasing difficulty swallowing
Urticaria: Absent
Wheezing: Absent
GI cramping/vomiting: Absent
Stridor: Not currently heard
Mental status: Alert, increasingly anxious`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `Provider Assessment — 1430
Working diagnosis: Angioedema with progressive tongue/oropharyngeal involvement
Suspected trigger: ACE inhibitor-associated angioedema
Rash: None
Hypotension: None
Bronchospasm: None
Immediate concern: Progression to upper-airway obstruction`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `Provider Orders — 1432
1432: Discontinue lisinopril
1432: Continuous SpO2 and cardiac monitoring
1432: Maintain upright positioning
1432: Keep client NPO
1432: Establish/maintain IV access
1432: Airway equipment and experienced airway team to bedside
1432: Administer prescribed emergency therapies
1432: Prepare for definitive airway management if progression continues`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `Nurses' Notes — 1445
Client abruptly becomes more restless. Speech is limited to one or two difficult-to-understand words. Client can no longer swallow oral secretions. High-pitched inspiratory noise is now audible. Airway team is at bedside.

Vital Signs — 1445
Heart rate: 132/min
Respiratory rate: 32/min
Blood pressure: 146/82 mmHg
SpO2: 89% despite supplemental O2

Focused Assessment — 1445
Tongue: Markedly enlarged
Voice: Barely audible
Secretions: Unable to swallow
Stridor: Present
Respiratory effort: Markedly increased
Retractions: Present
Skin: Diaphoretic
Mental status: Restless`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Nurses' Notes — 1600
Client sedated with definitive airway secured. Oxygenation and ventilation have stabilized. No further progression of visible facial swelling noted during current assessment period.

Vital Signs — 1600
Heart rate: 88/min
Blood pressure: 124/72 mmHg
SpO2: 97% on prescribed ventilatory support

Respiratory Assessment — 1600
Airway: Secured
Bilateral ventilation: Present
SpO2: 97%
Respiratory distress: Resolved with airway support
Facial/tongue edema: Still present but not progressing

Medication Reconciliation — Updated
Lisinopril: Discontinued
ACE inhibitor reaction: Documented for future avoidance/follow-up
Airway monitoring: Continued`,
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
      'A. Increasing difficulty swallowing saliva',
      'B. Muffled voice',
      'C. Tongue enlargement',
      'D. Repeated throat clearing',
      'E. SpO2 97% on room air',
      'F. Lip swelling'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** The dangerous mistake is allowing a normal oxygen saturation to outweigh early signs of upper-airway involvement.

The client has tongue swelling, difficulty handling secretions, voice change, and throat symptoms. Those findings may precede severe airway obstruction.

**Correct:**

A. Increasing difficulty swallowing saliva — Difficulty managing secretions suggests that the angioedema is progressing into structures that are important for airway protection. The ability to swallow saliva is an important clinical indicator of oropharyngeal function. When this ability is impaired, it signals that swelling is involving the pharynx and may be approaching the larynx. This is an early warning sign that the airway is at risk.

B. Muffled voice — A changing voice can indicate evolving upper-airway edema. The voice is produced by air passing through the larynx and being shaped by the pharynx, oral cavity, and tongue. When these structures become edematous, the sound changes. A muffled or "hot potato" voice is a classic sign of upper-airway swelling. This finding may precede stridor and hypoxemia by a significant margin.

C. Tongue enlargement — Swelling in a confined upper-airway region can progress rapidly. The tongue occupies a significant portion of the oropharyngeal space. When it enlarges, it can obstruct the airway by displacing posteriorly against the pharyngeal wall and epiglottis. Tongue edema is particularly dangerous because the swelling is in a confined space and can progress quickly to life-threatening obstruction.

D. Repeated throat clearing — In this context, repeated throat clearing may reflect increasing pharyngeal or laryngeal irritation or swelling. The client senses something abnormal in the throat, which is consistent with the progressive angioedema involving the oropharynx. This is a subjective symptom that supports the objective findings of swelling and voice change.

F. Lip swelling — Supports the angioedema picture and warrants assessment for deeper airway involvement. Lip swelling is a visible external manifestation of the same pathologic process that may be occurring internally in the tongue, oropharynx, and larynx. The presence of lip and tongue swelling together increases the likelihood that deeper structures are also affected.

**Incorrect:**

E. SpO2 97% on room air — A normal SpO2 does not prove the airway is safe. A client can maintain adequate oxygenation until airway narrowing becomes advanced. The upper airway has significant reserve, and SpO2 may remain normal even as the airway lumen is progressively narrowing. By the time SpO2 falls, the airway may already be critically compromised. The nurse must not use a normal SpO2 as reassurance when other findings indicate progressive upper-airway involvement.

**CLOSEST DISTRACTOR:** E. SpO2 97% on room air. Many candidates will see this normal value and conclude the client is stable. The critical NCLEX reasoning point is that in upper-airway angioedema, the voice, tongue, and ability to manage secretions are more sensitive early indicators of airway threat than pulse oximetry. Waiting for SpO2 to fall before escalating care is a dangerous judgment error.

**NURSING EXAM KEYS REASONING:** Airway obstruction can be developing before hypoxemia appears. The nurse must recognize that upper-airway angioedema can progress from mild swelling to complete obstruction. The cluster of tongue enlargement, voice change, difficulty swallowing, throat clearing, and lip swelling together paints a picture of progressive angioedema that requires immediate attention regardless of a normal SpO2.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When a client presents with facial, lip, or tongue swelling, the nurse must immediately assess for airway involvement. The key questions are: Is the voice changing? Can the client swallow secretions? Is the tongue enlarging? Is there throat discomfort or clearing? These findings are more sensitive than SpO2 for detecting early airway threat. The nurse who waits for hypoxemia before acting may be waiting too long.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding, classify whether it Supports Progressive Upper-Airway Angioedema or is Potentially Reassuring but Does Not Exclude Progression.',
    matrixColumns: [
      'Supports Progressive Upper-Airway Angioedema',
      'Potentially Reassuring but Does Not Exclude Progression'
    ],
    matrixRows: [
      { rowText: 'Increasing tongue swelling', rowLabel: 'Increasing tongue swelling', correctColumns: [0] },
      { rowText: 'Increasing difficulty swallowing saliva', rowLabel: 'Increasing difficulty swallowing saliva', correctColumns: [0] },
      { rowText: 'Worsening muffled voice', rowLabel: 'Worsening muffled voice', correctColumns: [0] },
      { rowText: 'SpO2 96%', rowLabel: 'SpO2 96%', correctColumns: [1] },
      { rowText: 'No wheezing', rowLabel: 'No wheezing', correctColumns: [1] },
      { rowText: 'No stridor currently', rowLabel: 'No stridor currently', correctColumns: [1] },
      { rowText: 'Increasing lip swelling', rowLabel: 'Increasing lip swelling', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Do not wait for stridor. Do not wait for wheezing. Do not wait for SpO2 to collapse. The upper airway is progressively swelling right now.

**Correct — Supports Progressive Upper-Airway Angioedema:**

Increasing tongue swelling — The tongue continues to enlarge, indicating that the angioedema is actively progressing. In a confined space like the oropharynx, progressive tongue edema narrows the airway and can displace the epiglottis posteriorly. This is a direct indicator of worsening upper-airway involvement.

Increasing difficulty swallowing saliva — The client is now spitting saliva into a basin. This progression from difficulty swallowing to inability to manage secretions demonstrates that the swelling is involving deeper oropharyngeal structures. It is a clinically meaningful indicator that the airway is becoming increasingly threatened.

Worsening muffled voice — The voice is now more difficult to understand compared with the initial assessment. Progressive voice change reflects progressive narrowing of the upper airway. As the tongue, pharynx, and laryngeal structures continue to swell, the voice will become increasingly muffled and may eventually be lost entirely.

Increasing lip swelling — Continued lip edema is part of the same angioedema process and supports that the condition is actively progressing rather than resolving. It reinforces that the underlying pathologic process remains active.

**Correct — Potentially Reassuring but Does Not Exclude Progression:**

SpO2 96% — The saturation has decreased only slightly from 97% to 96%. While it remains in an acceptable range, it should not be used to conclude the airway is safe. In upper-airway angioedema, SpO2 can remain near normal until the airway lumen is severely narrowed. A small decrease may be an early trend, but the key point is that the absolute value does not rule out dangerous progression.

No wheezing — Wheezing is primarily a sign of lower-airway bronchospasm and narrowed small airways. ACE inhibitor-associated angioedema predominantly affects the upper airway — the lips, tongue, oropharynx, and larynx. The absence of wheezing is expected because the pathology is not in the lower airway. However, the absence of wheezing does not mean the upper airway is safe.

No stridor currently — Stridor is a high-pitched sound produced by turbulent airflow through a narrowed upper airway. Its presence would be extremely concerning. However, its absence does not mean the airway is safe. Stridor typically appears when the airway lumen is already significantly narrowed. Waiting for stridor to develop before escalating care means waiting until the condition has already become more dangerous. The earlier findings — tongue swelling, voice change, and secretion difficulty — are the warning signs that should prompt action before stridor appears.

**CLOSEST DISTRACTOR:** No stridor currently. Stridor would be extremely concerning, but waiting for it may mean waiting until airway narrowing is already severe. The absence of stridor at one point in time does not guarantee it will not develop. In fact, the progression of other findings (tongue swelling, worsening voice, inability to swallow) makes the development of stridor increasingly likely.

**NURSING EXAM KEYS REASONING:** The question tests whether the nurse can distinguish between findings that directly indicate worsening upper-airway angioedema and findings that are merely absent or still within normal limits. Absence of wheezing or stridor is expected in upper-airway angioedema — these are lower-airway or late-upper-airway signs. A near-normal SpO2 does not clear the airway. The nurse must recognize that the progression of tongue edema, voice change, and secretion difficulty demonstrates active worsening that requires urgent intervention regardless of reassuring absent findings.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** In upper-airway emergencies, the nurse should not rely on the absence of late findings (stridor, severe hypoxemia) to determine the urgency of the situation. The early findings — voice change, tongue swelling, difficulty managing secretions — are the critical warning signs. By the time stridor and hypoxemia appear, the airway may already be critically narrowed, making rescue much more difficult. The nurse must act on early signs of progression.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the statements.',
    clozeTemplate: 'The client\'s presentation is most consistent with {{blank1}}. The immediate life-threatening complication is {{blank2}}. The absence of urticaria and hypotension {{blank3}}.',
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'ACE inhibitor-associated angioedema',
          'isolated asthma exacerbation',
          'acute cardiogenic pulmonary edema'
        ],
        optionsText: '',
        correctAnswer: 'ACE inhibitor-associated angioedema'
      },
      {
        key: 'blank2',
        options: [
          'progressive upper-airway obstruction',
          'acute left ventricular failure',
          'pulmonary arterial thrombosis'
        ],
        optionsText: '',
        correctAnswer: 'progressive upper-airway obstruction'
      },
      {
        key: 'blank3',
        options: [
          'does not make the airway swelling safe',
          'confirms that airway obstruction cannot occur',
          'indicates that the swelling is caused by fluid overload'
        ],
        optionsText: '',
        correctAnswer: 'does not make the airway swelling safe'
      }
    ],
    correctAnswer: {
      blank1: 'ACE inhibitor-associated angioedema',
      blank2: 'progressive upper-airway obstruction',
      blank3: 'does not make the airway swelling safe'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** ACE inhibitor-associated angioedema may involve the lips, tongue, oropharynx, and potentially the laryngeal structures. This can become an airway emergency. The absence of classic allergic features does not rule out a life-threatening airway process.

**Correct:**

Blank 1: ACE inhibitor-associated angioedema. The client has been taking lisinopril daily for 4 years and now presents with progressive swelling of the lips, tongue, and oropharynx without urticaria, wheezing, hypotension, or GI symptoms. This pattern is characteristic of ACE inhibitor-associated angioedema, which is mediated by bradykinin accumulation rather than IgE-mediated mast cell degranulation. Importantly, ACE inhibitor-associated angioedema can occur even after years of uneventful use. The client's 4-year history of tolerance does not eliminate the possibility. The mechanism involves decreased degradation of bradykinin due to ACE inhibition, which can lead to increased vascular permeability and localized swelling at any time during therapy.

Blank 2: Progressive upper-airway obstruction. The immediate life-threatening complication of angioedema involving the tongue and oropharynx is complete upper-airway obstruction. As the tongue, pharyngeal walls, and laryngeal structures continue to swell, the airway lumen progressively narrows. If the swelling reaches a critical point, the airway can become completely occluded. This is the reason why early recognition and preparation for definitive airway management are essential. The progression from voice change to secretion difficulty to stridor to hypoxemia can occur over minutes to hours, and the nurse must anticipate this trajectory.

Blank 3: Does not make the airway swelling safe. The absence of urticaria and hypotension distinguishes ACE inhibitor-associated angioedema (bradykinin-mediated) from IgE-mediated anaphylaxis. However, this distinction does not mean the airway is safe. Both conditions can cause life-threatening upper-airway obstruction. The bradykinin-mediated form may actually be more difficult to treat because it does not respond to epinephrine, antihistamines, or corticosteroids in the same way as allergic angioedema. The nurse must not allow the absence of allergic features to create a false sense of security.

**Incorrect:**

Isolated asthma exacerbation — Asthma primarily involves lower-airway obstruction with bronchospasm, typically producing wheezing and prolonged expiration. This client has no wheezing, no history of asthma, and the swelling is in the upper airway structures (lips, tongue, oropharynx). The clinical picture does not fit asthma.

Acute cardiogenic pulmonary edema — Cardiogenic pulmonary edema produces pulmonary congestion, crackles, dyspnea, orthopnea, and typically a history of heart failure or acute cardiac injury. It does not produce focal lip and tongue swelling. The client's findings are entirely inconsistent with pulmonary edema.

Acute left ventricular failure — This would produce symptoms of pulmonary congestion and decreased cardiac output, not isolated upper-airway swelling. There is no evidence of heart failure in this client's presentation.

Pulmonary arterial thrombosis — Pulmonary embolism or thrombosis presents with pleuritic chest pain, dyspnea, tachycardia, and possibly hypoxemia. It does not cause lip or tongue swelling.

Confirms that airway obstruction cannot occur — This is incorrect and dangerous. The absence of urticaria and hypotension does not confirm airway safety. ACE inhibitor-associated angioedema can and does cause complete airway obstruction.

Indicates that the swelling is caused by fluid overload — Fluid overload does not produce the isolated, asymmetric swelling of the lips and tongue seen in angioedema. This option demonstrates a failure to recognize the pharmacologic mechanism of ACE inhibitor-associated angioedema.

**CLOSEST DISTRACTOR:** Isolated asthma exacerbation. A candidate might consider asthma because of the respiratory presentation. However, the absence of wheezing, the presence of visible swelling, and the upper-airway location of symptoms make this diagnosis untenable. The key distinction is that asthma affects the lower airway, while angioedema in this case affects the upper airway.

**NURSING EXAM KEYS REASONING:** Do not think: "They have taken lisinopril for years, so it cannot be the medication." Delayed occurrence of ACE inhibitor-associated angioedema is possible at any point during therapy, even after years of uneventful use. The bradykinin mechanism can produce angioedema at any time. The nurse must recognize the association regardless of the duration of prior tolerance.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The diagnostic classification (ACE inhibitor-associated angioedema versus anaphylaxis) is important for understanding the mechanism and guiding long-term management. However, from the nurse's immediate airway-management perspective, the distinction should not delay emergency care. If the airway is closing, airway comes first. Both bradykinin-mediated and IgE-mediated angioedema can kill by airway obstruction. The nurse prepares for definitive airway management regardless of the underlying mechanism.`
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'Which actions should the nurse implement?',
    options: [
      'A. Keep emergency airway equipment immediately available.',
      'B. Maintain the client upright as tolerated.',
      'C. Keep the client NPO.',
      'D. Continue lisinopril because the client is hypertensive.',
      'E. Closely trend voice quality, tongue swelling, secretion handling, respiratory effort, and oxygenation.',
      'F. Leave the client alone to reduce anxiety.'
    ],
    correctAnswer: ['A', 'B', 'C', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Preparation before complete obstruction is far safer than trying to rescue an airway after severe edema has made access extremely difficult.

**Correct:**

A. Keep emergency airway equipment immediately available — A difficult airway can become more difficult as swelling progresses. Preparation must occur early. When angioedema involves the tongue and oropharynx, the airway anatomy becomes progressively distorted. Intubation or surgical airway access that might be straightforward early in the course can become extremely challenging or impossible once edema is severe. The nurse must ensure that airway equipment — including a bag-valve-mask, suction, multiple laryngoscope blades, endotracheal tubes of various sizes, and equipment for surgical airway — is at the bedside before the situation deteriorates.

B. Maintain the client upright as tolerated — Upright positioning supports respiratory comfort by using gravity to reduce the effect of tongue and oropharyngeal edema on the airway. When the client is upright, the tongue and soft tissue are less likely to fall posteriorly and further compromise the airway. Upright positioning may also reduce the sensation of throat tightness and make it easier for the client to manage secretions. This is a simple, non-invasive intervention that supports airway patency.

C. Keep the client NPO — The client already has difficulty swallowing and is at increased aspiration risk. Oral intake could be aspirated if the swelling progresses and the client loses the ability to protect the airway. Additionally, oral fluids or food could obstruct an already narrowed oropharynx. Nothing by mouth status is essential until the airway is secured or the swelling has resolved sufficiently to safely assess swallowing.

E. Closely trend voice quality, tongue swelling, secretion handling, respiratory effort, and oxygenation — Trends matter. A worsening voice or inability to manage secretions may be more useful than waiting for a saturation drop. The nurse should perform frequent, focused assessments and compare findings over time. Is the voice more muffled than 15 minutes ago? Is the tongue larger? Can the client still swallow, or has that ability worsened? Is respiratory effort increasing? These trended assessments provide the earliest warning of deterioration and allow the team to intervene before the situation becomes critical.

**Incorrect:**

D. Continue lisinopril because the client is hypertensive — The suspected offending ACE inhibitor should not be continued in this setting. Lisinopril is the most likely trigger for the angioedema. Continuing it could worsen or perpetuate the swelling by continuing to inhibit ACE and allowing bradykinin accumulation. The client's hypertension must be managed with an alternative agent. The immediate priority, however, is the airway, not blood pressure control.

F. Leave the client alone to reduce anxiety — The airway can deteriorate rapidly. Close observation is required. Angioedema involving the upper airway can progress from mild swelling to complete obstruction over minutes to hours. The client must be under continuous or very frequent observation so that any deterioration is detected immediately. Leaving the client alone could result in a delay in recognizing critical airway compromise.

**CLOSEST DISTRACTOR:** D. Continue lisinopril because the client is hypertensive. A candidate might worry about uncontrolled hypertension if the ACE inhibitor is stopped. However, the immediate threat to life is airway obstruction, not hypertension. The ACE inhibitor must be stopped because it is the suspected cause of the life-threatening angioedema. Hypertension can be managed with alternative medications once the airway is secure.

**NURSING EXAM KEYS REASONING:** The nurse must simultaneously prepare for the worst while monitoring for it. Keeping airway equipment at the bedside, maintaining the client upright, keeping the client NPO, and closely trending key airway indicators are all actions that can be implemented immediately while the underlying cause is addressed. The common thread is anticipation: the nurse anticipates that the airway may worsen and takes every possible step to be ready.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** In any condition where airway compromise is possible, the nurse's role is to anticipate deterioration and prepare accordingly. Preparation before complete obstruction is far safer than trying to rescue an airway after severe edema has made access extremely difficult. The nurse who waits until the airway is critically narrowed to call for equipment and experienced personnel may find that rescue is no longer possible.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 condition, 2 immediate actions, and 2 parameters to monitor.',
    bowtieCondition: [
      'Impending complete upper-airway obstruction',
      'Stable uncomplicated angioedema',
      'Acute pulmonary embolism',
      'Isolated postoperative atelectasis'
    ],
    bowtieActions: [
      'Activate/continue immediate airway response and assist with definitive airway management',
      'Provide high-concentration oxygen and support ventilation while the airway is secured',
      'Give the client water to evaluate swallowing ability',
      'Send the client unmonitored for routine imaging',
      'Place the client supine and leave the room quiet',
      'Delay airway intervention until the SpO2 reaches 70%'
    ],
    bowtieParameters: [
      'Respiratory effort, air movement, stridor, SpO2, and ventilation',
      'Mental status and ability to handle secretions',
      'Bowel sounds',
      'Stool frequency',
      'Calf circumference',
      'Urinary ketones'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** The client has crossed into a critical airway emergency.

The most dangerous cues are: progressive tongue swelling, inability to swallow secretions, barely audible voice, stridor, retractions, hypoxemia, and restlessness.

**Correct — Condition:**

Impending complete upper-airway obstruction — Stridor is now present. Air movement through the narrowed upper airway is becoming critically limited. The client's speech is limited to one or two difficult-to-understand words, secretions cannot be swallowed, the tongue is markedly enlarged, respiratory effort is markedly increased with retractions, and the SpO2 has fallen to 89% despite supplemental oxygen. The airway may become impossible to maintain if intervention is delayed. The client has progressed from early angioedema to an imminent complete airway obstruction.

Stable uncomplicated angioedema — Incorrect. The client is deteriorating rapidly with stridor, hypoxemia, increased work of breathing, retractions, and restlessness. This is the opposite of stable.

Acute pulmonary embolism — Incorrect. There is no clinical evidence of pulmonary embolism such as sudden pleuritic chest pain, unilateral leg swelling, or risk factors for venous thromboembolism. The presentation is consistent with progressive upper-airway angioedema, not pulmonary embolism.

Isolated postoperative atelectasis — Incorrect. The client is not postoperative, and the findings (tongue swelling, lip swelling, stridor, muffled voice) are not consistent with atelectasis. Atelectasis may cause hypoxemia and increased work of breathing, but it does not produce visible upper-airway swelling.

**Correct — Action A:**

Activate/continue immediate airway response and assist with definitive airway management — The experienced airway team is already at the bedside. Definitive airway management must proceed urgently according to the clinical plan. The nurse assists with equipment, medications, monitoring, positioning, and emergency airway preparation. Given the degree of tongue and oropharyngeal swelling, a surgical airway (cricothyrotomy) may be required if orotracheal or nasotracheal intubation cannot be achieved. The nurse must be prepared to assist with whichever approach the airway team determines is necessary.

**Correct — Action B:**

Provide high-concentration oxygen and support ventilation while the airway is secured — High-concentration oxygen and ventilatory support are provided while the airway is being secured. However, oxygen does not remove the obstruction. The definitive priority is maintaining a patent airway. The nurse provides bag-valve-mask ventilation with 100% oxygen as a bridge while the airway team proceeds with intubation or surgical airway. This supports oxygenation but does not replace the need for a definitive airway.

**Incorrect — Actions:**

Give the client water to evaluate swallowing ability — The client cannot handle existing secretions and is unable to swallow. Giving oral fluids creates additional aspiration risk, could worsen airway obstruction, and delays essential airway management. This action has no diagnostic value in this emergency and is actively dangerous.

Send the client unmonitored for routine imaging — The client is in a critical airway emergency. Leaving the client unmonitored for imaging could result in complete airway obstruction occurring outside the presence of personnel who can manage it. Any imaging would need to be performed at the bedside with the airway team present, if at all.

Place the client supine and leave the room quiet — Supine positioning would worsen the airway obstruction by allowing the enlarged tongue and oropharyngeal tissue to fall posteriorly. The client should remain upright. Leaving the room is inappropriate during a critical airway emergency.

Delay airway intervention until the SpO2 reaches 70% — Do not wait. The anatomy is already telling you the airway is failing. Stridor, marked tongue enlargement, inability to handle secretions, retractions, and restlessness are all indicators that the airway is critically compromised. Waiting for the SpO2 to reach a dangerously low level before intervening could result in complete obstruction that cannot be reversed. The nurse must act on clinical assessment, not a single numerical threshold.

**Correct — Parameter A:**

Respiratory effort, air movement, stridor, SpO2, and ventilation — These are the core respiratory parameters that directly reflect airway patency and the adequacy of ventilation. The nurse should continuously assess respiratory effort (is it increasing?), air movement (is it decreasing?), stridor (is it worsening or improving?), SpO2 (what is the trend?), and the effectiveness of ventilation after the airway is secured. These parameters provide the most direct information about whether the airway intervention is successful and whether the client is being adequately oxygenated and ventilated.

**Correct — Parameter B:**

Mental status and ability to handle secretions — Mental status is a sensitive indicator of cerebral oxygenation. Restlessness and agitation can be early signs of hypoxemia. As hypoxemia worsens, the client may become confused, lethargic, or unresponsive. The ability to handle secretions reflects oropharyngeal function and airway protection. In this case, the client has already lost the ability to swallow secretions. Monitoring for any improvement or further deterioration in these areas provides critical information about the client's status.

**Incorrect — Parameters:**

Bowel sounds, stool frequency, calf circumference, and urinary ketones — These are not relevant to the assessment of a client with impending upper-airway obstruction. They do not provide information about airway patency, oxygenation, ventilation, or the client's response to airway management.

**CLOSEST DISTRACTOR:** Stable uncomplicated angioedema. A candidate might think the airway is still patent because the client has not yet completely obstructed. However, the clinical findings — stridor, markedly increased respiratory effort, retractions, hypoxemia despite supplemental oxygen, inability to swallow secretions, and restlessness — clearly indicate that the client is in a critical airway emergency, not a stable state.

**NURSING EXAM KEYS REASONING:** The client has crossed the threshold from a potentially manageable situation to a critical airway emergency. The nurse's actions must match the severity. The airway team is at the bedside. Definitive airway management is the priority. Oxygen supports the client but does not solve the problem. The nurse assists with the airway intervention while continuously monitoring the parameters that reflect whether the intervention is succeeding.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When a client with known upper-airway angioedema develops stridor, inability to handle secretions, increasing respiratory effort with retractions, and hypoxemia, the nurse must recognize that complete airway obstruction is imminent. The time for monitoring and preparation has passed. The time for definitive airway intervention has arrived. Delay at this point can be fatal.`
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
      { rowText: 'SpO2 97% with secured airway', rowLabel: 'SpO2 97% with secured airway', correctColumns: [0] },
      { rowText: 'Bilateral ventilation present', rowLabel: 'Bilateral ventilation present', correctColumns: [0] },
      { rowText: 'Respiratory distress resolved', rowLabel: 'Respiratory distress resolved', correctColumns: [0] },
      { rowText: 'HR decreased from 132 to 88/min', rowLabel: 'HR decreased from 132 to 88/min', correctColumns: [0] },
      { rowText: 'Tongue/facial edema remains present', rowLabel: 'Tongue/facial edema remains present', correctColumns: [1] },
      { rowText: 'Recent life-threatening airway angioedema', rowLabel: 'Recent life-threatening airway angioedema', correctColumns: [1] },
      { rowText: 'Lisinopril discontinued', rowLabel: 'Lisinopril discontinued', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Securing the airway has stabilized the immediate threat. But the edema has not instantly disappeared. The client remains at risk until swelling has sufficiently resolved and airway safety can be reassessed.

**Correct — Improvement:**

SpO2 97% with secured airway — The client's oxygenation has improved from 89% despite supplemental oxygen to 97% with ventilatory support. This demonstrates that the definitive airway intervention was effective in restoring adequate gas exchange.

Bilateral ventilation present — Bilateral breath sounds indicate that the secured airway is functioning properly and that both lungs are being ventilated. This confirms that the airway is patent and positioned correctly, and that there is no unilateral complication such as mainstem intubation or pneumothorax.

Respiratory distress resolved with airway support — The client's marked respiratory distress, including increased effort, retractions, and stridor, has resolved now that a definitive airway is in place. This confirms that the airway intervention addressed the underlying problem.

HR decreased from 132 to 88/min — The heart rate has decreased significantly, from 132/min (reflecting sympathetic activation from hypoxemia, anxiety, and the stress of airway compromise) to 88/min. This normalization of heart rate indicates improved oxygenation, reduced sympathetic drive, and overall stabilization.

Lisinopril discontinued — Stopping the suspected offending ACE inhibitor addresses an important preventable exposure. This is a critical action to prevent recurrence of angioedema once the current episode resolves. The medication has been documented as an ACE inhibitor reaction for future avoidance and follow-up, which is an essential component of safe discharge planning.

**Correct — Requires Continued Follow-Up:**

Tongue/facial edema remains present — Although the airway is now secured and the edema is not progressing, the swelling has not resolved. The client remains intubated because the airway is still compromised by residual edema. The nurse must continue to monitor for any change in the degree of swelling. If the edema worsens, it could affect the positioning or patency of the airway device. The timing of extubation will depend on the resolution of swelling and the ability to safely assess the airway around the tube.

Recent life-threatening airway angioedema — A recent episode severe enough to require definitive airway management demands ongoing critical-care monitoring. The client is not out of danger simply because the airway is currently secured. The nurse must monitor for recurrence of angioedema (even with the ACE inhibitor stopped, bradykinin-mediated swelling can persist or recur), complications of intubation and mechanical ventilation, and the overall trajectory of recovery. The absence of new deterioration is good, but it is not the same as complete resolution.

**CLOSEST DISTRACTOR:** Lisinopril discontinued. A candidate might question whether discontinuing the medication belongs in the "Improvement" column because it is an action taken, not a physiological improvement. However, discontinuing the offending agent is a positive outcome of the intervention — it addresses the cause and prevents recurrence. It represents an improvement in the safety of the client's medication regimen. The key is that stopping the suspected trigger is a necessary and correct action that improves the client's overall outlook.

**NURSING EXAM KEYS REASONING:** Evaluation requires the nurse to distinguish between stabilization and resolution. Stabilization (improved SpO2, resolved distress, normalized heart rate, bilateral ventilation) means the immediate life threat has been addressed. However, the underlying problem (angioedema with residual swelling) has not fully resolved. The nurse must recognize both the improvement and the ongoing risks. The client who required an emergent airway for angioedema needs continued monitoring in a critical-care setting until the swelling has sufficiently resolved to allow safe extubation and airway reassessment.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When evaluating outcomes after a life-threatening airway emergency, the nurse should ask: Is the client stable? Yes. Is the client safe to extubate? Not yet. Has the underlying problem resolved? Not completely. What continued monitoring is needed? Observation for swelling resolution, complications of mechanical ventilation, and signs of recurrence. The nurse's evaluative role includes recognizing that stabilization is not the same as recovery, and that continued vigilance is essential until the underlying condition has fully resolved.

**Nursing Exam Keys OVERALL REASONING:** The deterioration in this case followed a dangerous progression: lip swelling → tongue swelling → throat symptoms → voice changes → difficulty swallowing saliva → inability to handle secretions → stridor → reduced air movement → hypoxemia → complete airway obstruction. The mistake would be waiting until the final steps before acting.

**Nursing Exam Keys PRIORITY PEARL:** At 1410, the SpO2 was 97%. Yet the client already had tongue swelling, muffled voice, and difficulty swallowing. Those were the warning signs. By the time SpO2 fell, the airway was much more compromised. A normal SpO2 does not clear the airway. In an upper-airway emergency, listen to the voice, assess the tongue, and determine whether the client can manage secretions.

**Nursing Exam Keys FINAL TAKEAWAY:** When angioedema involves the tongue or throat, ask: Is the swelling progressing? Is the voice changing? Can the client swallow secretions? Is stridor developing? Is air movement decreasing? Do not wait for profound hypoxemia. A difficult airway becomes more difficult as edema progresses. Recognize early. Prepare early. Secure the airway before complete obstruction makes rescue harder.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Whose Voice Changes Before the Oxygen Saturation Falls',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  programType: 'NCLEX-RN',
  difficulty: 'hard',
  scenario: 'A 57-year-old client presents to the emergency department with swelling of the lips and tongue that began several hours after taking a routine home medication. The client says, "My throat feels different, but I can still breathe."',
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 39 — Angioedema / ACE Inhibitor / Upper-Airway Emergency ===');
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
  console.log(`Difficulty: ${caseStudyDoc.difficulty}`);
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
