/**
 * Insert RN Case Study 18: The Trauma Client Whose Oxygenation Worsens Hours Later
 * 
 * Six-Layer Unfolding Case Study — Blunt Chest Trauma / Flail Chest / Pulmonary Contusion
 * SATA, Matrix, Cloze Dropdown, Drag-Drop, Bow-Tie, Matrix
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_FlailChest.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_FlailChest.js --apply       # insert
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// ── All section IDs (every question sees all tabs) ──
const ALL_SECTION_IDS = [
  'layer1-recognize-cues',
  'layer2-analyze-cues',
  'layer3-prioritize-hypotheses',
  'layer4-generate-solutions',
  'layer5-take-action',
  'layer6-evaluate-outcomes'
];

// ── Sections (6 layers) ──
const sections = [
  {
    sectionId: 'layer1-recognize-cues',
    title: 'Recognize Cues',
    content: `Airway patent. Client alert and anxious. HR 118/min, RR 30/min and shallow, BP 132/78 mmHg, SpO2 91% on RA. Severe left-sided chest pain with inspiration. Extensive ecchymosis over left lateral chest. Palpable crepitus over several left ribs. Breath sounds present bilaterally but diminished at left base. A segment of the left chest wall moves inward during inspiration and outward during expiration. No JVD. Trachea midline.`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `Supplemental O2 initiated. Portable CXR confirms fractures of left ribs 4-8, several fractured in more than one location. No large pneumothorax. Prescribed multimodal analgesia. 30 min later: RR 24/min, SpO2 95% with O2, pain decreased from 9/10 to 5/10, can take somewhat deeper breath, paradoxical movement remains visible.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `6 hours later, increasingly restless, worsening SOB. Temp 37.5C, HR 126/min, RR 34/min, BP 128/76 mmHg, SpO2 86% despite O2. Breath sounds present bilaterally. Coarse crackles over left middle and lower lung fields. Coughs up small amount of blood-tinged sputum. Repeat imaging: new patchy alveolar opacities in left lung beneath impact area. Hemoglobin unchanged. Trachea midline.`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `Provider diagnoses significant pulmonary contusion with flail chest. Client awake, follows commands. Prescriptions: escalated O2, aggressive pulmonary hygiene, continued multimodal analgesia, frequent ABGs, continuous pulse oximetry, close monitoring for need for positive-pressure ventilatory support.`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `30 min later, increasingly exhausted. RR 36/min, SpO2 88% despite escalated O2, HR 132/min, BP 118/70 mmHg. Slow to answer questions. Respirations rapid but progressively shallow. Earlier ABG: pH 7.47, PaCO2 31, PaO2 58, HCO3 22. Current ABG: pH 7.28, PaCO2 54, PaO2 55, HCO3 24.`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Transferred to ICU, advanced ventilatory support. 24 hours later: HR 92/min, RR 20/min with support, BP 126/74 mmHg, SpO2 95% on substantially reduced O2. Awake, follows commands. Secretions easier to clear. Repeat ABG: pH 7.39, PaCO2 41, PaO2 82, HCO3 24. Imaging: left-sided opacities less extensive. Breath sounds coarse at left base. Chest pain 4/10, can participate in pulmonary hygiene.`,
    versions: [{ label: 'Evaluate Outcomes', content: '' }]
  }
];

// ── Questions (6 questions, one per layer) ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require the nurse\'s greatest attention because they suggest a significant traumatic chest-wall injury that can impair ventilation?',
    options: [
      'A. Paradoxical movement of a segment of the left chest wall',
      'B. Respiratory rate of 30/min with shallow respirations',
      'C. Severe pain during inspiration',
      'D. Palpable crepitus over multiple ribs',
      'E. SpO2 of 91% on room air',
      'F. Blood pressure of 132/78 mmHg'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

Flail chest occurs when a segment of the chest wall becomes unstable because two or more ribs are fractured in two or more places each. The free-floating segment moves paradoxically — inward during inspiration (when intrathoracic pressure drops and the rest of the chest expands) and outward during expiration (when intrathoracic pressure rises and the rest of the chest contracts). This paradoxical motion impairs the normal mechanics of ventilation because the unstable segment cannot contribute effectively to lung expansion and may even work against it. The underlying pulmonary parenchyma beneath the fracture site is also often injured, further compromising gas exchange. Together, these mechanisms can produce significant ventilatory impairment and hypoxemia.

**Correct**

A. Paradoxical movement of a segment of the left chest wall — This is the hallmark finding of flail chest. It directly demonstrates that a chest-wall segment has lost structural integrity and moves independently of the rest of the thorax. Paradoxical motion confirms that the client has a chest-wall injury capable of impairing ventilation. This is the single most important finding in the entire assessment.

B. Respiratory rate of 30/min with shallow respirations — Tachypnea with shallow breathing indicates that the client is increasing respiratory rate but not achieving effective tidal volume. Each breath is rapid and small, which reduces alveolar ventilation. In flail chest, shallow breathing often develops because deeper breaths cause severe pain and the paradoxical segment makes effective inspiration more difficult. The combination of rapid rate with inadequate depth is a specific pattern of ventilatory impairment.

C. Severe pain during inspiration — Pain promotes splinting, which further reduces tidal volume and prevents effective coughing. In the context of multiple rib fractures, pain is not merely a comfort issue — it directly impairs ventilation and airway clearance. Analgesia is a critical treatment because pain relief allows deeper breathing and more effective pulmonary hygiene.

D. Palpable crepitus over multiple ribs — Crepitus (a grating or crackling sensation on palpation) indicates fractured bone ends moving against each other. Multiple ribs with crepitus supports the diagnosis of multiple rib fractures. In the context of blunt chest trauma, this finding supports the mechanism that produces flail chest.

E. SpO2 of 91% on room air — An oxygen saturation of 91% on room air indicates impaired oxygenation. In a young, previously healthy client, expected SpO2 on room air is approximately 97-99%. A value of 91% demonstrates that gas exchange is already compromised. This is not yet critical hypoxemia, but it confirms that the chest-wall injury is affecting the client\'s ability to maintain adequate oxygenation and requires prompt intervention.

**Incorrect**

F. Blood pressure of 132/78 mmHg — This blood pressure is within an acceptable range and does not indicate circulatory compromise. Flail chest primarily impairs ventilation and oxygenation rather than circulation. The absence of hypotension helps differentiate flail chest from tension pneumothorax, where increasing intrathoracic pressure compresses the great veins and produces obstructive shock. The stable blood pressure is reassuring and does not require immediate intervention for circulatory support.

**CLOSEST DISTRACTOR**

Blood pressure of 132/78 mmHg is the closest distractor because a nurse might instinctively select all vital sign abnormalities. However, the nurse must distinguish between findings that directly indicate the traumatic ventilatory impairment (paradoxical motion, shallow tachypnea, pain, crepitus, hypoxemia) and a currently stable circulatory parameter. Not every abnormal-sounding value is clinically concerning in context.

**NURSING EXAM KEYS REASONING**

The key pattern is paradoxical chest-wall motion + multiple rib fractures + pain + hypoxemia + shallow tachypnea. The client has a blunt chest injury with clear evidence of flail chest. The nurse must recognize this pattern immediately because flail chest impairs ventilation through two mechanisms simultaneously: the unstable chest wall cannot maintain normal inspiratory expansion, and the pain of the fractures prevents effective deep breathing and coughing. The hypoxemia confirms that these mechanical problems are already affecting gas exchange.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

Do not be reassured by a normal blood pressure in a client with flail chest. Flail chest threatens ventilation and oxygenation first. Circulatory compromise may develop later if respiratory failure occurs or if associated injuries are present, but the initial priority is recognizing and addressing the ventilatory impairment.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each intervention, indicate whether it is Appropriate or Not Appropriate.',
    matrixColumns: [
      'Appropriate',
      'Not Appropriate'
    ],
    matrixRows: [
      { rowText: 'Continue prescribed oxygen and closely monitor respiratory status', rowLabel: 'Continue prescribed oxygen and closely monitor respiratory status', correctColumns: [0] },
      { rowText: 'Provide effective analgesia while monitoring respiratory response', rowLabel: 'Provide effective analgesia while monitoring respiratory response', correctColumns: [0] },
      { rowText: 'Encourage pulmonary hygiene as tolerated', rowLabel: 'Encourage pulmonary hygiene as tolerated', correctColumns: [0] },
      { rowText: 'Apply a tight circumferential chest binder to eliminate movement', rowLabel: 'Apply a tight circumferential chest binder to eliminate movement', correctColumns: [1] },
      { rowText: 'Reassess breath sounds and chest expansion frequently', rowLabel: 'Reassess breath sounds and chest expansion frequently', correctColumns: [0] },
      { rowText: 'Maintain continuous or frequent oxygen saturation monitoring', rowLabel: 'Maintain continuous or frequent oxygen saturation monitoring', correctColumns: [0] },
      { rowText: 'Restrict coughing because it may move the fractured ribs', rowLabel: 'Restrict coughing because it may move the fractured ribs', correctColumns: [1] },
      { rowText: 'Monitor for delayed deterioration despite initial improvement', rowLabel: 'Monitor for delayed deterioration despite initial improvement', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

The client has flail chest with initial improvement after oxygen and analgesia. The nurse must now implement supportive interventions while understanding which actions help and which may cause additional harm. The two central management principles for flail chest are: effective pain control to enable deeper breathing and coughing, and vigilant monitoring for delayed pulmonary complications such as pulmonary contusion.

**Correct**

Continue prescribed oxygen and closely monitor respiratory status (Appropriate) — The client has improved but remains at risk. Oxygen supports oxygenation while the nurse monitors for the trend that will determine whether the client is truly stabilizing or will deteriorate again.

Provide effective analgesia while monitoring respiratory response (Appropriate) — Adequate pain relief is essential in flail chest. It allows the client to take deeper breaths, participate in pulmonary hygiene, and reduce splinting. The nurse monitors respiratory status because some analgesics can depress ventilation, but withholding analgesia is more dangerous in this context than providing it.

Encourage pulmonary hygiene as tolerated (Appropriate) — The client has multiple rib fractures and is at risk for atelectasis and retained secretions. Deep breathing, incentive spirometry, and coughing help maintain alveolar expansion and clear secretions. "As tolerated" means the nurse adjusts based on the client\'s pain and respiratory effort.

Reassess breath sounds and chest expansion frequently (Appropriate) — Serial assessment detects evolving complications. Breath sounds may change with developing pulmonary contusion, pneumothorax, or atelectasis. Chest expansion assessment monitors the effectiveness of ventilation.

Maintain continuous or frequent oxygen saturation monitoring (Appropriate) — Pulse oximetry provides real-time data on oxygenation. A falling SpO2 is often the earliest objective sign of clinical deterioration in a client with flail chest.

Monitor for delayed deterioration despite initial improvement (Appropriate) — This is one of the most important nursing actions in flail chest. Pulmonary contusion often worsens over the first 12-24 hours after injury. A client who initially improves may deteriorate significantly as contusion-related pulmonary edema and hemorrhage progress. The nurse must not be falsely reassured by early improvement.

**Incorrect**

Apply a tight circumferential chest binder to eliminate movement (Not Appropriate) — A tight circumferential binder restricts chest-wall expansion and impairs ventilation. While chest binders were historically used for rib fractures, current evidence and guidelines strongly discourage tight circumferential binding because they reduce tidal volume, promote atelectasis, and worsen the ventilatory impairment they are intended to correct. This is the closest distractor because it seems logical to stabilize the flail segment. However, the stabilization must not come at the cost of restricting overall chest expansion.

Restrict coughing because it may move the fractured ribs (Not Appropriate) — Coughing is essential for clearing secretions and preventing atelectasis and pneumonia. While coughing does cause pain with rib fractures, the nurse should support the client\'s chest during coughing (splinting with a pillow or hands) and ensure adequate analgesia rather than prohibiting coughing entirely. Restricting coughing increases the risk of serious pulmonary complications.

**CLOSEST DISTRACTOR**

Apply a tight circumferential chest binder. This is the most tempting incorrect answer because it intuitively seems like the right approach — stabilize the unstable segment. The problem is that circumferential restriction impairs the ventilation that the client desperately needs. Current best practice focuses on pain control and ventilatory support rather than external chest-wall restriction.

**NURSING EXAM KEYS REASONING**

Flail chest management has evolved. The outdated approach was to stabilize the chest wall externally with binders. The current approach is to support ventilation through adequate analgesia, oxygen, pulmonary hygiene, and monitoring for the delayed onset of pulmonary contusion. The nurse should advocate for the client\'s ability to breathe deeply and clear secretions rather than restricting chest-wall motion.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

The nurse must anticipate delayed deterioration. Flail chest is often accompanied by pulmonary contusion, which worsens over hours. The client\'s early improvement with oxygen and analgesia does not mean the danger has passed. The nurse should remain vigilant and communicate any change in respiratory status immediately.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Drop-Down ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The client\'s delayed respiratory deterioration is most consistent with {{blank1}}, caused primarily by {{blank2}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'pulmonary contusion',
          'tension pneumothorax',
          'massive hemothorax'
        ],
        optionsText: '',
        correctAnswer: 'pulmonary contusion'
      },
      {
        key: 'blank2',
        options: [
          'traumatic injury to the alveolar-capillary membrane with pulmonary edema and hemorrhage',
          'progressive accumulation of pressurized pleural air',
          'rapid accumulation of blood in the pleural space'
        ],
        optionsText: '',
        correctAnswer: 'traumatic injury to the alveolar-capillary membrane with pulmonary edema and hemorrhage'
      }
    ],
    correctAnswer: {
      blank1: 'pulmonary contusion',
      blank2: 'traumatic injury to the alveolar-capillary membrane with pulmonary edema and hemorrhage'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

Pulmonary contusion is a bruise of the lung parenchyma caused by blunt chest trauma. The impact forces compress the lung against the chest wall or spine, injuring alveoli, capillaries, and small airways. The critical clinical feature of pulmonary contusion is its delayed onset. The client may initially appear stable and even improve with supportive care, then deteriorate hours later as contusion-related pulmonary edema, alveolar hemorrhage, and inflammatory changes progress within the injured lung tissue. This delayed deterioration is the hallmark that distinguishes pulmonary contusion from immediately life-threatening conditions such as tension pneumothorax.

**Correct**

Pulmonary contusion — The timeline is the key to this diagnosis. The client had flail chest and initially improved with oxygen and analgesia (Layer 2). Six hours later, the client developed worsening dyspnea, increasing restlessness, falling SpO2 (now 86% despite oxygen), coarse crackles over the injured lung, blood-tinged sputum, and new patchy alveolar opacities on imaging directly beneath the impact area. This pattern — initial improvement followed by delayed respiratory deterioration with new alveolar infiltrates in the area of impact — is the classic presentation of pulmonary contusion.

Traumatic injury to the alveolar-capillary membrane with pulmonary edema and hemorrhage — This describes the pathophysiology of pulmonary contusion. The blunt impact damages the alveolar-capillary membrane, allowing fluid and blood to leak into the alveolar spaces and interstitium. This produces alveolar opacities on imaging (visible as the new patchy opacities), crackles on auscultation (air moving through fluid-filled alveoli), blood-tinged sputum (alveolar hemorrhage reaching the airway), and impaired gas exchange (falling SpO2 and worsening dyspnea). The process worsens over hours as edema and hemorrhage accumulate.

**Incorrect**

Tension pneumothorax — Tension pneumothorax produces rapid cardiovascular collapse with hypotension, distended neck veins, tracheal deviation, and absent unilateral breath sounds. This client\'s blood pressure remains stable (128/76 mmHg), the trachea is midline, there is no JVD, and breath sounds are present bilaterally. Additionally, the imaging shows alveolar opacities (parenchymal injury) rather than pleural air accumulation. The gradual deterioration over hours also does not fit the typically rapid progression of tension pneumothorax.

Massive hemothorax — Massive hemothorax would produce dullness to percussion, diminished or absent breath sounds on the affected side, and signs of hypovolemic shock (hypotension, tachycardia) as blood accumulates in the pleural space. This client\'s hemoglobin is unchanged, blood pressure is stable, breath sounds are present bilaterally, and the imaging shows alveolar opacities rather than a large pleural fluid collection. Blood-tinged sputum originates from the alveoli (contusion), not from the pleural space.

**CLOSEST DISTRACTOR**

Tension pneumothorax is the closest distractor because the client has severe respiratory deterioration with falling SpO2 and increasing distress. In a trauma client, tension pneumothorax is always a critical consideration. However, the stable blood pressure, midline trachea, bilateral breath sounds, unchanged hemoglobin, and alveolar (rather than pleural) imaging findings all argue against tension pneumothorax and support pulmonary contusion.

**NURSING EXAM KEYS REASONING**

The timeline is the diagnostic key. Flail chest with initial improvement, then delayed deterioration hours later with new alveolar opacities = pulmonary contusion. The contusion develops because the lung was compressed against the chest wall during impact. The alveolar-capillary membrane is disrupted, and edema and hemorrhage accumulate progressively. The nurse must understand this delayed-onset pattern so that early improvement does not create false reassurance.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

Always correlate the imaging findings with the mechanism of injury. Alveolar opacities directly beneath the impact area point to parenchymal lung injury (contusion), not pleural pathology. The distribution of the imaging abnormality helps distinguish among competing diagnoses.`
  },

  // ── LAYER 4: Generate Solutions — Drag-Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'The client\'s SpO2 falls to 82%, and respiratory distress increases. Place the nursing actions in the order they should be performed.',
    options: [
      'A. Reassess oxygenation, respiratory effort, breath sounds, and mental status after immediate interventions.',
      'B. Notify the rapid-response/critical-care team and prepare for escalation of ventilatory support.',
      'C. Optimize positioning, assess airway patency, and immediately support oxygenation.',
      'D. Review the client\'s response to analgesia and determine whether pain continues to impair ventilation.',
      'E. Continue secretion clearance measures as tolerated without delaying respiratory stabilization.',
      'F. Prepare for transfer to a higher level of care.'
    ],
    correctAnswer: 'Optimize positioning, assess airway patency, and immediately support oxygenation.|Notify the rapid-response/critical-care team and prepare for escalation of ventilatory support.|Continue secretion clearance measures as tolerated without delaying respiratory stabilization.|Reassess oxygenation, respiratory effort, breath sounds, and mental status after immediate interventions.|Review the client\'s response to analgesia and determine whether pain continues to impair ventilation.|Prepare for transfer to a higher level of care.',
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

When a client with known flail chest and pulmonary contusion develops sudden worsening hypoxemia (SpO2 82%), the nurse must act rapidly using airway-breathing-circulation priorities. The underlying pathology is worsening pulmonary contusion with progressive alveolar flooding. The nurse\'s role is to support oxygenation immediately, escalate care appropriately, and avoid any action that delays critical interventions.

**Correct**

1st (C) Optimize positioning, assess airway patency, and immediately support oxygenation — The first priority is always airway and breathing. The nurse positions the client to promote lung expansion (typically high-Fowler\'s or semi-Fowler\'s), confirms the airway is patent, and immediately increases or optimizes oxygen delivery. SpO2 of 82% is significant hypoxemia that requires immediate action. No other intervention takes priority over supporting oxygenation.

2nd (B) Notify the rapid-response/critical-care team and prepare for escalation of ventilatory support — The client has known flail chest with pulmonary contusion and is now deteriorating despite treatment. This client is approaching or may have already reached the point where noninvasive measures are insufficient. Early notification of the rapid-response or critical-care team allows for timely escalation to advanced ventilatory support. The nurse should also prepare equipment for potential intubation or noninvasive positive-pressure ventilation as prescribed.

3rd (E) Continue secretion clearance measures as tolerated without delaying respiratory stabilization — Retained secretions worsen ventilation-perfusion mismatch. The nurse should assist with coughing (supporting the chest to minimize pain), suctioning if needed, and other pulmonary hygiene measures. The phrase "as tolerated" and "without delaying respiratory stabilization" are critical — secretion clearance is important but does not take priority over oxygenation and escalation.

4th (A) Reassess oxygenation, respiratory effort, breath sounds, and mental status after immediate interventions — After implementing the first three actions, the nurse reassesses to determine whether the interventions are working. Is SpO2 improving? Is respiratory effort stabilizing? Are breath sounds changing? Is mental status remaining intact? This reassessment guides the next steps and provides critical information to the incoming team.

5th (D) Review the client\'s response to analgesia and determine whether pain continues to impair ventilation — Pain management is important in flail chest but does not take priority over oxygenation, escalation, or reassessment during acute deterioration. Once the client\'s respiratory status has been addressed and the team is en route, the nurse evaluates whether pain is contributing to shallow breathing and whether additional analgesia may help.

6th (F) Prepare for transfer to a higher level of care — The client with worsening flail chest and pulmonary contusion who is failing noninvasive support will likely require ICU-level care with advanced ventilatory support. Preparation for transfer occurs after immediate stabilization and team notification.

**Incorrect Options**

No options are incorrect in this ordered-response question — all six actions are appropriate. The clinical judgment is in determining the correct sequence.

**CLOSEST DISTRACTOR**

Placing analgesia review (D) or secretion clearance (E) before escalation (B) would be the closest distractor. While both are important, neither is more urgent than notifying the team and preparing for advanced ventilatory support when a client with known pulmonary contusion and flail chest is acutely deteriorating.

**NURSING EXAM KEYS REASONING**

The ordering follows the ABC framework: airway/breathing first (C), then escalation for a deteriorating client (B), then supportive secretion clearance (E), then reassessment (A), then pain evaluation (D), then transfer preparation (F). The nurse does not let important-but-less-urgent actions delay critical interventions.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

In a client with flail chest and pulmonary contusion, a falling SpO2 that does not respond to escalating oxygen is a clear signal that the client may need positive-pressure ventilatory support. The nurse should recognize this threshold and escalate early rather than waiting for complete respiratory collapse.`
  },

  // ── LAYER 5: Take Action — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie. Select: 1 most likely complication, 2 actions to take, 2 parameters to monitor.',
    bowtieCondition: [
      'Acute respiratory failure with ventilatory fatigue',
      'Improving pulmonary contusion',
      'Compensated chronic hypercapnia',
      'Metabolic alkalosis'
    ],
    bowtieActions: [
      'Escalate immediately and prepare for advanced ventilatory support',
      'Maintain respiratory support and continuous monitoring',
      'Reduce oxygen because PaCO2 is elevated',
      'Encourage the client to sleep',
      'Give oral fluids to thin secretions',
      'Delay escalation until PaCO2 exceeds 60 mmHg'
    ],
    bowtieParameters: [
      'Level of consciousness and respiratory effort',
      'ABG and oxygenation trends',
      'Bowel sounds and stool pattern',
      'Serum bilirubin',
      'Visual acuity',
      'Calf circumference'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

The ABG trend is the critical data in this layer. The earlier ABG (Layer 3) showed respiratory alkalosis: pH 7.47, PaCO2 31 mmHg. The client was hyperventilating to compensate for impaired gas exchange from the pulmonary contusion. Now, the ABG shows acute respiratory acidosis: pH 7.28, PaCO2 54 mmHg. The client is still tachypneic (RR 36/min) but the PaCO2 has risen dramatically. This means the client is breathing rapidly but can no longer maintain adequate alveolar ventilation. The respiratory muscles are fatiguing while the pulmonary contusion worsens gas exchange. The combination of rising PaCO2, falling pH, persistent hypoxemia (PaO2 55), and clinical exhaustion defines acute respiratory failure with ventilatory fatigue.

**Correct**

Condition: Acute respiratory failure with ventilatory fatigue — The ABG trend confirms this. The client has shifted from respiratory alkalosis (compensating) to acute respiratory acidosis (decompensating). Despite a respiratory rate of 36/min, the PaCO2 has climbed from 31 to 54 mmHg. The client is breathing rapidly but ineffectively. Mental status is declining (slow to answer questions). Respirations are progressively shallow. These findings together indicate that the client\'s respiratory muscles are tiring and can no longer sustain adequate ventilation despite maximum effort. This is the definition of ventilatory failure.

Escalate immediately and prepare for advanced ventilatory support (Action 1) — The client has acute ventilatory failure. The nurse must notify the provider and the critical-care team immediately and prepare for intubation and mechanical ventilation or noninvasive positive-pressure ventilation as prescribed. This is not a situation where the nurse should continue watching and waiting.

Maintain respiratory support and continuous monitoring (Action 2) — While awaiting the team, the nurse maintains current oxygen therapy and continuous monitoring. Any further deterioration could progress to respiratory arrest. The nurse should ensure that airway equipment is immediately available and that the client\'s respiratory status is assessed continuously.

Level of consciousness and respiratory effort (Parameter 1) — Deteriorating consciousness is an ominous sign in ventilatory failure. As CO2 rises, cerebral vasodilation and increasing somnolence develop. The nurse should frequently assess the client\'s responsiveness and the quality of respiratory effort, not merely the rate.

ABG and oxygenation trends (Parameter 2) — Serial ABGs provide the most definitive information about the trajectory of ventilatory failure. The trend from PaCO2 31 to 54 and pH 7.47 to 7.28 documents the rapid decline. Continuous pulse oximetry provides real-time oxygenation data between ABG draws.

**Incorrect**

Improving pulmonary contusion (Condition distractor) — The client is deteriorating, not improving. The ABG trend demonstrates acute decompensation. This is the closest distractor because the candidate may reason that tachypnea means the client is trying hard and therefore improving. Tachypnea without effective ventilation is a sign of failure, not recovery.

Reduce oxygen because PaCO2 is elevated (Incorrect action) — This is a dangerous misconception. In a client with acute ventilatory failure due to fatigue, the elevated PaCO2 reflects the inability to ventilate adequately, not excessive oxygen administration. Withholding or reducing oxygen from a hypoxemic client (PaO2 55 mmHg) is unsafe.

Encourage the client to sleep (Incorrect action) — The client is becoming somnolent from rising PaCO2, not from a need for rest. Allowing sleep without ventilatory support in a client with ventilatory failure can lead to respiratory arrest.

Give oral fluids to thin secretions (Incorrect action) — The client is in respiratory failure and may need intubation. Oral fluids are not the priority and could create aspiration risk if mental status continues to decline.

Delay escalation until PaCO2 exceeds 60 mmHg (Incorrect action) — Waiting for an arbitrary PaCO2 threshold before escalating is dangerous. The clinical picture — exhaustion, shallow breathing, rising PaCO2, falling pH, declining mental status — already indicates ventilatory failure. The nurse should escalate based on the overall assessment, not a single laboratory value.

Compensated chronic hypercapnia, metabolic alkalosis, bowel sounds, serum bilirubin, visual acuity, and calf circumference are all unrelated to the client\'s acute ventilatory failure.

**CLOSEST DISTRACTOR**

Improving pulmonary contusion. The tachypnea might suggest to some candidates that the client is compensating effectively. However, the ABG trend tells the real story: the client was compensating earlier (PaCO2 31, pH 7.47) but is now decompensating (PaCO2 54, pH 7.28). Tachypnea with a rising PaCO2 means ventilation is failing despite increased effort.

**NURSING EXAM KEYS REASONING**

The most important data point is the ABG trend. Earlier: the client was hyperventilating and maintaining a low PaCO2 (31 mmHg) with an elevated pH (7.47). Now: despite breathing even faster, the PaCO2 has jumped to 54 mmHg and the pH has dropped to 7.28. This transition from respiratory alkalosis to acute respiratory acidosis while the client is still trying to breathe rapidly is the hallmark of ventilatory fatigue and impending respiratory arrest.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

A rising PaCO2 in a tachypneic client is more alarming than a rising PaCO2 in a client who is breathing slowly. If a client is breathing rapidly and still retaining CO2, the respiratory system is failing. The nurse must escalate before the client stops breathing entirely.`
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
      { rowText: 'Client awake and follows commands', rowLabel: 'Client awake and follows commands', correctColumns: [0] },
      { rowText: 'PaCO2 decreased from 54 to 41 mmHg', rowLabel: 'PaCO2 decreased from 54 to 41 mmHg', correctColumns: [0] },
      { rowText: 'pH increased from 7.28 to 7.39', rowLabel: 'pH increased from 7.28 to 7.39', correctColumns: [0] },
      { rowText: 'PaO2 increased to 82 mmHg', rowLabel: 'PaO2 increased to 82 mmHg', correctColumns: [0] },
      { rowText: 'Oxygen requirement substantially decreased', rowLabel: 'Oxygen requirement substantially decreased', correctColumns: [0] },
      { rowText: 'Client can participate in pulmonary hygiene', rowLabel: 'Client can participate in pulmonary hygiene', correctColumns: [0] },
      { rowText: 'Persistent left-basilar coarse breath sounds', rowLabel: 'Persistent left-basilar coarse breath sounds', correctColumns: [1] },
      { rowText: 'Residual pulmonary opacities', rowLabel: 'Residual pulmonary opacities', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

Evaluating outcomes in pulmonary contusion requires the nurse to recognize both the extent of recovery and the expected residual findings. Pulmonary contusion is a parenchymal injury that resolves over days to weeks, not hours. Even when ventilatory support, oxygenation, and acid-base status have improved markedly, the injured lung tissue has not fully healed. The nurse should simultaneously celebrate the meaningful recovery that has occurred and identify the findings that require continued monitoring and care.

**Correct**

Client awake and follows commands (Improvement) — Earlier, the client was slow to answer questions and increasingly exhausted, reflecting hypercapnia and ventilatory fatigue. Now the client is awake and follows commands, indicating restored cerebral function as PaCO2 has normalized and oxygenation has improved.

PaCO2 decreased from 54 to 41 mmHg (Improvement) — This is a major improvement. The PaCO2 has returned to the normal range (35-45 mmHg), indicating that ventilatory support is now providing effective alveolar ventilation. The ventilatory failure identified in Layer 5 has been successfully treated.

pH increased from 7.28 to 7.39 (Improvement) — The pH has returned to the normal range, confirming resolution of the acute respiratory acidosis. This correlates directly with the improved PaCO2 and indicates that the acid-base disturbance has been corrected.

PaO2 increased to 82 mmHg (Improvement) — The PaO2 has improved substantially from the critical value of 55 mmHg in Layer 5. While not yet fully normalized, a PaO2 of 82 mmHg represents adequate oxygenation, especially with reduced oxygen support. This demonstrates that gas exchange is improving as the contusion begins to resolve.

Oxygen requirement substantially decreased (Improvement) — Reaching adequate oxygenation on substantially reduced oxygen support is stronger evidence of improvement than achieving the same SpO2 on increasing oxygen. It demonstrates that the client\'s lungs are becoming more effective at gas exchange.

Client can participate in pulmonary hygiene (Improvement) — The client\'s ability to actively participate in deep breathing, coughing, and incentive spirometry indicates meaningful recovery. Earlier, the client was too exhausted and dyspneic to cooperate. Active participation also helps prevent ongoing atelectasis and promotes further recovery.

**Incorrect (Requires Continued Follow-Up)**

Persistent left-basilar coarse breath sounds (Requires Continued Follow-Up) — Coarse breath sounds indicate retained secretions or persistent parenchymal abnormality in the contused region. Pulmonary contusion does not resolve within 24 hours. The nurse should continue pulmonary hygiene, monitor for changes in breath sounds, and assess for signs of evolving infection (fever, increasing secretions, returning leukocytosis). The presence of residual crackles does not mean treatment has failed, but it does mean the client requires continued respiratory care.

Residual pulmonary opacities (Requires Continued Follow-Up) — The imaging shows that opacities are less extensive but still present. Pulmonary contusion typically resolves over 3-7 days, sometimes longer. Residual opacities are expected at 24 hours and do not indicate treatment failure. However, the nurse should ensure that the opacities continue to decrease on follow-up imaging and that no new opacities or complications (such as pneumonia or ARDS) develop.

**CLOSEST DISTRACTOR**

The two "Requires Continued Follow-Up" findings could be mistakenly classified as "Improvement" by a candidate who focuses only on the fact that opacities are "less extensive" or breath sounds are merely "coarse" rather than absent. However, the question asks whether each finding represents improvement or requires continued follow-up. Persistent abnormalities in a recovering client represent both partial improvement and the need for ongoing monitoring. The nurse must hold both ideas simultaneously.

**NURSING EXAM KEYS REASONING**

Compare the critical point (Layer 5) with the recovery point (Layer 6). Critical point: PaCO2 54, pH 7.28, PaO2 55, exhausted, slow to respond, RR 36 with shallow breathing, SpO2 88%. Recovery point: PaCO2 41, pH 7.39, PaO2 82, awake and following commands, RR 20 with support, SpO2 95% on reduced O2. The direction of change is overwhelmingly positive. But the contused lung has not fully healed, and the nurse should not assume recovery is complete.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

Recovery from pulmonary contusion is measured in days, not hours. The nurse should recognize the substantial improvement that advanced ventilatory support has produced while understanding that the client remains at risk for complications including nosocomial pneumonia, delayed resolution of contusion, and recurrent respiratory deterioration if ventilatory support is weaned too aggressively.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Trauma Client Whose Oxygenation Worsens Hours Later',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  difficulty: 'hard',
  scenario: `A 38-year-old client is rushed to the ED after a high-speed MVC. Restrained driver, driver's side impact, ~20 min extrication. PMH: hypertension, mild intermittent asthma. Takes amlodipine daily and uses albuterol occasionally. On arrival: "My left chest hurts every time I breathe." Extensive bruising across left lateral chest wall.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Case Study 18 — Flail Chest / Pulmonary Contusion ===');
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
