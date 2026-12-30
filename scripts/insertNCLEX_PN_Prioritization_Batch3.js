/**
 * insertNCLEX_PN_Prioritization_Batch3.js
 * ─────────────────────────────────────────
 * Inserts 10 NCLEX-PN prioritization questions (Batch 3, Q11–Q20) into
 * the Question collection. LPN/LVN "who to assess first / immediate
 * intervention / appropriate delegation" scenarios across Adult Health
 * (GI, Hematology, Fluids, Postop, Emergency), Leadership & Management
 * (Assignment, Delegation), Health Promotion, Mental Health, and Basic
 * Care & Comfort.
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (identical to Batch 2 — aligned to user's screenshot):
 *   **MAJOR CONCEPT**           ← bold-heading section
 *   <paragraph>
 *
 *   **CORRECT**
 *   **B. <option text>**        ← option text inline-bolded
 *   <paragraph explanation>
 *
 *   **INCORRECT**
 *   - **A. <text>** — <one-line explanation>
 *   - **C. <text>** — <one-line explanation>
 *   - **D. <text>** — <one-line explanation>
 *
 *   **CLOSEST DISTRACTOR**
 *   A. <option text>
 *   <paragraph explanation>
 *
 *   **NURSING EXAM KEYS REASONING**
 *   <intro text>
 *   1. <numbered point>
 *   2. <numbered point>
 *   <closing paragraph>
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists (so re-running won't create duplicates).
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch3.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch3.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch3]`, ...args);

// ── Rationale composer — same format as Batch 2 ────────────────────────
function composeRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions,
  closestDistractor,
  nclexKeysIntro,
  nclexKeysPoints,
  nclexKeysClosing,
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  lines.push(majorConcept);
  lines.push('');
  lines.push('**CORRECT**');
  lines.push('');
  lines.push(`**${correctLetter.toUpperCase()}. ${correctOptionText}**`);
  lines.push('');
  lines.push(correctExplanation);
  lines.push('');
  lines.push('**INCORRECT**');
  lines.push('');
  for (const opt of incorrectOptions) {
    lines.push(`- **${opt.letter.toUpperCase()}. ${opt.text}** — ${opt.explanation}`);
  }
  lines.push('');
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  lines.push(`${closestDistractor.letter.toUpperCase()}. ${closestDistractor.text}`);
  lines.push('');
  lines.push(closestDistractor.explanation);
  lines.push('');
  lines.push('**NURSING EXAM KEYS REASONING**');
  lines.push('');
  if (nclexKeysIntro) {
    lines.push(nclexKeysIntro);
    lines.push('');
  }
  nclexKeysPoints.forEach((point, i) => {
    lines.push(`${i + 1}. ${point}`);
  });
  if (nclexKeysClosing) {
    lines.push('');
    lines.push(nclexKeysClosing);
  }
  return lines.join('\n');
}

// ── The 10 questions (Q11–Q20) ────────────────────────────────────────
const questions = [
  // ── Q11 — Adult Health / Gastrointestinal ──────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients with gastrointestinal disorders. Which client should be assessed first?',
    options: [
      'A client with Crohn disease who has had four loose stools since the start of the shift and reports abdominal cramping.',
      'A client with cirrhosis who has increasing abdominal girth and 2+ bilateral ankle edema.',
      'A client with peptic ulcer disease who reports abrupt severe abdominal pain and has a rigid, boardlike abdomen.',
      'A client with ulcerative colitis who reports fatigue after several episodes of diarrhea overnight.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Sudden severe abdominal pain with abdominal rigidity suggests perforation of a gastrointestinal structure. In a client with peptic ulcer disease, perforation allows gastric or duodenal contents to enter the peritoneal cavity, creating chemical peritonitis followed by bacterial contamination. This is a surgical emergency because the client may rapidly develop sepsis, hypovolemia, and shock.',
      correctLetter: 'C',
      correctOptionText:
        'A client with peptic ulcer disease who reports abrupt severe abdominal pain and has a rigid, boardlike abdomen.',
      correctExplanation:
        'The abrupt onset and rigid abdomen strongly suggest perforation. A perforated ulcer can cause free air and gastrointestinal contents to enter the peritoneal cavity, resulting in severe inflammation and peritonitis. Immediately assess vital signs, abdominal findings, level of consciousness, and signs of shock, and rapidly report the change to the RN or provider. The client should generally remain NPO while further evaluation and treatment are initiated.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with Crohn disease who has had four loose stools since the start of the shift and reports abdominal cramping.',
          explanation:
            'Diarrhea and abdominal cramping are common manifestations of Crohn disease; assess for fluid loss, electrolyte imbalance, worsening inflammation, and nutritional status, but the findings do not suggest an immediate life-threatening complication.',
        },
        {
          letter: 'B',
          text: 'A client with cirrhosis who has increasing abdominal girth and 2+ bilateral ankle edema.',
          explanation:
            'Increasing girth may reflect ascites, and peripheral edema is common in advanced liver disease from portal hypertension, sodium/water retention, and decreased albumin; these develop progressively and are not the same immediate surgical emergency as perforation.',
        },
        {
          letter: 'D',
          text: 'A client with ulcerative colitis who reports fatigue after several episodes of diarrhea overnight.',
          explanation:
            'Fatigue may occur from fluid loss, anemia, poor intake, and active inflammation; assess hydration and laboratory abnormalities, but no evidence of acute instability is given.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client with cirrhosis who has increasing abdominal girth and edema.',
        explanation:
          'This client may have worsening fluid accumulation and requires follow-up. However, abrupt severe pain with a rigid abdomen indicates possible perforation and peritonitis, which is more immediately life-threatening.',
      },
      nclexKeysIntro:
        'GI prioritization often hinges on recognizing an acute abdomen:',
      nclexKeysPoints: [
        'Sudden severe pain + rigid boardlike abdomen = perforation or peritonitis until proven otherwise.',
        'Acute surgical abdomen outranks chronic diarrhea, ascites, and fatigue.',
      ],
      nclexKeysClosing:
        'Whenever you see "rigid, boardlike abdomen" in a GI question, that is the priority \u2014 it represents a surgical emergency.',
    }),
  },

  // ── Q12 — Leadership & Management / Assignment ─────────────────────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'medium',
    questionText:
      'The charge RN is assigning clients to an experienced LPN/LVN. Which client is most appropriate for the LPN/LVN?',
    options: [
      'A client admitted 30 minutes ago with hematemesis who has not yet received the initial nursing assessment.',
      'A client with stable heart failure who requires scheduled medications, a focused assessment, and reinforcement of dietary teaching.',
      'A client who returned from the PACU 15 minutes ago following abdominal surgery.',
      'A client receiving a titrated vasoactive infusion for septic shock.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'LPN/LVN assignment decisions are based on client stability, predictability of outcomes, and the need for comprehensive assessment or complex clinical judgment. Stable clients with established plans of care are generally appropriate for LPN/LVN assignment. Unstable clients, newly admitted clients requiring an initial comprehensive assessment, and clients needing titrated high-risk therapies are assigned to the RN.',
      correctLetter: 'B',
      correctOptionText:
        'A client with stable heart failure who requires scheduled medications, a focused assessment, and reinforcement of dietary teaching.',
      correctExplanation:
        'This client is stable and has an established plan of care. An experienced LPN/LVN can generally administer routine medications, perform focused assessments, monitor predictable findings, and reinforce previously established teaching within applicable scope and facility policy. The client\u2019s needs are predictable and do not require an initial comprehensive nursing assessment or continuous adjustment of unstable therapy.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client admitted 30 minutes ago with hematemesis who has not yet received the initial nursing assessment.',
          explanation:
            'A newly admitted client with active or recent GI bleeding requires a comprehensive initial assessment and clinical judgment regarding hemodynamic stability and risk of continued hemorrhage \u2014 this responsibility belongs to the RN.',
        },
        {
          letter: 'C',
          text: 'A client who returned from the PACU 15 minutes ago following abdominal surgery.',
          explanation:
            'A client who just returned from the PACU requires frequent assessment for postoperative complications, airway problems, bleeding, pain, and changes in level of consciousness; the condition is not yet stable and predictable.',
        },
        {
          letter: 'D',
          text: 'A client receiving a titrated vasoactive infusion for septic shock.',
          explanation:
            'Vasoactive medications require frequent assessment, hemodynamic evaluation, and dose titration based on the client\u2019s response; this client is critically ill, unstable, and requires RN-level care.',
        },
      ],
      closestDistractor: {
        letter: 'C',
        text: 'A client recently returned from the PACU.',
        explanation:
          'An experienced LPN/LVN may care for postoperative clients once they are stable. However, 15 minutes after PACU return is still an immediate post-anesthesia period requiring close RN assessment.',
      },
      nclexKeysIntro:
        'For LPN/LVN assignment, think:',
      nclexKeysPoints: [
        'Stable.',
        'Predictable.',
        'Established plan of care.',
        'No initial comprehensive assessment.',
        'No titration of unstable high-risk therapy.',
      ],
      nclexKeysClosing: 'Option B fits all of these criteria.',
    }),
  },

  // ── Q13 — Adult Health / Hematology ────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews laboratory results for four clients. Which result requires the most immediate reporting?',
    options: [
      'Hemoglobin 10.2 g/dL in a client with chronic kidney disease.',
      'Platelet count 18,000/mm³ in a client receiving chemotherapy.',
      'WBC count 11,800/mm³ in a client being treated for pneumonia.',
      'Hematocrit 34% in a client with iron-deficiency anemia.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Severe thrombocytopenia greatly increases the risk for spontaneous bleeding. A platelet count of 18,000/mm\u00B3 is critically low and may place the client at risk for internal hemorrhage, including intracranial or gastrointestinal bleeding. The lower the platelet count, the greater the bleeding risk.',
      correctLetter: 'B',
      correctOptionText:
        'Platelet count 18,000/mm³ in a client receiving chemotherapy.',
      correctExplanation:
        'Chemotherapy can suppress bone marrow production of platelets. At a platelet count this low, the client is at significant risk for spontaneous bleeding even without trauma. Promptly assess for petechiae, bruising, hematuria, melena, bleeding gums, headache, neurological changes, and other signs of hemorrhage. Report the result promptly so bleeding precautions and additional treatment can be implemented as prescribed.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Hemoglobin 10.2 g/dL in a client with chronic kidney disease.',
          explanation:
            'Mild to moderate anemia commonly occurs with CKD because damaged kidneys produce less erythropoietin; monitor and may require treatment, but it is not immediately life-threatening in a stable client.',
        },
        {
          letter: 'C',
          text: 'WBC count 11,800/mm³ in a client being treated for pneumonia.',
          explanation:
            'Mild leukocytosis is expected with many bacterial infections; consider alongside temperature, respiratory status, and response to therapy \u2014 it does not by itself indicate immediate deterioration.',
        },
        {
          letter: 'D',
          text: 'Hematocrit 34% in a client with iron-deficiency anemia.',
          explanation:
            'A mildly decreased hematocrit is consistent with the client\u2019s diagnosis; ongoing evaluation and treatment of the anemia is required, but this value is not the priority.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'Hemoglobin 10.2 g/dL in chronic kidney disease.',
        explanation:
          'Anemia can become clinically important if severe or symptomatic. However, a platelet count of 18,000/mm\u00B3 carries a much more immediate risk of spontaneous hemorrhage.',
      },
      nclexKeysIntro:
        'When comparing lab values, ask which one can cause sudden catastrophic deterioration:',
      nclexKeysPoints: [
        'Platelets 18,000/mm\u00B3 = severe bleeding risk (spontaneous hemorrhage possible).',
        'Mild anemia and mild leukocytosis are lower priorities.',
      ],
      nclexKeysClosing:
        'In hematologic lab-value questions, the value that risks spontaneous internal bleeding always wins.',
    }),
  },

  // ── Q14 — Health Promotion & Maintenance / Older Adult ─────────────
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN makes home visits to four older adults. Which client should the nurse address first?',
    options: [
      'A client with osteoarthritis who has difficulty opening medication bottles.',
      'A client who reports two episodes of dizziness when standing since an antihypertensive dose was increased.',
      'A client who requires assistance arranging transportation to a routine eye examination.',
      'A client who reports decreased appetite since the death of a spouse 2 months ago but has maintained body weight.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Older adults are particularly vulnerable to orthostatic hypotension because of age-related changes in vascular response, medication effects, and altered fluid balance. New dizziness after an increase in antihypertensive medication raises concern for excessive blood pressure reduction. This creates an immediate risk for falls, injury, and impaired cerebral perfusion.',
      correctLetter: 'B',
      correctOptionText:
        'A client who reports two episodes of dizziness when standing since an antihypertensive dose was increased.',
      correctExplanation:
        'The timing suggests a possible medication-related adverse effect. Assess sitting and standing blood pressure and pulse as appropriate, review the medication regimen, assess hydration, and determine whether the client has fallen or nearly fallen. Because the symptoms are new and temporally associated with a dose increase, further evaluation is needed before injury occurs.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with osteoarthritis who has difficulty opening medication bottles.',
          explanation:
            'This issue affects medication access and independence; adaptive containers, family assistance, or pharmacy packaging may help, but the concern is not as immediate as new dizziness with fall risk.',
        },
        {
          letter: 'C',
          text: 'A client who requires assistance arranging transportation to a routine eye examination.',
          explanation:
            'Transportation is an important social and health-maintenance concern, but the visit is routine and no urgent change in health status is described.',
        },
        {
          letter: 'D',
          text: 'A client who reports decreased appetite since the death of a spouse 2 months ago but has maintained body weight.',
          explanation:
            'Bereavement may temporarily reduce appetite; assess for grief, depression, social support, and nutritional status. Because weight is stable and no immediate safety concern is identified, this is not the first priority.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A client with decreased appetite after the death of a spouse.',
        explanation:
          'Grief in older adults deserves careful assessment because depression and nutritional decline can occur. However, new orthostatic symptoms after a medication adjustment create a more immediate risk of falls and injury.',
      },
      nclexKeysIntro:
        'In home-care prioritization, think safety:',
      nclexKeysPoints: [
        'New symptom + recent medication change + fall risk = priority.',
        'Chronic functional concerns and routine health-maintenance needs come later.',
      ],
      nclexKeysClosing:
        'Whenever a new symptom corresponds to a recent medication change in an older adult, treat it as a possible adverse drug effect until proven otherwise.',
    }),
  },

  // ── Q15 — Adult Health / Postoperative Care ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is caring for four postoperative clients. Which finding requires immediate intervention?',
    options: [
      'Absent bowel sounds 8 hours after abdominal surgery.',
      'Temperature of 37.8°C (100°F) 12 hours after surgery.',
      'Sudden restlessness with an oxygen saturation of 86% on room air.',
      'A small amount of serosanguineous drainage on an abdominal dressing.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Sudden restlessness may be an early manifestation of hypoxemia. An oxygen saturation of 86% confirms significant impairment in oxygenation. Postoperative clients are at risk for respiratory complications related to anesthesia, opioid medications, atelectasis, aspiration, pulmonary embolism, and other causes.',
      correctLetter: 'C',
      correctOptionText:
        'Sudden restlessness with an oxygen saturation of 86% on room air.',
      correctExplanation:
        'This client has both a behavioral sign of hypoxemia and an objectively low oxygen saturation. Immediately assess airway patency, respiratory rate, depth, breath sounds, and level of consciousness, and initiate appropriate oxygen and respiratory interventions according to orders and protocol. The cause of the hypoxemia must be rapidly investigated.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Absent bowel sounds 8 hours after abdominal surgery.',
          explanation:
            'Temporary reduction or absence of bowel sounds can occur after abdominal surgery because of anesthesia, bowel manipulation, and postoperative ileus; continued assessment is required but it is not unexpected this early after surgery.',
        },
        {
          letter: 'B',
          text: 'Temperature of 37.8°C (100°F) 12 hours after surgery.',
          explanation:
            'A low-grade temperature elevation can occur during the early postoperative period due to the inflammatory response and atelectatic changes; monitor, but it is not the priority in the absence of other concerning findings.',
        },
        {
          letter: 'D',
          text: 'A small amount of serosanguineous drainage on an abdominal dressing.',
          explanation:
            'A small amount of pink or blood-tinged drainage can be expected early after surgery; mark and monitor the drainage, but rapidly increasing bright-red drainage would be more concerning.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'Absent bowel sounds 8 hours after abdominal surgery.',
        explanation:
          'Absent bowel sounds can suggest ileus, but during the immediate postoperative period they may be expected. Hypoxemia with restlessness is an immediate ABC concern.',
      },
      nclexKeysIntro:
        'Post-op client suddenly restless? Think oxygen first:',
      nclexKeysPoints: [
        'Oxygen saturation 86% = actual hypoxemia.',
        'Breathing outranks expected early postoperative findings.',
        'Sudden restlessness, agitation, or confusion in any post-op client should prompt an SpO\u2082 check before assuming pain or anxiety.',
      ],
      nclexKeysClosing:
        'Restlessness + low SpO\u2082 is a respiratory emergency until proven otherwise \u2014 airway, breathing, oxygen, then escalate.',
    }),
  },

  // ── Q16 — Mental Health / Therapeutic Environment ──────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients on a psychiatric unit. Which client requires priority intervention?',
    options: [
      'A client experiencing mania who is loudly criticizing another client\'s clothing.',
      'A client with generalized anxiety disorder who repeatedly asks when the healthcare provider will arrive.',
      'A client with schizophrenia who states, “The voices are telling me to stab the person sitting beside me.”',
      'A client with depression who declines participation in the morning activity group.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Command hallucinations instruct a client to perform a specific action. When the command involves harming another person, immediate safety assessment is necessary because there is potential for violence. The nurse must determine whether the client intends to obey the voices, has access to a weapon or object that could be used as one, and is currently able to control the impulse.',
      correctLetter: 'C',
      correctOptionText:
        'A client with schizophrenia who states, “The voices are telling me to stab the person sitting beside me.”',
      correctExplanation:
        'This statement represents an immediate potential threat to another client. Maintain safety, separate the client from the potential target, reduce environmental stimulation, and assess the content, intensity, and controllability of the hallucinations. Notify the RN and healthcare team promptly, and observation level may need to be increased.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client experiencing mania who is loudly criticizing another client\'s clothing.',
          explanation:
            'Intrusive or socially inappropriate behavior is common during mania; set clear limits and redirect the client before conflict escalates, but no immediate physical threat is described.',
        },
        {
          letter: 'B',
          text: 'A client with generalized anxiety disorder who repeatedly asks when the healthcare provider will arrive.',
          explanation:
            'Repetitive reassurance-seeking may occur with anxiety; provide clear information, structure, and therapeutic communication, but this behavior does not indicate imminent danger.',
        },
        {
          letter: 'D',
          text: 'A client with depression who declines participation in the morning activity group.',
          explanation:
            'Social withdrawal is common in depression; encourage gradually and assess for worsening depression or suicidal thoughts, but declining one activity does not establish an immediate threat.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client experiencing mania who is criticizing another client.',
        explanation:
          'The behavior could lead to interpersonal conflict and requires limit setting. However, a direct command hallucination to stab another person represents a much greater and more immediate safety risk.',
      },
      nclexKeysIntro:
        'In psychiatric prioritization, ask: who could hurt self or others right now?',
      nclexKeysPoints: [
        'Command hallucination + violent instruction = immediate safety priority.',
        'Separate the client from the potential target, notify the RN, and increase observation level immediately.',
      ],
      nclexKeysClosing:
        'Whenever a client voices intent to harm a specific identifiable person, that triggers both clinical safety assessment AND potential duty-to-warn considerations \u2014 escalate immediately.',
    }),
  },

  // ── Q17 — Adult Health / Fluid & Electrolytes ─────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives laboratory results for four clients. Which client should be assessed first?',
    options: [
      'A client taking hydrochlorothiazide with a potassium level of 3.3 mEq/L who reports mild leg cramps.',
      'A client with SIADH whose sodium level is 118 mEq/L and who has developed increasing confusion.',
      'A client with chronic kidney disease whose calcium level is 8.2 mg/dL and who denies symptoms.',
      'A client receiving IV fluids whose chloride level is 108 mEq/L.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Severe hyponatremia causes water to shift into brain cells, resulting in cerebral edema and neurological dysfunction. A sodium level of 118 mEq/L combined with increasing confusion indicates clinically significant hyponatremia. The client is at risk for seizures, decreased level of consciousness, coma, and respiratory compromise.',
      correctLetter: 'B',
      correctOptionText:
        'A client with SIADH whose sodium level is 118 mEq/L and who has developed increasing confusion.',
      correctExplanation:
        'SIADH causes excessive water retention, which dilutes serum sodium. The client\u2019s sodium is severely low, and neurological symptoms have already developed. Increasing confusion suggests worsening cerebral effects and possible progression toward seizure activity. Promptly assess neurological status, implement seizure precautions as indicated, and report the change urgently.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client taking hydrochlorothiazide with a potassium level of 3.3 mEq/L who reports mild leg cramps.',
          explanation:
            'Hydrochlorothiazide can cause potassium loss; K\u207A 3.3 mEq/L is mildly low and may contribute to muscle cramps. Follow up and replace if prescribed, but the client is not as unstable as the client with severe symptomatic hyponatremia.',
        },
        {
          letter: 'C',
          text: 'A client with chronic kidney disease whose calcium level is 8.2 mg/dL and who denies symptoms.',
          explanation:
            'A mildly low calcium level may occur in CKD due to impaired vitamin D activation and phosphate retention; without symptoms such as tetany, seizures, or dysrhythmias, the finding is not the priority.',
        },
        {
          letter: 'D',
          text: 'A client receiving IV fluids whose chloride level is 108 mEq/L.',
          explanation:
            'This represents only a slight elevation depending on laboratory reference range; in the absence of acid-base abnormalities or symptoms, it does not require immediate intervention.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with potassium 3.3 mEq/L and leg cramps.',
        explanation:
          'Hypokalemia can cause dangerous dysrhythmias when more severe. However, this client has only mild hypokalemia, whereas sodium 118 mEq/L with confusion indicates severe neurological compromise.',
      },
      nclexKeysIntro:
        'Numbers matter, but symptoms matter more:',
      nclexKeysPoints: [
        'Na\u207A 118 + confusion = symptomatic severe hyponatremia.',
        'Neurological change from an electrolyte disorder is a priority.',
        'Severe hyponatremia risks seizure, coma, and brainstem herniation.',
      ],
      nclexKeysClosing:
        'When comparing abnormal electrolyte values, the one already producing neurological symptoms is always the priority \u2014 the brain is being affected now, not later.',
    }),
  },

  // ── Q18 — Basic Care & Comfort / Nutrition & Aspiration Prevention ─
  {
    category: 'Fundamentals',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is supervising meal assistance for four clients. Which situation requires immediate intervention?',
    options: [
      'A client with rheumatoid arthritis receives adaptive eating utensils.',
      'A client with diabetes receives the prescribed carbohydrate-controlled meal.',
      'A client with a recent stroke begins coughing and develops a wet voice while drinking thin liquids.',
      'A client with chronic constipation requests prune juice with breakfast.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Coughing and a wet or gurgling voice during oral intake are classic signs of dysphagia and possible aspiration. Stroke can impair swallowing coordination and protective airway reflexes. Continuing oral intake in the presence of these signs can lead to aspiration, airway obstruction, or aspiration pneumonia.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a recent stroke begins coughing and develops a wet voice while drinking thin liquids.',
      correctExplanation:
        'These findings suggest that liquid may have entered the airway or pooled near the vocal cords. Stop oral intake immediately and position the client safely. Report the swallowing problem so the client\u2019s diet consistency and swallowing status can be reevaluated before further oral intake.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with rheumatoid arthritis receives adaptive eating utensils.',
          explanation:
            'Adaptive utensils promote independence for clients with limited hand strength, deformity, or range of motion; appropriate intervention, no correction needed.',
        },
        {
          letter: 'B',
          text: 'A client with diabetes receives the prescribed carbohydrate-controlled meal.',
          explanation:
            'This meal supports glycemic management and is appropriate if it matches the prescribed diet; no safety issue is present.',
        },
        {
          letter: 'D',
          text: 'A client with chronic constipation requests prune juice with breakfast.',
          explanation:
            'Prune juice may help promote bowel regularity; if consistent with the client\u2019s diet and fluid plan, the request is appropriate.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with rheumatoid arthritis receives adaptive eating utensils.',
        explanation:
          'There is no strong competing unsafe option in this question. The key is recognizing aspiration signs during feeding \u2014 coughing plus a wet voice after stroke is the textbook aspiration warning.',
      },
      nclexKeysIntro:
        'Aspiration recognition at mealtimes:',
      nclexKeysPoints: [
        'Stroke + cough during drinking + wet voice = aspiration warning.',
        'Stop intake first \u2014 do not continue feeding and "watch."',
        'Airway protection takes priority over every other mealtime concern.',
      ],
      nclexKeysClosing:
        'When supervising UAPs or family feeding clients with recent stroke, the LPN/LVN intervenes immediately for any sign of swallowing difficulty \u2014 delay risks aspiration pneumonia or airway obstruction.',
    }),
  },

  // ── Q19 — Leadership & Management / Delegation ─────────────────────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'medium',
    questionText:
      'An experienced LPN/LVN is working with an experienced UAP. Which task is most appropriate to delegate to the UAP?',
    options: [
      'Determine whether a client with heart failure has developed worsening peripheral edema.',
      'Obtain and record the daily weight of a stable client with chronic heart failure before breakfast.',
      'Reinforce teaching about fluid restriction to a client with chronic kidney disease.',
      'Evaluate whether a client\'s dizziness improved after an antihypertensive medication was withheld.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'UAPs can perform routine, predictable tasks that do not require nursing assessment, teaching, interpretation, or evaluation. The nurse remains responsible for interpreting the data and deciding what the findings mean. Daily weights are commonly delegated when the client is stable and the procedure is standardized.',
      correctLetter: 'B',
      correctOptionText:
        'Obtain and record the daily weight of a stable client with chronic heart failure before breakfast.',
      correctExplanation:
        'Obtaining a weight is a routine data-collection task that can be performed by trained UAP personnel. The client is stable, and the task does not require nursing judgment. The LPN/LVN remains responsible for reviewing the weight, comparing it with previous measurements, identifying significant changes, and reporting findings appropriately.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Determine whether a client with heart failure has developed worsening peripheral edema.',
          explanation:
            'Determining whether edema has worsened requires focused assessment, comparison with previous findings, and clinical interpretation \u2014 a nursing responsibility that should not be delegated to a UAP.',
        },
        {
          letter: 'C',
          text: 'Reinforce teaching about fluid restriction to a client with chronic kidney disease.',
          explanation:
            'Teaching and reinforcement involve verifying understanding and responding to questions based on the client\u2019s plan of care; this remains within the role of licensed nursing personnel rather than the UAP.',
        },
        {
          letter: 'D',
          text: 'Evaluate whether a client\'s dizziness improved after an antihypertensive medication was withheld.',
          explanation:
            'Evaluation requires nursing judgment \u2014 the nurse must determine whether an intervention produced the intended outcome and whether additional action is required. This cannot be delegated to a UAP.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'Determine whether peripheral edema has worsened.',
        explanation:
          'A UAP can report observable findings such as swelling or can obtain a measurement if specifically trained. However, deciding whether edema represents a change or worsening condition requires nursing assessment and interpretation.',
      },
      nclexKeysIntro:
        'Delegate tasks, not nursing judgment:',
      nclexKeysPoints: [
        'UAP CAN: obtain, measure, record, assist.',
        'UAP CANNOT: assess, teach, evaluate, interpret.',
        'Daily weight = delegate (with the nurse reviewing trends and deciding on action).',
      ],
      nclexKeysClosing:
        'When in doubt, ask: "Does this task require clinical judgment?" If yes, it stays with the nurse. If no, it can be delegated with clear instructions.',
    }),
  },

  // ── Q20 — Adult Health / Emergency Nursing ────────────────────────
  {
    category: 'Emergency Nursing',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN assists with four clients who arrive in the emergency department at approximately the same time. Which client requires the most immediate intervention?',
    options: [
      'A client with an ankle deformity and severe pain after falling from a ladder.',
      'A client with a 3-cm scalp laceration who is alert and reports a headache.',
      'A client with facial burns, singed nasal hair, hoarseness, and increasing difficulty swallowing.',
      'A client with renal colic who is vomiting and rates flank pain as 10/10.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Facial burns accompanied by singed nasal hair, hoarseness, and difficulty swallowing suggest inhalation injury and developing upper-airway edema. Airway swelling can progress rapidly after thermal injury. A client who can initially speak and breathe may still develop complete airway obstruction as edema worsens.',
      correctLetter: 'C',
      correctOptionText:
        'A client with facial burns, singed nasal hair, hoarseness, and increasing difficulty swallowing.',
      correctExplanation:
        'These findings strongly suggest thermal injury to the airway. Hoarseness may reflect laryngeal edema, while increasing difficulty swallowing suggests progression of upper-airway swelling. Because airway edema can make later intubation extremely difficult or impossible, early recognition and rapid airway management are critical. This client requires immediate airway assessment and escalation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with an ankle deformity and severe pain after falling from a ladder.',
          explanation:
            'The deformity suggests fracture or dislocation and requires neurovascular assessment, immobilization, and pain management, but no immediate airway, breathing, or circulation compromise is described.',
        },
        {
          letter: 'B',
          text: 'A client with a 3-cm scalp laceration who is alert and reports a headache.',
          explanation:
            'Head injury requires neurological assessment, especially if the mechanism was significant, but the client is currently alert and no signs of rapid neurological deterioration are provided.',
        },
        {
          letter: 'D',
          text: 'A client with renal colic who is vomiting and rates flank pain as 10/10.',
          explanation:
            'Renal colic can cause severe pain, nausea, and vomiting; the client requires analgesia, antiemetic therapy, hydration assessment, and evaluation for obstruction, but pain severity alone does not outrank a threatened airway.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client with a scalp laceration and headache.',
        explanation:
          'Head trauma can deteriorate unexpectedly, so this client deserves timely assessment. However, option C already shows signs of an evolving airway emergency.',
      },
      nclexKeysIntro:
        'Emergency prioritization follows ABCs (Airway, Breathing, Circulation):',
      nclexKeysPoints: [
        'Facial burn + singed nasal hair + hoarseness + dysphagia = inhalation injury.',
        'Do not wait for complete obstruction \u2014 intubation becomes impossible once edema progresses.',
        'Threatened airway always comes first.',
      ],
      nclexKeysClosing:
        'In any burn or thermal-injury scenario, the airway is the first question. Singed nasal hair, soot in the mouth, hoarseness, or dysphagia = early intubation, not "wait and see."',
    }),
  },
];

// ── Super admin attribution ────────────────────────────────────────────
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2011@gmail.com';

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);
  log(`Questions to insert: ${questions.length}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  log('Connected to MongoDB.');
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const superAdmin = await User.findOne({
    email: SUPERADMIN_EMAIL,
    role: 'superadmin',
  }).select('_id email').lean();
  if (!superAdmin) {
    log(`✖ No super admin found with email "${SUPERADMIN_EMAIL}". Aborting.`);
    log(`  Set SUPERADMIN_EMAIL env var to override, or check the user exists.`);
    await mongoose.disconnect();
    process.exit(1);
  }
  log(`Attributing uploads to: ${superAdmin.email} (${superAdmin._id})`);

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const existing = await Question.findOne({ questionText: q.questionText });
    if (existing) {
      log(`  [${i + 1}/${questions.length}] SKIP (already exists): ${q.questionText.substring(0, 60)}...`);
      skipped++;
      continue;
    }

    if (APPLY) {
      const doc = await Question.create({
        type: 'multiple-choice',
        programType: 'NCLEX-PN',
        category: q.category,
        clientNeed: q.clientNeed,
        difficulty: q.difficulty,
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.correctAnswer,
        rationale: q.rationale,
        isDraft: false,
        reviewed: true,
        reviewedAt: new Date(),
        isNextGen: false,
        uploadedBy: superAdmin._id,
      });
      log(`  [${i + 1}/${questions.length}] INSERTED (${doc._id}): ${q.questionText.substring(0, 60)}...`);
      inserted++;
    } else {
      log(`  [${i + 1}/${questions.length}] WOULD INSERT: ${q.questionText.substring(0, 60)}...`);
      inserted++;
    }
  }

  log('─'.repeat(60));
  log(`Done. ${APPLY ? 'Inserted' : 'Would insert'}: ${inserted}, skipped: ${skipped}`);

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error('[insert-pn-batch3][ERROR]', e);
  process.exit(1);
});
