/**
 * Insert RN Case Study 34: The Postoperative Client Who Keeps Falling Asleep
 * 
 * Six-Layer Unfolding Case Study — Obstructive Sleep Apnea / Opioid-Induced Ventilatory Impairment
 * SATA, Matrix, Cloze Dropdown, SATA, Drag-Drop (Ordered), Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_OSA_Opioid.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_OSA_Opioid.js --apply       # insert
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
    content: `MEDICAL HISTORY
Procedure: Abdominal surgery earlier today
Chronic conditions: Obstructive sleep apnea, obesity, hypertension
Home respiratory therapy: CPAP during sleep
Opioid tolerance: No chronic opioid use
Smoking history: None
Postoperative status: Receiving opioid analgesia

MEDICATION ADMINISTRATION RECORD — through 2300
2100 — Acetaminophen administered
2200 — Hydromorphone IV administered for severe incisional pain
2300 — Hydromorphone IV administered for persistent severe pain

NURSES' NOTES — 2315
Client sleeping and snoring loudly. Awakens when name is called repeatedly but falls asleep again during conversation. Speech is slightly slurred. Respirations become shallow during sleep with repeated pauses followed by snorting respirations.

VITAL SIGNS — 2315
Temperature: 36.8°C
Heart rate: 82/min
Respiratory rate: 9/min
Blood pressure: 112/68 mmHg
SpO2: 93% on 2 L/min nasal cannula`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `NURSES' NOTES — 2320 (Updated)
Client arouses briefly to repeated verbal stimulation. When awake, takes several deeper breaths, then quickly falls asleep and resumes shallow respirations. No wheezing or stridor noted.

VITAL SIGNS
2315 — HR 82/min, RR 9/min, BP 112/68 mmHg, SpO2 93% on 2 L
2320 — HR 78/min, RR 8/min, BP 108/64 mmHg, SpO2 94% on 3 L

RESPIRATORY MONITORING — 2320
Respiratory pattern: Shallow with intermittent apnea
End-tidal CO2: 62 mmHg
Capnography waveform: Present; prolonged periods of hypoventilation
SpO2: 94% on supplemental oxygen
Breath sounds: Bilateral; diminished at bases
Airway secretions: Minimal`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `NURSES' NOTES — 2330
Client now responds only to vigorous stimulation. Respiratory effort remains shallow. Recurrent obstructive pauses continue during sleep.

VITAL SIGNS — 2330
Heart rate: 72/min
Respiratory rate: 6/min
Blood pressure: 102/60 mmHg
SpO2: 92% on supplemental O2

RESPIRATORY MONITORING — 2330
EtCO2: 68 mmHg
Respiratory pattern: Markedly depressed
Apneic episodes: Increasing

ABG RESULTS — 2330
pH: 7.25
PaCO2: 64 mmHg
PaO2: 72 mmHg
HCO3: 27 mEq/L`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `PROVIDER/EMERGENCY ORDERS — 2332
Hold additional opioid doses
Administer prescribed naloxone
Support airway and ventilation; escalate as needed
Continuous ECG, SpO2, and capnography
Repeat naloxone as clinically prescribed based on response
Notify rapid-response/critical-care team`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `Naloxone is administered.
Five minutes later, the client becomes more alert.

NURSES' NOTES — 2337
Client opens eyes spontaneously and answers questions. Respiratory depth improves. Client reports severe incisional pain.

VITAL SIGNS — 2337
Heart rate: 90/min
Respiratory rate: 14/min
Blood pressure: 124/72 mmHg
SpO2: 96% on O2

RESPIRATORY MONITORING — 2337
EtCO2: 48 mmHg and decreasing
Apnea: No current episode
Respiratory depth: Improved
Sedation: Awake but drowsy`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `The client remains under close observation.

NURSES' NOTES — 0100
Client awake when approached and easily arousable from sleep. No prolonged apnea observed during current monitoring period. Pain controlled at a tolerable level using revised multimodal plan.

VITAL SIGNS — 0100
Heart rate: 84/min
Respiratory rate: 16/min
Blood pressure: 122/70 mmHg
SpO2: 95% on prescribed support

RESPIRATORY MONITORING — 0100
EtCO2: 42 mmHg
Respiratory pattern: Regular
Depth: Adequate
Prolonged apnea: None observed

ABG RESULTS — 0100
pH: 7.38 (was 7.25 at 2330)
PaCO2: 43 mmHg (was 64 at 2330)
PaO2: 86 mmHg (was 72 at 2330)
HCO3: 25 mEq/L (was 27 at 2330)

MEDICATION ADMINISTRATION RECORD — Updated
Previous IV opioid regimen: Held/reassessed
Multimodal analgesia: Implemented as prescribed
Naloxone: Administered earlier; continued monitoring for recurrent depression`,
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
      'A. RR 9/min',
      'B. Increasing somnolence',
      'C. Repeated respiratory pauses during sleep',
      'D. Shallow respirations',
      'E. Recent IV opioid administration',
      'F. Temperature 36.8°C'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Recognition of converging risk factors for opioid-induced ventilatory impairment in a postoperative client with obstructive sleep apnea.

This client has several factors converging on the same danger: OSA + postoperative state + opioid exposure + increasing sedation + impaired ventilation.

**Correct:**

A. RR 9/min — Bradypnea after opioid administration is concerning for opioid-induced ventilatory impairment. A respiratory rate of 9/min is below the normal adult range of 12–20/min and suggests that the opioid is already depressing the central respiratory drive.

B. Increasing somnolence — Sedation may precede severe respiratory compromise. The client falls asleep during conversation and is difficult to arouse. This is a warning sign that opioid effects on the central nervous system are progressing and may soon affect the brainstem respiratory centers.

C. Repeated respiratory pauses during sleep — OSA already predisposes the client to recurrent upper-airway obstruction during sleep. When combined with opioid-induced depression of respiratory drive and pharyngeal muscle tone, these pauses represent a heightened risk of prolonged apnea and hypoventilation.

D. Shallow respirations — The client may not be generating adequate minute ventilation. Shallow tidal volumes combined with a low respiratory rate result in dangerously reduced alveolar ventilation, even if the client appears to be "breathing."

E. Recent IV opioid administration — Opioids suppress respiratory drive and increase risk in a vulnerable postoperative client. The client received two doses of IV hydromorphone within one hour (2200 and 2300) and has no chronic opioid tolerance. This dosing pattern in an opioid-naive client with OSA is a high-risk combination.

**Incorrect:**

F. Temperature 36.8°C — A temperature of 36.8°C (98.2°F) is within the normal range and does not explain the acute respiratory deterioration. There is no evidence of hypothermia or infection at this point.

**NURSING EXAM KEYS REASONING:** Do not assess opioid safety using the pain score alone. The critical question is not whether the pain is controlled — it is whether the client can stay awake and breathe adequately. In a postoperative client with OSA receiving repeated IV opioids, the nurse must recognize that increasing somnolence, bradypnea, shallow respirations, and apneic pauses are interconnected warning signs of the same process: progressive opioid-induced ventilatory impairment compounded by upper-airway obstruction.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** When multiple findings point toward the same dangerous trajectory, the nurse must recognize the pattern rather than evaluating each finding in isolation. The cluster — opioid exposure, falling respiratory rate, increasing sedation, and apneic pauses in a client with OSA — should trigger immediate escalation before the client progresses to respiratory arrest.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'Classify each finding as Supports Hypoventilation or Potentially Reassuring but Does Not Exclude Hypoventilation.',
    matrixColumns: [
      'Supports Hypoventilation',
      'Potentially Reassuring but Does Not Exclude Hypoventilation'
    ],
    matrixRows: [
      { rowText: 'EtCO2 62 mmHg', rowLabel: 'EtCO2 62 mmHg', correctColumns: [0] },
      { rowText: 'RR 8/min', rowLabel: 'RR 8/min', correctColumns: [0] },
      { rowText: 'Shallow respirations', rowLabel: 'Shallow respirations', correctColumns: [0] },
      { rowText: 'Recurrent apnea', rowLabel: 'Recurrent apnea', correctColumns: [0] },
      { rowText: 'Increasing somnolence', rowLabel: 'Increasing somnolence', correctColumns: [0] },
      { rowText: 'SpO2 94% on supplemental oxygen', rowLabel: 'SpO2 94% on supplemental oxygen', correctColumns: [1] },
      { rowText: 'Bilateral breath sounds', rowLabel: 'Bilateral breath sounds', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** The pulse oximeter is not measuring ventilation. Supplemental oxygen can maintain an acceptable SpO2 while CO2 continues accumulating.

**Correct — Supports Hypoventilation:**

EtCO2 62 mmHg — An end-tidal CO2 of 62 mmHg is significantly elevated (normal 35–45 mmHg). This is a direct, real-time indicator of inadequate alveolar ventilation and CO2 retention. It confirms that the client is hypoventilating regardless of the oxygen saturation.

RR 8/min — A respiratory rate of 8/min is well below the normal adult range and directly supports the diagnosis of hypoventilation. The rate has also decreased from 9/min at 2315, indicating worsening ventilatory impairment.

Shallow respirations — Shallow tidal volumes mean that each breath moves less air in and out of the alveoli. Combined with bradypnea, this dramatically reduces minute ventilation and directly contributes to CO2 accumulation.

Recurrent apnea — Episodes of apnea represent periods of zero ventilation. Even brief pauses, when recurrent, further reduce effective minute ventilation and accelerate CO2 retention.

Increasing somnolence — Worsening sedation indicates that CO2 is accumulating to levels that are depressing the central nervous system (CO2 narcosis). As hypercapnia worsens, consciousness declines, which further impairs the client's ability to maintain adequate spontaneous ventilation — a vicious cycle.

**Correct — Potentially Reassuring but Does Not Exclude Hypoventilation:**

SpO2 94% on supplemental oxygen — The saturation number appears acceptable, but it is being measured while the client receives supplemental oxygen (now at 3 L/min, up from 2 L/min). Oxygen can improve the saturation while doing nothing to reverse opioid-induced suppression of ventilation. The client may be oxygenating adequately while simultaneously retaining dangerous levels of CO2. This is a critical distinction: oxygenation and ventilation are related but they are not the same thing.

Bilateral breath sounds — The presence of bilateral breath sounds indicates that air is moving into both lungs and there is no obvious large-airway obstruction, pneumothorax, or pleural effusion. This is reassuring in that it excludes certain acute pulmonary catastrophes. However, it does not exclude hypoventilation. Air can be moving bilaterally with each shallow, slow breath while total alveolar ventilation remains grossly inadequate.

**NURSING EXAM KEYS REASONING:** The closest distractor is SpO2 94%. That number looks comfortable. But it is being measured while the client receives supplemental oxygen. Oxygen can improve the saturation while doing nothing to reverse opioid-induced suppression of ventilation. Oxygenation and ventilation are related — but they are not the same thing.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** A nurse who relies on pulse oximetry alone in a postoperative client receiving opioids will miss the most dangerous problem. Capnography (EtCO2) provides direct, real-time information about ventilation. In opioid-induced ventilatory impairment, the SpO2 may remain near-normal for a prolonged period while CO2 silently accumulates to life-threatening levels. The nurse must monitor ventilation, not just oxygenation.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client's deterioration is most consistent with {{blank1}}, with the client's {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'acute hypercapnic respiratory failure from opioid-induced ventilatory impairment',
          'acute pulmonary embolism',
          'postoperative bacterial pneumonia'
        ],
        optionsText: '',
        correctAnswer: 'acute hypercapnic respiratory failure from opioid-induced ventilatory impairment'
      },
      {
        key: 'blank2',
        options: [
          'obstructive sleep apnea increasing vulnerability to recurrent upper-airway obstruction during sedation',
          'hypertension preventing adequate ventilation',
          'surgical incision producing primary respiratory acidosis'
        ],
        optionsText: '',
        correctAnswer: 'obstructive sleep apnea increasing vulnerability to recurrent upper-airway obstruction during sedation'
      }
    ],
    correctAnswer: {
      blank1: 'acute hypercapnic respiratory failure from opioid-induced ventilatory impairment',
      blank2: 'obstructive sleep apnea increasing vulnerability to recurrent upper-airway obstruction during sedation'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** The client is no longer merely "sleepy after pain medicine." The client has RR 6/min, PaCO2 64 mmHg, pH 7.25, increasing apnea, and markedly depressed consciousness. This is acute ventilatory failure.

**Correct:**

Blank 1: Acute hypercapnic respiratory failure from opioid-induced ventilatory impairment. Opioids depress the central respiratory drive in the medulla. The client has received two doses of IV hydromorphone within one hour and has no chronic opioid tolerance. The result is progressive depression of respiratory rate and tidal volume, leading to inadequate alveolar ventilation, CO2 retention (PaCO2 64 mmHg), and respiratory acidosis (pH 7.25). This is the classic presentation of opioid-induced hypercapnic respiratory failure.

Blank 2: Obstructive sleep apnea increasing vulnerability to recurrent upper-airway obstruction during sedation. The client has a documented history of OSA and uses CPAP at home. OSA predisposes to collapse of the upper airway during sleep. When opioids cause sedation, pharyngeal muscle tone decreases further, compounding the airway obstruction that OSA already produces. The combination of central respiratory drive depression (from opioids) and peripheral upper-airway obstruction (from OSA exacerbated by sedation) creates a synergistic impairment of ventilation.

**Incorrect:**

Acute pulmonary embolism — PE typically produces tachypnea rather than profound bradypnea. It would not explain the temporal relationship to opioid administration, the progressive sedation, or the ABG pattern of pure respiratory acidosis without a significant A-a gradient widening beyond what is expected.

Postoperative bacterial pneumonia — Pneumonia does not explain the abrupt somnolence, RR 6/min, and worsening hypercapnia shortly after repeated IV opioid administration. Pneumonia typically presents with fever, productive cough, tachypnea, and crackles rather than profound central sedation and shallow breathing.

Hypertension preventing adequate ventilation — Hypertension does not impair ventilation. This option has no physiological basis in the context of the client's presentation.

Surgical incision producing primary respiratory acidosis — While surgical pain can cause splinting and shallow breathing, the degree of respiratory failure seen here (pH 7.25, PaCO2 64, RR 6) far exceeds what would be expected from incisional pain alone, especially given the temporal relationship to repeated opioid dosing.

**NURSING EXAM KEYS REASONING:** Ask: What changed before the client deteriorated? Repeated opioid doses are a major clue. The client went from RR 9/min to 8/min to 6/min over 15 minutes, with a parallel rise in EtCO2 from 62 to 68 mmHg and a falling pH. The timeline directly corresponds to opioid absorption and peak effect.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The nurse must connect the temporal sequence: repeated IV opioid doses → worsening sedation → declining respiratory rate → rising CO2 → falling pH → decreasing responsiveness. When the pieces fit this pattern, the diagnosis is opioid-induced ventilatory failure. The presence of OSA does not change the primary diagnosis; it explains why the client is more vulnerable than a patient without OSA would be.`
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'Which nursing actions are appropriate?',
    options: [
      'A. Administer prescribed naloxone and evaluate respiratory response.',
      'B. Support airway and ventilation while emergency assistance is mobilized.',
      'C. Continue capnography and frequent sedation assessment.',
      'D. Administer another opioid dose to prevent acute withdrawal.',
      'E. Hold additional opioid administration.',
      'F. Anticipate recurrent respiratory depression after initial improvement.'
    ],
    correctAnswer: ['A', 'B', 'C', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** Emergency management of opioid-induced ventilatory failure integrates naloxone administration with ongoing airway support, monitoring, and anticipation of recurrence.

**Correct:**

A. Administer prescribed naloxone and evaluate respiratory response — Naloxone is a competitive opioid antagonist that reverses opioid effects on the central nervous system, including respiratory depression. It is the definitive pharmacologic treatment for opioid-induced ventilatory impairment. The nurse must administer the prescribed dose and then evaluate whether respiratory rate, depth, and consciousness improve. Response may be partial or complete, and the dose may need to be repeated.

B. Support airway and ventilation while emergency assistance is mobilized — Antagonist administration does not replace ABC management. The nurse must ensure the airway is patent, positioning is appropriate, and ventilation is supported (maneuvers, BMV, or advanced airway if needed) while additional help is being called. Naloxone takes time to work, and the client may not respond fully or immediately.

C. Continue capnography and frequent sedation assessment — The nurse must follow ventilation, oxygenation, and consciousness continuously. Capnography provides real-time EtCO2 monitoring, which reflects ventilation directly. Frequent sedation assessment detects recurrent opioid effects. Monitoring does not stop after naloxone is given — it becomes more important because the client may deteriorate again.

E. Hold additional opioid administration — Additional opioid administration would worsen the current emergency. The client is in acute ventilatory failure caused by opioid effects. Continuing to administer the causative agent is unsafe. The provider has explicitly ordered to hold additional opioid doses.

F. Anticipate recurrent respiratory depression after initial improvement — Naloxone's duration of action may be shorter than that of the causative opioid (hydromorphone has a half-life of 2–3 hours, while naloxone's duration may be 30–90 minutes depending on the dose and route). This means the client may improve initially and then re-sedate and re-develop respiratory depression when the naloxone wears off while the opioid is still present. The nurse must plan for this possibility.

**Incorrect:**

D. Administer another opioid dose to prevent acute withdrawal — This is unsafe in a client with severe opioid-induced respiratory depression. The priority is restoring adequate ventilation, not preventing withdrawal. The client received only two postoperative doses and is not chronically opioid-dependent, so acute withdrawal is not an immediate concern. Administering another opioid dose to a client in respiratory failure from opioids would be life-threatening.

**NURSING EXAM KEYS REASONING:** Naloxone is not the entire plan. The priority is to restore adequate breathing. Naloxone is one component of a broader response that includes airway management, continuous monitoring, holding the offending agent, and preparing for recurrence. The nurse who gives naloxone and then steps back is making a clinical judgment error.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The nurse must think beyond the initial reversal. The dangerous period is not just before naloxone — it is the hours after naloxone, when the opioid may outlast the antagonist. Continued monitoring, a plan for recurrence, and communication with the team about the risk are all part of safe management.`
  },

  // ── LAYER 5: Take Action — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'The client asks for more IV hydromorphone because the incision now hurts severely. Place the nursing actions in priority order.',
    options: [
      'A. Continue close respiratory and sedation monitoring.',
      'B. Reassess pain characteristics and intensity.',
      'C. Maintain the opioid hold and communicate the recent respiratory emergency.',
      'D. Collaborate on a safer multimodal pain-management plan.',
      'E. Reassess whether prescribed OSA-related positive-airway-pressure therapy can be safely resumed as clinically appropriate.',
      'F. Document the event, interventions, and response.'
    ],
    correctAnswer: 'A|C|B|D|E|F',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** The client's pain matters. But the client just experienced life-threatening ventilatory impairment. Safety takes priority over immediately treating the pain with the same strategy that contributed to the emergency.

**Correct Sequence:**

1st (A) Continue close respiratory and sedation monitoring — Initial improvement after naloxone may not persist. The client's respiratory rate has improved from 6/min to 14/min and EtCO2 is decreasing, but the opioid (hydromorphone) is still present in the body and may outlast the naloxone effect. The first and ongoing priority is to ensure ventilation remains adequate. Monitoring must continue without interruption.

2nd (C) Maintain the opioid hold and communicate the recent respiratory emergency — The nurse must prevent immediate re-exposure to the agent that caused the crisis. The client is requesting more hydromorphone, and the nurse must clearly communicate to the team (and potentially to the client, with appropriate framing) that a respiratory emergency has occurred and that the opioid must remain held. This protects the client from another episode of ventilatory failure.

3rd (B) Reassess pain characteristics and intensity — Once safety is secured through ongoing monitoring and the opioid hold, the nurse addresses the client's pain complaint by performing a thorough reassessment. What type of pain is it? How severe? What was the client's preoperative pain regimen? This assessment informs the plan for alternative analgesia.

4th (D) Collaborate on a safer multimodal pain-management plan — Based on the pain reassessment, the nurse works with the provider and pharmacy team to develop a plan that controls pain while minimizing respiratory risk. Multimodal analgesia may include non-opioid medications (acetaminophen, NSAIDs if appropriate), regional anesthesia, and lower doses of opioids if absolutely necessary — always with enhanced monitoring given the OSA diagnosis.

5th (E) Reassess whether prescribed OSA-related positive-airway-pressure therapy can be safely resumed as clinically appropriate — The client uses CPAP at home for OSA. In the postoperative setting, positive-airway-pressure therapy may help maintain upper-airway patency during sleep and reduce the risk of recurrent obstructive events. The nurse assesses whether the client can safely use the device given the current clinical status and available orders.

6th (F) Document the event, interventions, and response — Documentation is essential but is performed after the immediate clinical priorities are addressed. The nurse documents the respiratory emergency, all interventions performed (including naloxone administration, airway support, and monitoring), the client's response, communication with the team, the revised pain management plan, and ongoing monitoring requirements.

**NURSING EXAM KEYS REASONING:** Immediately treating severe pain with another opioid may feel compassionate and appropriate. But the same client just had RR 6, PaCO2 64, pH 7.25, and severe somnolence. The pain plan must now be redesigned around both analgesia and respiratory safety.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The key prioritization principle is that safety precedes comfort. The nurse who immediately gives another opioid to treat pain in a client who just required naloxone for respiratory failure is repeating the error that caused the crisis. Monitoring, communication, and a redesigned pain plan come before comfort. The nurse must also recognize that OSA management (CPAP) is a relevant part of the safety plan in this context.`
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
      { rowText: 'RR increased from 6 to 16/min', rowLabel: 'RR increased from 6 to 16/min', correctColumns: [0] },
      { rowText: 'PaCO2 decreased from 64 to 43 mmHg', rowLabel: 'PaCO2 decreased from 64 to 43 mmHg', correctColumns: [0] },
      { rowText: 'pH increased from 7.25 to 7.38', rowLabel: 'pH increased from 7.25 to 7.38', correctColumns: [0] },
      { rowText: 'EtCO2 decreased to 42 mmHg', rowLabel: 'EtCO2 decreased to 42 mmHg', correctColumns: [0] },
      { rowText: 'Client easily arousable', rowLabel: 'Client easily arousable', correctColumns: [0] },
      { rowText: 'No prolonged apnea currently observed', rowLabel: 'No prolonged apnea currently observed', correctColumns: [0] },
      { rowText: 'History of OSA', rowLabel: 'History of OSA', correctColumns: [1] },
      { rowText: 'Recent naloxone reversal for opioid-induced respiratory depression', rowLabel: 'Recent naloxone reversal for opioid-induced respiratory depression', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept:** The client's ventilation has improved substantially. But improvement does not eliminate the underlying risk.

**Correct — Improvement:**

RR increased from 6 to 16/min — The respiratory rate has returned to the normal adult range (12–20/min), demonstrating that central respiratory drive has been restored. This is a direct indicator that the opioid effect has been sufficiently reversed and the client is ventilating adequately.

PaCO2 decreased from 64 to 43 mmHg — CO2 has been cleared effectively. A PaCO2 of 43 mmHg is within the normal range (35–45 mmHg), indicating that alveolar ventilation is now adequate to match metabolic CO2 production. The normalization of PaCO2 is the most definitive evidence that ventilatory failure has resolved.

pH increased from 7.25 to 7.38 — The pH has returned to the normal range (7.35–7.45), indicating that the acute respiratory acidosis has resolved. This confirms that the hypercapnia was the cause of the acidosis and that effective ventilation has been restored.

EtCO2 decreased to 42 mmHg — End-tidal CO2 is now within the normal range (35–45 mmHg), corroborating the ABG finding of normalized PaCO2. Capnography provides continuous confirmation of adequate ventilation.

Client easily arousable — The client is now awake when approached and easily arousable from sleep, indicating that CO2 narcosis has resolved. Consciousness is a sensitive clinical indicator of adequate ventilation in opioid-induced ventilatory impairment.

No prolonged apnea currently observed — The absence of prolonged apneic episodes indicates that both central respiratory drive and upper-airway patency have improved. This is particularly important in a client with OSA, where obstructive events are a baseline risk.

**Correct — Requires Continued Follow-Up:**

History of OSA — The client still has OSA. This is a chronic condition that does not resolve with naloxone or improved ventilation. The client remains at elevated risk for upper-airway obstruction during sleep, especially if sedation recurs. OSA is a permanent vulnerability that must be factored into all future pain management and sedation plans.

Recent naloxone reversal for opioid-induced respiratory depression — The client recently required naloxone for severe opioid-induced ventilatory impairment. This is a critical safety event. Respiratory depression may recur depending on the duration and amount of opioid exposure relative to the reversal agent. Naloxone's effect may wear off while hydromorphone is still active. Continued surveillance for recurrent sedation, bradypnea, and rising CO2 is essential. Additionally, the client's pain management plan must be permanently adjusted to prevent recurrence.

**NURSING EXAM KEYS REASONING:** The dangerous progression was: OSA → Postoperative opioid exposure → Respiratory drive decreases → Upper-airway obstruction worsens during sleep → Breaths become slow and shallow → Alveolar ventilation decreases → CO2 accumulates → PaCO2 rises → pH falls → Consciousness decreases → Respiratory arrest becomes possible. Improvement addresses the acute episode but does not eliminate the underlying vulnerabilities.

**Nursing Exam Keys CLINICAL JUDGMENT POINT:** The most deceptive number in this case was SpO2 94% on oxygen. Meanwhile, RR was 8, EtCO2 was 62, and the client could barely stay awake. The nurse must remember that not every respiratory emergency begins with a terrible oxygen saturation. Sometimes the earliest and most dangerous problem is ventilation. In a postoperative client receiving opioids — especially one with OSA — watch closely for the cascade: increasing sedation → slower respiratory rate → shallower breaths → apnea → rising EtCO2/PaCO2 → respiratory acidosis → declining consciousness. Do not treat the pulse oximeter. Treat the patient.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Postoperative Client Who Keeps Falling Asleep',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 58-year-old client is recovering after abdominal surgery and has a history of obstructive sleep apnea. During the night shift, the nurse notices that the client is increasingly difficult to keep awake.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 34 — OSA / Opioid-Induced Ventilatory Impairment ===');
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
  console.log('Program: NCLEX-RN');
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
