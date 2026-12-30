/**
 * Insert RN Case Study: Acute Pulmonary Edema / Heart Failure / Noninvasive Ventilation
 * 
 * 6-Layer NGN Case Study with Highlight, Matrix (3-col), Cloze Dropdown, SATA, Matrix (2-col), Bow-Tie.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_PulmEdema.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_PulmEdema.js --apply       # insert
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
    sectionId: 'layer1-recognize-cues',
    title: 'Recognize Cues',
    content: `A 72-year-old client is brought to the emergency department by ambulance after awakening suddenly with severe shortness of breath. The client has a history of hypertension, coronary artery disease, heart failure with reduced ejection fraction, chronic kidney disease, and type 2 diabetes mellitus. The client normally takes carvedilol, lisinopril, furosemide, and insulin. During medication reconciliation, the spouse quietly tells the nurse that the client has missed several doses of furosemide during the past week because frequent urination makes it difficult to leave the house. For the past 3 days, the client has also been taking an over-the-counter anti-inflammatory medication for knee pain. The spouse reports that the client slept sitting in a recliner for the previous 2 nights because, "He said lying flat made him feel like he was drowning." Tonight, the client awakened approximately 90 minutes after falling asleep and rushed to an open window trying to breathe. On arrival, the client is sitting upright on the stretcher and repeatedly says, "Don't lay me down."

NURSES' NOTES

History of heart failure with reduced ejection fraction
Missed several doses of furosemide during the past week
Recent over-the-counter NSAID use for 3 days
Increasing orthopnea — slept in recliner for 2 nights, could not lie flat
Sudden awakening with severe dyspnea approximately 90 minutes after falling asleep
Client refuses to lie flat
Respiratory rate: 34/min
Heart rate: 118/min
Blood pressure: 186/104 mmHg
SpO2: 84% on room air
Diffuse bilateral crackles on auscultation
Pink-tinged frothy sputum
Jugular venous distention
2+ bilateral ankle edema`,
    versions: [{ label: 'Recognize Cues', content: '' }]
  },
  {
    sectionId: 'layer2-analyze-cues',
    title: 'Analyze Cues',
    content: `The client is positioned upright. Supplemental oxygen has been initiated.

Portable chest radiograph: bilateral perihilar and diffuse interstitial-alveolar opacities consistent with pulmonary edema. Cardiac silhouette is enlarged. No pleural effusion.

Laboratory results:
BNP: 1,480 pg/mL
Creatinine: 2.0 mg/dL (baseline 1.4 mg/dL)
Potassium: 4.8 mEq/L
High-sensitivity troponin: mildly elevated

The client remains severely dyspneic and appears anxious.`,
    versions: [{ label: 'Analyze Cues', content: '' }]
  },
  {
    sectionId: 'layer3-prioritize-hypotheses',
    title: 'Prioritize Hypotheses',
    content: `Twenty minutes later, the client appears exhausted.

Respiratory rate: 38/min
Heart rate: 124/min
Blood pressure: 178/98 mmHg
SpO2: 87% despite high-concentration oxygen

The client speaks only 2 to 3 words between breaths.

Accessory muscle use is prominent.

Diffuse crackles are auscultated throughout both lung fields.

Arterial blood gas (on high-concentration oxygen):
pH: 7.29
PaCO2: 52 mmHg
PaO2: 58 mmHg
HCO3: 24 mEq/L`,
    versions: [{ label: 'Prioritize Hypotheses', content: '' }]
  },
  {
    sectionId: 'layer4-generate-solutions',
    title: 'Generate Solutions',
    content: `The provider prescribes the following:

Noninvasive positive-pressure ventilation (NIPPV)
IV loop diuretic
IV vasodilator per blood pressure parameters
Continuous ECG and pulse oximetry monitoring
Strict intake and output monitoring
Repeat arterial blood gas
Urinary catheterization if required

The client is awake, cooperative, and follows instructions.`,
    versions: [{ label: 'Generate Solutions', content: '' }]
  },
  {
    sectionId: 'layer5-take-action',
    title: 'Take Action',
    content: `Forty-five minutes after initiating NIPPV:

SpO2: 94%
Respiratory rate: 24/min
Heart rate: 102/min
Blood pressure: 142/82 mmHg

The client appears less restless.

Urine output: 375 mL in the past 45 minutes.

The client now speaks in complete sentences.

Repeat arterial blood gas:
pH: 7.37
PaCO2: 42 mmHg
PaO2: 76 mmHg
HCO3: 24 mEq/L

The client reports new lightheadedness.

When the NIPPV mask is briefly removed, the nurse notes dry lips.`,
    versions: [{ label: 'Take Action', content: '' }]
  },
  {
    sectionId: 'layer6-evaluate-outcomes',
    title: 'Evaluate Outcomes',
    content: `Six hours later, the client has been weaned from NIPPV to low-flow oxygen.

Temperature: 36.9°C
Heart rate: 86/min
Respiratory rate: 18/min
Blood pressure: 124/72 mmHg
SpO2: 95% on 2 L nasal cannula

The client is awake and oriented.
The client is able to recline to approximately 30 degrees.

Crackles are now limited to the bases bilaterally.
Jugular venous distention has decreased.
Ankle edema: 1+ bilateral.
Urine output has been adequate.

Potassium: 3.2 mEq/L

The client reports mild weakness and states, "My heart feels like it skips."`,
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

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — Highlight ──
  {
    type: 'highlight',
    questionText: `History of heart failure with reduced ejection fraction
Missed several doses of furosemide during the past week
Recent over-the-counter NSAID use for 3 days
Increasing orthopnea — slept in recliner for 2 nights, could not lie flat
Sudden awakening with severe dyspnea approximately 90 minutes after falling asleep
Client refuses to lie flat
Respiratory rate: 34/min
Heart rate: 118/min
Blood pressure: 186/104 mmHg
SpO2: 84% on room air
Diffuse bilateral crackles on auscultation
Pink-tinged frothy sputum
Jugular venous distention
2+ bilateral ankle edema

Highlight the 6 findings that most strongly support acute cardiogenic pulmonary edema with significant volume congestion.`,
    correctAnswer: 'Increasing orthopnea — slept in recliner for 2 nights, could not lie flat|SpO2: 84% on room air|Diffuse bilateral crackles on auscultation|Pink-tinged frothy sputum|Jugular venous distention|2+ bilateral ankle edema',
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

Acute cardiogenic pulmonary edema develops when elevated pulmonary capillary hydrostatic pressure forces fluid from the pulmonary vasculature into the alveolar space. In left-sided heart failure with reduced ejection fraction, the left ventricle cannot effectively pump forward. Pressure backs up through the left atrium and into the pulmonary veins and capillaries. When pulmonary capillary pressure exceeds oncotic pressure and the capacity of the pulmonary lymphatics, transudative fluid accumulates in the interstitium and eventually floods the alveoli. This impairs gas exchange, producing hypoxemia. Volume overload from missed diuretic doses and NSAID-mediated sodium and water retention further increases preload and worsens pulmonary congestion. The nurse must recognize the constellation of findings that directly reflects pulmonary fluid accumulation and systemic volume excess.

**Correct**

1. Increasing orthopnea — Orthopnea is a classic sign of pulmonary congestion secondary to left-sided heart failure. When the client lies flat, venous return from the lower extremities and abdomen increases. Additional blood returns to the right heart and is pumped into the pulmonary circulation. In a client with impaired left ventricular function, the increased pulmonary blood volume further elevates pulmonary capillary pressure and worsens alveolar fluid accumulation. The client perceives this as a sensation of drowning when supine. Progression from being able to lie flat to requiring a recliner and then to sudden awakening with severe dyspnea demonstrates a worsening trajectory of pulmonary congestion. This is a cardinal symptom of decompensated heart failure and directly reflects the pathophysiology of volume overload in the setting of impaired left ventricular function.

2. SpO2 84% on room air — Severe hypoxemia results from alveolar flooding. When fluid fills the alveoli, oxygen cannot diffuse effectively across the alveolar-capillary membrane. Ventilation-perfusion mismatch worsens as flooded alveoli are ventilated but not effectively perfused, and intrapulmonary shunting develops as blood passes through nonventilated fluid-filled alveoli without participating in gas exchange. An SpO2 of 84% on room air indicates significant impairment of oxygenation and requires immediate intervention. This finding directly reflects the physiologic consequence of pulmonary edema.

3. Diffuse bilateral crackles — Crackles are produced when collapsed or fluid-filled small airways and alveoli pop open during inspiration. In cardiogenic pulmonary edema, increased pulmonary capillary pressure causes fluid to transude into the interstitium and alveoli throughout both lung fields. The crackles are therefore typically bilateral and diffuse rather than focal. This auscultatory finding is one of the most direct physical examination indicators of alveolar fluid accumulation and is highly characteristic of cardiogenic pulmonary edema.

4. Pink-tinged frothy sputum — This is a classic and highly specific finding in acute cardiogenic pulmonary edema. The pink discoloration reflects the presence of blood-tinged fluid that has transuded from the pulmonary capillaries into the airways. The frothy quality occurs because the proteinaceous fluid is churned by ventilation, creating air-liquid interfaces that produce foam. This finding strongly supports that alveolar flooding has occurred and that the pulmonary capillary hydrostatic pressure is significantly elevated.

5. Jugular venous distention — JVD reflects elevated central venous pressure. In the context of left-sided heart failure with pulmonary edema, JVD indicates that elevated pulmonary pressures are contributing to right ventricular dysfunction or that volume overload has increased systemic venous return and right-sided filling pressures. It is a direct indicator of systemic and central venous congestion and supports that the client has significant volume overload contributing to the current decompensation.

6. 2+ bilateral ankle edema — Peripheral edema reflects systemic venous congestion and sodium and water retention. In heart failure, activation of the renin-angiotensin-aldosterone system and antidiuretic hormone promotes sodium and water reabsorption. When the client misses furosemide doses and adds an NSAID that further impairs renal sodium excretion, total body sodium and water increase. This excess volume manifests as peripheral edema and also contributes to increased preload and pulmonary congestion. The bilateral ankle edema therefore supports significant systemic volume overload.

**Incorrect**

History of heart failure with reduced ejection fraction — While this is critical context that establishes why the client is at risk, it is a historical element rather than an acute physical finding. The question asks which findings support the current acute presentation of pulmonary edema with volume congestion. The history explains susceptibility but does not itself demonstrate that pulmonary edema is actively occurring.

Missed several doses of furosemide — This explains the precipitating cause of the acute decompensation but is not a physical examination finding. It helps the nurse understand why the client's condition worsened. However, it is not a clinical finding that independently supports the diagnosis of pulmonary edema.

Recent NSAID use — NSAIDs inhibit prostaglandin synthesis in the kidneys, reduce renal blood flow, and promote sodium and water retention. This explains a contributing factor but is not a physical assessment finding of pulmonary edema.

Sudden awakening with severe dyspnea — Paroxysmal nocturnal dyspnea is an important symptom, but it overlaps significantly with orthopnea. Orthopnea is the more directly discriminating finding because it explicitly describes the inability to lie flat due to pulmonary congestion. The sudden awakening is the consequence, whereas orthopnea describes the underlying positional relationship.

Client refuses to lie flat — This is a behavioral manifestation related to orthopnea. The increasing orthopnea finding already captures the physiologic reason the client cannot lie flat. The behavioral refusal is derived from the same underlying mechanism.

Respiratory rate 34/min — Tachypnea is an important compensatory response to hypoxemia and is clinically significant. However, tachypnea is nonspecific. Many acute respiratory conditions can produce tachypnea. The six selected findings more directly establish the specific pathophysiology of cardiogenic pulmonary edema with volume congestion.

Heart rate 118/min — Tachycardia is a sympathetic response to hypoxemia, anxiety, pain, and physiologic stress. While clinically important, it is nonspecific and does not independently confirm cardiogenic pulmonary edema.

Blood pressure 186/104 mmHg — Severe hypertension contributes to increased afterload and may worsen left ventricular dysfunction. It is clinically relevant and requires treatment. However, hypertension alone does not confirm pulmonary edema. The finding becomes significant in context with the other selected findings.

**CLOSEST DISTRACTOR**

Heart rate 118/min and respiratory rate 34/min. Both are abnormal and clinically important. However, neither is specific to cardiogenic pulmonary edema. The candidate must select the six findings that most strongly and specifically support the diagnosis. Crackles, pink frothy sputum, hypoxemia, orthopnea, JVD, and peripheral edema together create the classic pattern of acute decompensated heart failure with pulmonary edema and volume overload. Tachycardia and tachypnea support the clinical significance of the situation but are less specific for the underlying diagnosis.

**NURSING EXAM KEYS REASONING**

The chain of causation in this client is: missed furosemide doses and NSAID use leading to sodium and water retention, increased intravascular volume, increased venous return and preload, impaired left ventricular function unable to handle the increased volume, pressure backing up into the pulmonary circulation, pulmonary capillary hydrostatic pressure exceeding oncotic pressure, fluid transudation into the interstitium and alveoli, impaired gas exchange, hypoxemia, and the characteristic physical findings of crackles, pink frothy sputum, orthopnea, JVD, and peripheral edema. The six selected findings directly reflect the physiologic consequences of this chain.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

When a client with known heart failure presents with acute respiratory distress, the nurse should immediately consider acute cardiogenic pulmonary edema. The strongest indicators are bilateral crackles, pink frothy sputum, severe hypoxemia, orthopnea, and evidence of systemic volume overload. These findings together form a recognizable pattern that should prompt rapid intervention including upright positioning, oxygen, and notification of the provider. The nurse should also explore precipitating factors such as medication nonadherence and over-the-counter medications that can worsen heart failure.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (3 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it primarily Supports Cardiogenic Pulmonary Edema, is Nonspecific/Requires Correlation, or Does Not Support the Current Respiratory Problem.',
    matrixColumns: [
      'Supports Cardiogenic Pulmonary Edema',
      'Nonspecific / Requires Correlation',
      'Does Not Support'
    ],
    matrixRows: [
      { rowText: 'Bilateral diffuse pulmonary opacities', rowLabel: 'Bilateral diffuse pulmonary opacities', correctColumns: [0] },
      { rowText: 'BNP 1,480 pg/mL', rowLabel: 'BNP 1,480 pg/mL', correctColumns: [0] },
      { rowText: 'Jugular venous distention', rowLabel: 'Jugular venous distention', correctColumns: [0] },
      { rowText: 'Creatinine 2.0 mg/dL', rowLabel: 'Creatinine 2.0 mg/dL', correctColumns: [1] },
      { rowText: 'Bilateral peripheral edema', rowLabel: 'Bilateral peripheral edema', correctColumns: [0] },
      { rowText: 'Mildly elevated troponin', rowLabel: 'Mildly elevated troponin', correctColumns: [1] },
      { rowText: 'Pink frothy sputum', rowLabel: 'Pink frothy sputum', correctColumns: [0] },
      { rowText: 'Potassium 4.8 mEq/L', rowLabel: 'Potassium 4.8 mEq/L', correctColumns: [2] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

The nurse must interpret diagnostic and physical findings in the context of the clinical presentation. Not every abnormal laboratory value directly supports the diagnosis of cardiogenic pulmonary edema. Some findings are specific to the condition, others are nonspecific and require clinical correlation, and some are clinically relevant but do not directly explain the current respiratory problem.

**Correct**

Bilateral diffuse pulmonary opacities — Supports Cardiogenic Pulmonary Edema. The chest radiograph showing bilateral perihilar and diffuse interstitial-alveolar opacities in a client with known heart failure, acute dyspnea, crackles, and pink frothy sputum is highly characteristic of pulmonary edema. The perihilar distribution with butterfly or bat-wing pattern is a classic radiographic appearance. This finding directly supports the diagnosis.

BNP 1,480 pg/mL — Supports Cardiogenic Pulmonary Edema. B-type natriuretic peptide is released primarily by ventricular myocardium in response to ventricular wall stretch and increased filling pressures. A BNP of 1,480 pg/mL is markedly elevated and strongly supports a cardiac cause for the client's respiratory symptoms. In the acute setting, BNP levels above 400 pg/mL are generally considered highly suggestive of heart failure as the cause of dyspnea. This finding helps distinguish cardiogenic from noncardiogenic causes of pulmonary edema.

Jugular venous distention — Supports Cardiogenic Pulmonary Edema. JVD reflects elevated central venous pressure and systemic venous congestion. In a client with acute pulmonary edema, JVD supports that the respiratory findings are part of a broader picture of cardiac decompensation with both pulmonary and systemic congestion.

Bilateral peripheral edema — Supports Cardiogenic Pulmonary Edema. Bilateral ankle edema reflects systemic volume overload and venous congestion. In the setting of known heart failure with acute pulmonary symptoms, peripheral edema supports that the client has significant total-body fluid excess that is contributing to both systemic congestion and increased preload worsening pulmonary congestion.

Pink frothy sputum — Supports Cardiogenic Pulmonary Edema. This is a highly specific clinical finding. The pink coloration reflects transudation of blood-tinged fluid from pulmonary capillaries into the airways. The frothy quality reflects the proteinaceous fluid being aerated. This finding is strongly associated with acute cardiogenic pulmonary edema.

Creatinine 2.0 mg/dL — Nonspecific / Requires Correlation. The creatinine is elevated above baseline, which suggests worsening renal function. This is clinically relevant because the client has chronic kidney disease and has been taking an NSAID, which can further impair renal perfusion through prostaglandin inhibition. The elevated creatinine also has implications for medication dosing and diuretic response. However, an elevated creatinine does not independently diagnose or exclude cardiogenic pulmonary edema. It requires clinical correlation. The worsening renal function may also be contributing to the client's fluid overload because the kidneys are less able to excrete sodium and water effectively.

Mildly elevated troponin — Nonspecific / Requires Correlation. Troponin elevation in the setting of acute heart failure can result from demand ischemia. The severely increased left ventricular filling pressures, elevated wall stress, tachycardia, and hypertension all increase myocardial oxygen demand. If coronary perfusion cannot keep pace, myocardial injury can occur even without acute coronary artery occlusion. Therefore, a mildly elevated troponin in this context may reflect type 2 myocardial injury rather than acute myocardial infarction. The finding requires correlation with the clinical picture, ECG findings, and symptom assessment. It is clinically important but does not independently confirm or exclude cardiogenic pulmonary edema.

Potassium 4.8 mEq/L — Does Not Support. A potassium of 4.8 mEq/L is within the normal or near-normal range. While it will be important to monitor during diuretic therapy, the current value does not support the diagnosis of acute pulmonary edema or explain any aspect of the current respiratory emergency. It is a relevant baseline for future comparison as the client receives treatment.

**CLOSEST DISTRACTOR**

Mildly elevated troponin as Nonspecific/Requires Correlation. The candidate might be tempted to place this in Supports Cardiogenic Pulmonary Edema because troponin elevation indicates myocardial injury and the client has cardiac disease. However, the question asks what primarily supports cardiogenic pulmonary edema. Troponin elevation has many causes and does not specifically confirm that the respiratory presentation is due to pulmonary edema. It could also be seen with acute coronary syndrome, pulmonary embolism, myocarditis, or sepsis. The correct classification is therefore Nonspecific/Requires Correlation.

**NURSING EXAM KEYS REASONING**

When interpreting findings, the nurse should group them into three categories. Findings that directly establish the diagnosis: bilateral pulmonary opacities, markedly elevated BNP, JVD, peripheral edema, and pink frothy sputum. Findings that are relevant but require clinical correlation: elevated creatinine and mildly elevated troponin. Findings that are within normal limits or do not contribute to the current diagnosis: potassium 4.8 mEq/L. This structured approach helps the nurse build a clear clinical picture and avoid overinterpreting nonspecific abnormalities.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

Do not assume every abnormal laboratory value confirms the suspected diagnosis. A mildly elevated troponin in a client with acute decompensated heart failure likely reflects demand ischemia rather than acute coronary syndrome. However, the nurse should never dismiss it. The finding requires correlation with the ECG, symptoms, and clinical trajectory. Elevated creatinine is clinically important because it may affect diuretic responsiveness and medication safety, but it does not directly explain the pulmonary edema.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: 'The client is developing {{blank1}} related primarily to {{blank2}}.',
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'acute hypoxemic and hypercapnic respiratory failure',
          'compensated chronic respiratory acidosis',
          'isolated metabolic acidosis'
        ],
        optionsText: '',
        correctAnswer: 'acute hypoxemic and hypercapnic respiratory failure'
      },
      {
        key: 'blank2',
        options: [
          'severe alveolar flooding with impaired gas exchange and increasing ventilatory fatigue',
          'acute bronchial smooth-muscle constriction',
          'excessive renal bicarbonate loss'
        ],
        optionsText: '',
        correctAnswer: 'severe alveolar flooding with impaired gas exchange and increasing ventilatory fatigue'
      }
    ],
    correctAnswer: {
      blank1: 'acute hypoxemic and hypercapnic respiratory failure',
      blank2: 'severe alveolar flooding with impaired gas exchange and increasing ventilatory fatigue'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

This client's respiratory status has significantly deteriorated over the first 20 minutes of emergency care. The ABG demonstrates both severe hypoxemia (PaO2 58 mmHg on high-concentration oxygen) and hypercapnia (PaCO2 52 mmHg) with acidosis (pH 7.29). The client has progressed from acute hypoxemic respiratory failure to combined hypoxemic and hypercapnic respiratory failure. This shift from low PaCO2 to rising PaCO2 indicates that the client's ventilatory reserve is failing. The client can no longer maintain adequate alveolar ventilation despite maximal respiratory effort.

**Correct**

Blank 1: Acute hypoxemic and hypercapnic respiratory failure — The ABG shows a PaO2 of 58 mmHg on high-concentration oxygen, which confirms severe hypoxemic respiratory failure. The PaCO2 has risen to 52 mmHg, indicating that the client is also retaining carbon dioxide. The pH of 7.29 indicates acute respiratory acidosis. Therefore, the client now has both hypoxemic and hypercapnic components. Earlier in the presentation, the client likely had a low PaCO2 from hyperventilation. The rise in PaCO2 over 20 minutes despite high-concentration oxygen signals ventilatory decompensation. The client is becoming too fatigued to maintain the increased work of breathing required to overcome the fluid-filled alveoli. This is a critical transition because it indicates the client may soon be unable to sustain spontaneous ventilation.

Blank 2: Severe alveolar flooding with impaired gas exchange and increasing ventilatory fatigue — The primary mechanism is cardiogenic pulmonary edema causing fluid to fill the alveoli. This produces severe ventilation-perfusion mismatch and intrapulmonary shunting, causing hypoxemia that is refractory to supplemental oxygen. At the same time, the fluid-filled lungs are stiff and noncompliant. The client must generate greatly increased respiratory effort to maintain ventilation. With a respiratory rate of 38/min, prominent accessory muscle use, and the ability to speak only 2 to 3 words between breaths, the client is approaching respiratory muscle fatigue. When the respiratory muscles fatigue, alveolar ventilation decreases, PaCO2 rises, and pH falls. The combination of worsening hypoxemia and rising PaCO2 defines the transition from compensation to decompensation.

**Incorrect**

Compensated chronic respiratory acidosis — This would present with an elevated PaCO2 but a normal or near-normal pH due to renal retention of bicarbonate. This client has an acute pH of 7.29 with a normal HCO3 of 24 mEq/L. The normal bicarbonate confirms that this is an acute process without renal compensation. There is nothing in the client's history to suggest chronic CO2 retention.

Isolated metabolic acidosis — The pH is low, but the primary problem is respiratory. The PaCO2 is elevated and the bicarbonate is normal, which is the pattern of acute respiratory acidosis. If this were a primary metabolic acidosis, the PaCO2 would be decreased from respiratory compensation.

Acute bronchial smooth-muscle constriction — This describes the pathophysiology of bronchospasm as in asthma or COPD exacerbation. This client's problem is alveolar flooding from pulmonary edema, not bronchial constriction. While bronchospasm can cause hypoxemia and hypercapnia, the mechanism and physical findings would differ. The diffuse crackles, pink frothy sputum, and bilateral pulmonary opacities point to fluid in the alveoli rather than airway narrowing.

Excessive renal bicarbonate loss — This would cause metabolic acidosis with a low HCO3. The client's bicarbonate is normal at 24 mEq/L. There is no evidence of renal bicarbonate wasting.

**CLOSEST DISTRACTOR**

Compensated chronic respiratory acidosis for blank 1. The candidate may note the elevated PaCO2 and recognize a respiratory acidosis. However, the pH of 7.29 is clearly abnormal, and the HCO3 is normal, which means this is an uncompensated acute respiratory acidosis, not a compensated chronic condition. In compensated chronic respiratory acidosis, the kidneys retain bicarbonate over days to weeks, returning the pH toward normal while the PaCO2 remains elevated. The normal bicarbonate here rules out compensation.

**NURSING EXAM KEYS REASONING**

Follow the ABG pattern: low pH + high PaCO2 + normal HCO3 = acute respiratory acidosis. Add the severe hypoxemia (PaO2 58 on high FiO2), and the client has acute hypoxemic and hypercapnic respiratory failure. The clinical significance is the trend. Earlier, the client was hyperventilating with a presumed low PaCO2. Now PaCO2 is 52. This rise means the client is tiring. When a client with pulmonary edema transitions from hyperventilation to CO2 retention, it signals that respiratory muscle fatigue is developing. This is the point at which noninvasive or invasive ventilatory support becomes urgent. The nurse should recognize this transition because it changes the clinical priority from oxygen supplementation to ventilatory support.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

The rising PaCO2 in a client who was previously hyperventilating is a dangerous sign. It indicates that the client is losing the ability to maintain adequate alveolar ventilation. This transition from compensation to decompensation is a critical juncture. The nurse should anticipate the need for assisted ventilation and ensure that NIPPV or intubation equipment is immediately available. Do not wait for complete respiratory arrest to escalate support.`
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'Which interventions should the nurse implement or anticipate? Select all that apply.',
    options: [
      'A. Initiate prescribed noninvasive positive-pressure ventilation and closely assess tolerance',
      'B. Administer the prescribed IV loop diuretic and monitor response',
      'C. Administer prescribed vasodilator therapy while closely monitoring blood pressure',
      'D. Place the client flat to improve venous return',
      'E. Monitor urine output, electrolytes, respiratory status, and hemodynamic response',
      'F. Encourage large amounts of oral fluid to increase renal perfusion'
    ],
    correctAnswer: ['A', 'B', 'C', 'E'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

The treatment of acute cardiogenic pulmonary edema targets several simultaneous problems: alveolar fluid must be mobilized, preload must be reduced, afterload must be optimized, ventilatory support must address hypoxemia and hypercapnia, and the nurse must continuously monitor the client's response. The nurse should understand not only what to do but why each intervention is needed and what adverse effects to watch for.

**Correct**

A. Initiate prescribed NIPPV and closely assess tolerance — NIPPV delivers positive pressure during both inspiration and expiration. During inspiration, positive pressure augments alveolar ventilation and improves oxygenation. During expiration, positive end-expiratory pressure helps keep fluid-filled alveoli open, reduces preload by decreasing venous return, and reduces afterload by reducing transmural pressure across the left ventricle. In acute cardiogenic pulmonary edema, NIPPV can improve oxygenation, reduce the work of breathing, decrease the need for intubation, and support hemodynamics. The nurse should closely assess tolerance, monitor for mask discomfort, claustrophobia, aspiration risk, skin breakdown, and hemodynamic changes. The client must be cooperative and able to protect the airway. This client is awake, cooperative, and follows instructions, making NIPPV appropriate.

B. Administer the prescribed IV loop diuretic and monitor response — Furosemide or another IV loop diuretic is a cornerstone of treatment for acute cardiogenic pulmonary edema with volume overload. The diuretic promotes rapid diuresis, reducing intravascular volume and preload. As preload decreases, pulmonary capillary hydrostatic pressure falls, and fluid is reabsorbed from the alveoli back into the pulmonary vasculature and eventually excreted. The nurse should monitor urine output, blood pressure, heart rate, respiratory status, and electrolytes. A rapid diuresis can cause hypotension, electrolyte shifts, and intravascular volume depletion. The nurse should ensure IV access is functional and report inadequate diuretic response.

C. Administer prescribed vasodilator therapy while closely monitoring blood pressure — Vasodilators such as nitroglycerin reduce preload by venous dilation and can reduce afterload by arterial dilation at higher doses. Reducing preload further decreases pulmonary capillary hydrostatic pressure, helping to mobilize alveolar fluid. Reducing afterload decreases the resistance the left ventricle must overcome, improving forward output. This client's blood pressure is 178/98 mmHg, which allows for vasodilator therapy. However, the nurse must monitor blood pressure closely because excessive vasodilation can cause hypotension, especially when combined with the diuretic and NIPPV, both of which also reduce preload. The vasodilator should be titrated according to the prescribed blood pressure parameters.

E. Monitor urine output, electrolytes, respiratory status, and hemodynamic response — Continuous monitoring is essential because multiple interventions are occurring simultaneously. Urine output reflects diuretic effectiveness and renal perfusion. Electrolyte monitoring is critical because loop diuretics cause potassium loss, and hypokalemia increases the risk of dysrhythmias, especially in a client receiving cardiac monitoring. Respiratory status monitoring assesses the response to NIPPV and the overall trajectory of the pulmonary edema. Hemodynamic monitoring tracks blood pressure response to the combined effects of NIPPV, diuretics, and vasodilators. The nurse integrates all of these parameters to evaluate whether the treatment plan is effective and to detect complications early.

**Incorrect**

D. Place the client flat to improve venous return — This is dangerous. The client has acute cardiogenic pulmonary edema with pulmonary congestion. Placing the client flat increases venous return from the lower extremities, which increases right ventricular output, increases pulmonary blood flow, and further elevates pulmonary capillary hydrostatic pressure. This would worsen alveolar flooding and dyspnea. The client has repeatedly stated, "Don't lay me down," and has a clear history of orthopnea. The client must remain upright or in high Fowler's position to reduce venous return and decrease pulmonary congestion. This option is contraindicated.

F. Encourage large amounts of oral fluid to increase renal perfusion — This would worsen the client's condition. The client is already volume-overloaded from missed diuretic doses and NSAID use. Administering additional oral fluid would increase intravascular volume, increase preload, and worsen pulmonary congestion. While maintaining adequate hydration is important in many conditions, this client's primary problem is fluid excess. The goal is to remove fluid, not add more. The client may receive IV fluid only if specifically prescribed for a clear indication, but encouraging large oral intake is contraindicated.

**CLOSEST DISTRACTOR**

Option D: Place the client flat. In some hypovolemic or shock states, placing the client flat can improve venous return and cardiac output. A candidate who does not distinguish between hypovolemic shock and volume-overloaded cardiogenic pulmonary edema might select this option. The critical distinction is that this client's problem is too much volume, not too little. In volume overload, the priority is to reduce venous return, not increase it. The client's own behavior of insisting on an upright position is a clinical cue that supine positioning worsens the respiratory distress.

**NURSING EXAM KEYS REASONING**

The treatment of acute cardiogenic pulmonary edema can be summarized as: reduce preload (diuretics, NIPPV, vasodilators, upright positioning), reduce afterload (vasodilators), support oxygenation and ventilation (NIPPV, oxygen), and continuously monitor response. The nurse should simultaneously implement, assess, and communicate. Each intervention has potential adverse effects that require vigilance. Diuretics can cause hypotension, hypokalemia, and dehydration. Vasodilators can cause hypotension. NIPPV can cause skin breakdown, aspiration, or intolerance. The nurse weaves these interventions together while watching for complications and evaluating the overall trajectory.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

In acute cardiogenic pulmonary edema, the nurse must simultaneously think about reducing fluid volume, supporting respiratory function, and preventing complications. Never place a client with pulmonary edema flat — this worsens the problem by increasing venous return and pulmonary congestion. The client's own complaint of inability to lie flat is a critical cue that should guide positioning. The nurse should also anticipate that aggressive diuresis will affect potassium levels and monitor accordingly.`
  },

  // ── LAYER 5: Take Action — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it suggests Therapeutic Improvement or Requires Additional Follow-Up.',
    matrixColumns: [
      'Therapeutic Improvement',
      'Requires Additional Follow-Up'
    ],
    matrixRows: [
      { rowText: 'SpO2 increased to 94%', rowLabel: 'SpO2 increased to 94%', correctColumns: [0] },
      { rowText: 'RR decreased from 38 to 24/min', rowLabel: 'RR decreased from 38 to 24/min', correctColumns: [0] },
      { rowText: 'Client speaks in complete sentences', rowLabel: 'Client speaks in complete sentences', correctColumns: [0] },
      { rowText: 'PaCO2 decreased from 52 to 42 mmHg', rowLabel: 'PaCO2 decreased from 52 to 42 mmHg', correctColumns: [0] },
      { rowText: 'pH increased from 7.29 to 7.37', rowLabel: 'pH increased from 7.29 to 7.37', correctColumns: [0] },
      { rowText: 'Urine output 375 mL in 45 minutes', rowLabel: 'Urine output 375 mL in 45 minutes', correctColumns: [0] },
      { rowText: 'New lightheadedness', rowLabel: 'New lightheadedness', correctColumns: [1] },
      { rowText: 'Dry lips', rowLabel: 'Dry lips', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

The nurse must evaluate the response to treatment by comparing current findings with the prior assessment. Effective treatment of acute cardiogenic pulmonary edema with NIPPV, diuretics, and vasodilators should produce improvement in oxygenation, ventilation, acid-base status, hemodynamics, and urine output. At the same time, the nurse must recognize new findings that may represent adverse effects of treatment or developing complications.

**Correct**

SpO2 increased to 94% — Therapeutic Improvement. The oxygen saturation has improved from 87% on high-concentration oxygen to 94% on NIPPV. This indicates that alveolar ventilation and gas exchange are improving as pulmonary fluid is mobilized and positive pressure supports oxygenation.

RR decreased from 38 to 24/min — Therapeutic Improvement. The respiratory rate has decreased substantially. Combined with improved oxygenation and the ability to speak in complete sentences, this reflects decreased work of breathing and improved respiratory mechanics rather than fatigue. A falling respiratory rate must always be interpreted in context. A falling rate with worsening hypoxemia and somnolence would indicate fatigue. A falling rate with improved oxygenation, improved mental status, and the ability to speak in complete sentences indicates genuine improvement.

Client speaks in complete sentences — Therapeutic Improvement. Previously the client could speak only 2 to 3 words between breaths. The ability to speak in complete sentences indicates that the respiratory distress has decreased sufficiently to allow normal speech patterns. This is a meaningful clinical indicator of improvement in both ventilation and the client's subjective experience of dyspnea.

PaCO2 decreased from 52 to 42 mmHg — Therapeutic Improvement. The PaCO2 has returned to the normal range. This is critically important because the earlier elevated PaCO2 indicated ventilatory decompensation. The improvement to 42 mmHg demonstrates that NIPPV is effectively supporting alveolar ventilation and that the client's ventilatory fatigue has partially resolved. The client is no longer retaining carbon dioxide.

pH increased from 7.29 to 7.37 — Therapeutic Improvement. The pH has returned to the normal range. The earlier acidosis was caused by acute hypercapnia from ventilatory failure. As NIPPV improved ventilation and PaCO2 decreased, the respiratory acidosis resolved. A normal pH with a normal PaCO2 and normal HCO3 indicates that the acid-base disturbance has been corrected.

Urine output 375 mL in 45 minutes — Therapeutic Improvement. This represents a robust diuretic response, averaging approximately 8.3 mL/min. Effective diuresis is reducing intravascular volume, which decreases preload and pulmonary capillary hydrostatic pressure. This helps mobilize fluid from the alveoli back into the circulation for renal excretion. The strong urine output is one of the most direct indicators that the diuretic is working and that volume overload is being corrected.

New lightheadedness — Requires Additional Follow-Up. The client is receiving NIPPV, IV loop diuretic, and IV vasodilator simultaneously. All three interventions can reduce blood pressure. NIPPV decreases venous return. The diuretic reduces intravascular volume. The vasodilator decreases systemic vascular resistance. The client's blood pressure has decreased from 178/98 to 142/82 mmHg. While 142/82 mmHg is not critically low, the new lightheadedness may indicate that blood pressure is falling toward a level that compromises cerebral perfusion. The nurse should assess the blood pressure trend, evaluate the client's orthostatic status, ensure adequate monitoring, and notify the provider if lightheadedness persists or worsens. The nurse should also assess whether the vasodilator dose needs adjustment.

Dry lips — Requires Additional Follow-Up. NIPPV delivers continuous airflow through a tightly fitted mask. This can cause oral and nasal mucosal drying. While dry lips may seem minor, significant oral drying can cause discomfort that reduces tolerance of NIPPV. The nurse should provide oral care, lip moisturizer, and ensure the humidification system on the NIPPV circuit is functioning. If the client becomes intolerant of the mask because of discomfort, the therapeutic benefit of NIPPV could be compromised. This is a nursing intervention opportunity to maintain treatment adherence.

**CLOSEST DISTRACTOR**

RR decreased from 38 to 24/min. A candidate might worry that a falling respiratory rate could represent fatigue rather than improvement. This is a valid concern in respiratory failure. However, the candidate must integrate all available data. The rate decrease is accompanied by improved SpO2, normalizing PaCO2, normalizing pH, the ability to speak in complete sentences, and decreased restlessness. Together, these findings indicate genuine improvement. The principle is that the nurse should never interpret a single vital sign in isolation.

**NURSING EXAM KEYS REASONING**

Evaluating treatment response requires a systematic before-and-after comparison. Before NIPPV and diuretics: SpO2 87%, RR 38, HR 124, BP 178/98, PaCO2 52, pH 7.29, PaO2 58, speaking 2-3 words. After 45 minutes: SpO2 94%, RR 24, HR 102, BP 142/82, PaCO2 42, pH 7.37, PaO2 76, speaking in complete sentences. Every major parameter has improved. The treatment is working. However, the nurse must not become complacent. New lightheadedness and dry lips require attention. The blood pressure is trending down and the combination of NIPPV, diuretics, and vasodilators means it could continue falling. The nurse should anticipate this and monitor closely.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

When multiple interventions that all lower blood pressure are being used simultaneously, the nurse should anticipate hypotension as a potential complication. NIPPV, diuretics, and vasodilators all reduce blood pressure through different mechanisms. The client's improving respiratory status may initially mask developing hypotension. New lightheadedness is an early warning sign that cerebral perfusion may be decreasing. The nurse should verify blood pressure, assess the rate of change, and communicate with the provider about whether any intervention needs to be adjusted.`
  },

  // ── LAYER 6: Evaluate Outcomes — Bow-Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow-tie by selecting: 1 complication most likely developing, 2 actions the nurse should take, 2 parameters the nurse should monitor.',
    bowtieCondition: [
      'Hypokalemia associated with diuretic therapy',
      'Recurrent tension pneumothorax',
      'Acute pulmonary embolism',
      'Hypermagnesemia'
    ],
    bowtieActions: [
      'Notify the provider and anticipate prescribed potassium replacement',
      'Continue cardiac monitoring and assess for dysrhythmias',
      'Encourage unrestricted free-water intake',
      'Discontinue all oxygen immediately',
      'Administer an additional loop diuretic without a prescription',
      'Encourage the client to ambulate alone until the weakness resolves'
    ],
    bowtieParameters: [
      'Serum potassium and other relevant electrolytes',
      'Cardiac rhythm and symptoms such as weakness or palpitations',
      'Head circumference',
      'Stool occult blood',
      'Pupillary response',
      'Urine ketones'
    ],
    correctAnswer: { condition: 0, actions: [0, 1], parameters: [0, 1] },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `**Major Concept**

Loop diuretics such as furosemide inhibit sodium and chloride reabsorption in the ascending loop of Henle. Increased sodium delivery to the distal tubule promotes potassium and hydrogen ion exchange, resulting in increased urinary potassium excretion. The client received a large IV loop diuretic dose and had a robust diuretic response with 375 mL of urine output in 45 minutes. Six hours later, the potassium has fallen to 3.2 mEq/L. The client also reports weakness and the sensation that the heart skips. These findings together strongly suggest hypokalemia as a complication of diuretic therapy. Hypokalemia is clinically significant because it lowers the resting membrane potential of cardiac myocytes, increasing automaticity and predisposing the client to dysrhythmias. The client's cardiac symptoms of palpitations or skipped beats combined with the low potassium require prompt intervention.

**Correct**

Condition: Hypokalemia associated with diuretic therapy — This is the most likely complication. The client received aggressive IV diuretic therapy, had a strong diuretic response, and now has a potassium of 3.2 mEq/L. The client's subjective report of weakness and the sensation of heart skipping are classic symptoms of hypokalemia. Weakness occurs because potassium is essential for normal skeletal muscle function. Cardiac symptoms occur because hypokalemia increases myocardial irritability and predisposes to both atrial and ventricular dysrhythmias.

Recurrent tension pneumothorax — Incorrect. There is no evidence of pneumothorax in this case. The client received NIPPV, which can rarely cause barotrauma, but the chest radiograph showed pulmonary edema, and the subsequent clinical course shows improvement in oxygenation and lung mechanics without any findings suggesting pneumothorax such as sudden deterioration, absent breath sounds, or hyperresonance.

Acute pulmonary embolism — Incorrect. The client has been relatively immobile during this acute illness, which could theoretically increase DVT risk. However, there are no findings suggesting pulmonary embolism such as sudden pleuritic chest pain, unilateral leg swelling, new hemoptysis, or sudden unexplained oxygenation deterioration. The current symptoms of weakness and palpitations are better explained by hypokalemia.

Hypermagnesemia — Incorrect. There is no reason for the client's magnesium to be elevated. The client has not received magnesium therapy, and the clinical picture of weakness and cardiac symptoms is far more consistent with hypokalemia from diuresis.

Notify the provider and anticipate prescribed potassium replacement — A potassium of 3.2 mEq/L is below the normal range and requires treatment, especially in a client with cardiac symptoms. The nurse should notify the provider of the low potassium level and the client's symptoms. The provider will likely prescribe potassium replacement, which may be given orally or intravenously depending on the severity, the client's ability to take oral medications, and the rate of potassium decline. The nurse should anticipate this order and be prepared to administer it safely, including monitoring for IV infiltration if given intravenously.

Continue cardiac monitoring and assess for dysrhythmias — Hypokalemia increases myocardial irritability and can produce dysrhythmias including premature ventricular contractions, atrial tachycardia, and in severe cases ventricular tachycardia or fibrillation. The client is already reporting cardiac symptoms. Continuous cardiac monitoring allows early detection of dysrhythmias so that intervention can occur before the rhythm becomes life-threatening. The nurse should also assess for associated symptoms such as palpitations, dizziness, syncope, or chest discomfort.

Serum potassium and other relevant electrolytes — The nurse should monitor serum potassium to assess the response to replacement therapy and to detect further decline. Other electrolytes, particularly magnesium, should also be monitored. Hypomagnesemia can coexist with hypokalemia and can make hypokalemia refractory to replacement because magnesium is required for normal potassium handling by the kidneys. Monitoring other electrolytes such as sodium and chloride is also important because the client has received aggressive diuresis.

Cardiac rhythm and symptoms such as weakness or palpitations — Continuous cardiac rhythm monitoring is the most direct way to detect hypokalemia-related dysrhythmias. The nurse should correlate rhythm changes with the potassium level and the client's reported symptoms. Weakness may improve as potassium is corrected. The nurse should document the resolution of palpitations or skipped beats as an indicator that treatment is effective.

**Incorrect**

Encourage unrestricted free-water intake — The client has pulmonary edema and is being actively diuresed. Encouraging free-water intake could worsen volume overload. Additionally, free water without electrolytes could further dilute serum potassium. This intervention is contraindicated.

Discontinue all oxygen immediately — The client has improved but is still recovering from acute pulmonary edema. The client is currently on 2 L nasal cannula with an SpO2 of 95%. Discontinuing oxygen is premature and could cause recurrence of hypoxemia. Oxygen should be weaned gradually as prescribed and based on the client's oxygenation status.

Administer an additional loop diuretic without a prescription — Administering additional diuretic would worsen hypokalemia by increasing further urinary potassium losses. The nurse should never administer a medication without a prescription. This action would be dangerous.

Encourage the client to ambulate alone until the weakness resolves — The client has hypokalemia-related weakness and is reporting cardiac symptoms. Ambulating alone creates a fall risk. The client should be assisted with ambulation and should not be left alone until strength and cardiac rhythm have stabilized.

Head circumference, stool occult blood, pupillary response, and urine ketones — These are not relevant to the assessment of hypokalemia or its cardiac complications. They do not directly evaluate the developing complication or the client's response to treatment.

**CLOSEST DISTRACTOR**

Acute pulmonary embolism as the condition. A candidate might consider pulmonary embolism because the client has been relatively immobile during an acute illness and the sensation of heart skipping could be interpreted as related to embolism-related right heart strain. However, the temporal relationship to aggressive diuresis, the documented potassium of 3.2 mEq/L, and the absence of any findings specifically suggesting pulmonary embolism make hypokalemia far more likely. The key NCLEX principle is to choose the most likely complication based on the available data rather than reaching for a less common diagnosis.

**NURSING EXAM KEYS REASONING**

The pathophysiology is straightforward: loop diuretic inhibits sodium reabsorption in the loop of Henle, increased sodium delivery to the distal tubule enhances potassium secretion, aggressive diuresis produces large urinary potassium losses, serum potassium falls to 3.2 mEq/L, hypokalemia reduces myocardial resting membrane potential, increased automaticity predisposes to dysrhythmias, skeletal muscle weakness develops from impaired membrane excitability. The client's symptoms of weakness and palpitations directly match the expected clinical manifestations of hypokalemia. The nurse should connect the diuretic therapy to the electrolyte abnormality to the symptoms to the required monitoring and intervention.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

When a client with cardiac disease receives aggressive diuretic therapy, the nurse should anticipate hypokalemia and proactively monitor potassium levels. The combination of low potassium and cardiac symptoms such as palpitations or skipped beats is a high-priority finding. The nurse should notify the provider, anticipate potassium replacement, ensure continuous cardiac monitoring, and assess for dysrhythmias. Do not wait for a life-threatening dysrhythmia to develop before acting on a low potassium level with cardiac symptoms.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Who Wakes Up Gasping for Air',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  difficulty: 'hard',
  scenario: `A 72-year-old client is brought to the emergency department by ambulance after awakening suddenly with severe shortness of breath. The client has a history of hypertension, coronary artery disease, heart failure with reduced ejection fraction, chronic kidney disease, and type 2 diabetes mellitus. The client normally takes carvedilol, lisinopril, furosemide, and insulin. During medication reconciliation, the spouse quietly tells the nurse that the client has missed several doses of furosemide during the past week because frequent urination makes it difficult to leave the house. For the past 3 days, the client has also been taking an over-the-counter anti-inflammatory medication for knee pain. The spouse reports that the client slept sitting in a recliner for the previous 2 nights because, \"He said lying flat made him feel like he was drowning.\" Tonight, the client awakened approximately 90 minutes after falling asleep and rushed to an open window trying to breathe. On arrival, the client is sitting upright on the stretcher and repeatedly says, \"Don't lay me down.\"`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Acute Pulmonary Edema / Heart Failure / Noninvasive Ventilation ===');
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
