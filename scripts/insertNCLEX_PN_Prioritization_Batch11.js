/**
 * insertNCLEX_PN_Prioritization_Batch11.js
 * ─────────────────────────────────────────
 * Inserts 23 NCLEX-PN prioritization questions into the question bank:
 *   - 20 NEW questions from latest upload (file labeled "BATCH 10 Q181-Q200",
 *     but DB already has a previous Batch 10, so this is Batch 11)
 *   - 3 Batch 9 conflicts (Q173, Q175, Q180) that were previously skipped due
 *     to questionText collision. These are inserted with slightly modified
 *     questionText (added clarifying context phrase) per user instruction:
 *     "do something about the word that follows nclex pn since nothing is
 *     the same apart from the question text".
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true
 *
 * RATIONALE FORMAT (per user feedback):
 *   **MAJOR CONCEPT**
 *   **CORRECT OPTION**       → plain "C. text" (NO bullet, NO dash)
 *   **INCORRECT OPTIONS**    → each option prefixed with "- A. text" (WITH bullet)
 *   **CLOSEST DISTRACTOR**   → pure prose (no bullet, no letter prefix)
 *   **NURSING EXAM KEYS REASONING**
 *
 * Idempotent: skips insertion if a question with the same questionText already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch11.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch11.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch11]`, ...args);

// ── Rationale composer ────────────────────────────────────────────────
// CORRECT OPTION line: plain "C. text" (no bullet)
// INCORRECT OPTION lines: "- A. text" / "- B. text" / "- D. text" (WITH bullet)
// Explanations: own lines, unbulleted
// CLOSEST DISTRACTOR: prose only
function composeRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions,
  closestDistractor,
  nclexKeysReasoning,
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  majorConcept.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**CORRECT OPTION**');
  lines.push('');
  // CORRECT option: PLAIN, no bullet prefix
  lines.push(`${correctLetter.toUpperCase()}. ${correctOptionText}`);
  lines.push('');
  correctExplanation.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  for (const opt of incorrectOptions) {
    // INCORRECT options: PLAIN (no bullet) — per user instruction 2026-08-18
    lines.push(`${opt.letter.toUpperCase()}. ${opt.text}`);
    lines.push('');
    opt.explanation.split(/\n\n+/).forEach((p) => {
      if (p.trim()) { lines.push(p.trim()); lines.push(''); }
    });
  }
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  closestDistractor.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**NURSING EXAM KEYS REASONING**');
  lines.push('');
  nclexKeysReasoning.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── The 23 questions ──────────────────────────────────────────────────
const questions = [
  // ── Q181 (new) — Adult Health / Respiratory — knee replacement PE ──
  // MODIFIED questionText: added "on a medical-surgical unit" to disambiguate
  // from existing DB row with same stem but different scenario.
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients on a medical-surgical unit. Which client should the nurse assess first?',
    options: [
      'A client with chronic bronchitis who has thick sputum and an oxygen saturation of 91%, consistent with baseline.',
      'A client 3 days after knee replacement who suddenly reports pleuritic chest pain, dyspnea, and a feeling of impending doom.',
      'A client with pneumonia who has a temperature of 38.2°C (100.8°F) and reports fatigue.',
      'A client with obstructive sleep apnea who reports daytime sleepiness after not using prescribed CPAP overnight.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Pulmonary embolism can occur when a thrombus, commonly from a deep vein in the lower extremities, travels to the pulmonary circulation.\n\nClients recovering from orthopedic surgery are at increased risk because of venous stasis, endothelial injury, and a temporary hypercoagulable state.\n\nSudden pleuritic chest pain, dyspnea, tachycardia, hypoxemia, anxiety, and a sense of impending doom are classic warning signs.',
      correctLetter: 'B',
      correctOptionText:
        'A client 3 days after knee replacement who suddenly reports pleuritic chest pain, dyspnea, and a feeling of impending doom.',
      correctExplanation:
        'This client has both a major risk factor and a highly suspicious symptom cluster for pulmonary embolism.\n\nThe LPN/LVN should immediately assess respiratory rate, oxygen saturation, heart rate, blood pressure, level of consciousness, and other signs of cardiopulmonary compromise and rapidly notify the RN.\n\nA significant pulmonary embolism can suddenly obstruct pulmonary blood flow, impair oxygenation, increase right-sided cardiac strain, and cause shock or cardiac arrest.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic bronchitis who has thick sputum and an oxygen saturation of 91%, consistent with baseline.',
          explanation:
            'This oxygen saturation may appear low compared with a healthy adult, but it is consistent with the client\'s established baseline.\n\nThe client does not demonstrate an acute change.',
        },
        {
          letter: 'C',
          text: 'A client with pneumonia who has a temperature of 38.2°C (100.8°F) and reports fatigue.',
          explanation:
            'These findings are consistent with the diagnosis and require ongoing treatment and monitoring.\n\nThere is no evidence of acute respiratory deterioration.',
        },
        {
          letter: 'D',
          text: 'A client with obstructive sleep apnea who reports daytime sleepiness after not using prescribed CPAP overnight.',
          explanation:
            'Daytime somnolence may worsen when obstructive sleep apnea is inadequately treated.\n\nThis requires reinforcement of CPAP adherence but is not the most urgent problem.',
        },
      ],
      closestDistractor:
        'A. A saturation of 91% can appear concerning, but prioritization depends heavily on baseline and change in condition.\n\nOption B presents an acute, potentially fatal complication.',
      nclexKeysReasoning:
        'Postoperative orthopedic client + sudden dyspnea + pleuritic chest pain = think pulmonary embolism.\n\nAn acute respiratory change outranks chronic abnormal findings.',
    }),
  },

  // ── Q182 — Pharmacology / Diabetes Medications ─────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews the medication records of four clients scheduled for diagnostic procedures. Which situation requires priority clarification?',
    options: [
      'A client taking levothyroxine is scheduled for a thyroid ultrasound.',
      'A client taking metformin is scheduled to receive iodinated contrast and has impaired renal function.',
      'A client taking acetaminophen is scheduled for a chest radiograph.',
      'A client using an albuterol inhaler is scheduled for pulmonary function testing and has received instructions regarding medication use before testing.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Metformin is eliminated primarily through the kidneys.\n\nIn a client with impaired renal function, exposure to iodinated contrast may further worsen kidney function and increase the risk of metformin accumulation and lactic acidosis.\n\nMedication management around contrast procedures depends on renal status and current clinical guidance, so the prescription and timing require clarification.',
      correctLetter: 'B',
      correctOptionText:
        'A client taking metformin is scheduled to receive iodinated contrast and has impaired renal function.',
      correctExplanation:
        'This combination increases concern for acute kidney injury and subsequent metformin accumulation.\n\nThe LPN/LVN should identify the risk and clarify the medication plan before the procedure.\n\nThe client may require renal-function evaluation and temporary interruption of metformin depending on the specific procedure, renal function, and provider protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client taking levothyroxine is scheduled for a thyroid ultrasound.',
          explanation:
            'A thyroid ultrasound uses sound waves rather than iodinated contrast and generally does not create a medication interaction with levothyroxine.',
        },
        {
          letter: 'C',
          text: 'A client taking acetaminophen is scheduled for a chest radiograph.',
          explanation:
            'Routine chest radiography does not create a clinically meaningful interaction with acetaminophen.',
        },
        {
          letter: 'D',
          text: 'A client using an albuterol inhaler is scheduled for pulmonary function testing and has received instructions regarding medication use before testing.',
          explanation:
            'Medication timing can affect test results, but the client has already received procedure-specific instructions.\n\nNo unsafe situation is described.',
        },
      ],
      closestDistractor:
        'D. Bronchodilators can affect pulmonary-function results, but the question specifies that appropriate instructions have already been provided.',
      nclexKeysReasoning:
        'Metformin + contrast is not automatically the issue.\n\nAdd impaired renal function, and the risk becomes much more important.\n\nThink kidneys → metformin accumulation → lactic acidosis.',
    }),
  },

  // ── Q183 — Pediatrics / Fluid and Electrolytes ─────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN receives report on four children with gastrointestinal illness. Which child requires priority assessment?',
    options: [
      'A toddler who has had three loose stools and eagerly drinks oral rehydration solution.',
      'A preschooler who vomited twice overnight but has moist mucous membranes.',
      'An infant who is lethargic, has cool mottled extremities, weak peripheral pulses, and capillary refill of 5 seconds.',
      'A school-aged child who reports thirst after several episodes of diarrhea.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Severe dehydration in infants can progress to hypovolemic shock.\n\nSigns of inadequate perfusion include lethargy, delayed capillary refill, cool or mottled extremities, weak pulses, tachycardia, decreased urine output, and hypotension in later stages.\n\nInfants have limited fluid reserves and can deteriorate rapidly.',
      correctLetter: 'C',
      correctOptionText:
        'An infant who is lethargic, has cool mottled extremities, weak peripheral pulses, and capillary refill of 5 seconds.',
      correctExplanation:
        'This child is demonstrating evidence of circulatory compromise.\n\nCapillary refill of 5 seconds is markedly delayed, weak pulses suggest reduced stroke volume, and mottled cool extremities indicate peripheral vasoconstriction.\n\nLethargy may reflect reduced cerebral perfusion.\n\nThis child requires immediate assessment and likely urgent fluid resuscitation according to provider orders.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A toddler who has had three loose stools and eagerly drinks oral rehydration solution.',
          explanation:
            'The child is actively replacing losses and does not show evidence of poor perfusion.',
        },
        {
          letter: 'B',
          text: 'A preschooler who vomited twice overnight but has moist mucous membranes.',
          explanation:
            'The child has had some fluid loss but retains evidence of adequate hydration.',
        },
        {
          letter: 'D',
          text: 'A school-aged child who reports thirst after several episodes of diarrhea.',
          explanation:
            'Thirst is an early compensatory sign of fluid deficit.\n\nIt requires oral rehydration but is less concerning than shock.',
        },
      ],
      closestDistractor:
        'D. Thirst does indicate dehydration, but option C demonstrates advanced perfusion abnormalities.',
      nclexKeysReasoning:
        'Pediatric dehydration priority:\n\nDo not choose the child with the most diarrhea.\n\nChoose the child with poor perfusion.\n\nCool + mottled + weak pulses + delayed refill + lethargy = shock.',
    }),
  },

  // ── Q184 — Adult Health / Neurological ─────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is reinforcing home-care instructions with four clients who have multiple sclerosis. Which statement requires priority correction?',
    options: [
      '“I\'ll plan demanding activities during the time of day when I have the most energy.”',
      '“I\'ll use strategies to avoid becoming overheated.”',
      '“When my muscles feel weak, I\'ll exercise vigorously until the strength returns.”',
      '“I\'ll alternate periods of activity with rest.”',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Clients with multiple sclerosis commonly experience fatigue and temporary worsening of neurological symptoms with excessive exertion or increased body temperature.\n\nEnergy conservation and activity pacing are important.\n\nOverexertion does not reverse neurological weakness and may worsen fatigue.',
      correctLetter: 'C',
      correctOptionText:
        '“When my muscles feel weak, I\'ll exercise vigorously until the strength returns.”',
      correctExplanation:
        'This reflects unsafe understanding.\n\nExercise is beneficial when appropriately planned, but pushing through significant neurological fatigue can worsen symptoms and increase fall or injury risk.\n\nThe client should use prescribed exercise, scheduled rest periods, and activity pacing rather than vigorous exertion during periods of weakness.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '“I\'ll plan demanding activities during the time of day when I have the most energy.”',
          explanation:
            'This is an effective energy-conservation strategy.',
        },
        {
          letter: 'B',
          text: '“I\'ll use strategies to avoid becoming overheated.”',
          explanation:
            'Heat can temporarily worsen neurological symptoms in MS, so temperature control is important.',
        },
        {
          letter: 'D',
          text: '“I\'ll alternate periods of activity with rest.”',
          explanation:
            'This helps prevent excessive fatigue and supports functional independence.',
        },
      ],
      closestDistractor:
        'None of the other statements is unsafe.',
      nclexKeysReasoning:
        'MS teaching:\n\nConserve energy.\n\nAvoid overheating.\n\nExercise appropriately.\n\nDo not “push through” neurological fatigue.',
    }),
  },

  // ── Q185 — Maternal & Newborn Health / Intrapartum Care ────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting the RN during four deliveries. Which situation requires immediate action?',
    options: [
      'A laboring client at 10 cm dilation reports intense rectal pressure.',
      'After delivery of the fetal head, it retracts tightly against the perineum and the shoulders fail to deliver with the next contraction.',
      'A client in transition becomes nauseated and begins trembling.',
      'A client has a small amount of blood-tinged mucus during the second stage of labor.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Shoulder dystocia occurs when the fetal shoulders become impacted after the head has delivered.\n\nThe “turtle sign,” in which the fetal head retracts against the perineum, is a classic warning finding.\n\nThis is an obstetric emergency because prolonged compression can compromise fetal oxygenation and increase the risk for maternal and neonatal injury.',
      correctLetter: 'B',
      correctOptionText:
        'After delivery of the fetal head, it retracts tightly against the perineum and the shoulders fail to deliver with the next contraction.',
      correctExplanation:
        'This presentation indicates shoulder dystocia.\n\nThe LPN/LVN should immediately summon assistance and support the RN and obstetric team with prescribed maneuvers such as maternal position changes.\n\nFundal pressure should not be applied because it may worsen impaction.\n\nThe focus is rapid resolution while minimizing fetal and maternal injury.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A laboring client at 10 cm dilation reports intense rectal pressure.',
          explanation:
            'Rectal pressure is expected as the fetal presenting part descends.',
        },
        {
          letter: 'C',
          text: 'A client in transition becomes nauseated and begins trembling.',
          explanation:
            'These are common physiological responses during advanced labor.',
        },
        {
          letter: 'D',
          text: 'A client has a small amount of blood-tinged mucus during the second stage of labor.',
          explanation:
            'Bloody show can occur with cervical change and descent.',
        },
      ],
      closestDistractor:
        'A. Intense rectal pressure can indicate imminent birth, but it is not a complication by itself.',
      nclexKeysReasoning:
        'Head delivers → retracts against perineum → shoulders stuck.\n\nThink shoulder dystocia.\n\nThis is an obstetric emergency.',
    }),
  },

  // ── Q186 — Mental Health / Cognitive Disorders ─────────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four older adult clients. Which client requires priority assessment?',
    options: [
      'A client with Alzheimer disease who repeatedly asks what day it is.',
      'A client with chronic dementia who requires assistance locating the dining room.',
      'A previously oriented client who becomes acutely confused, attempts to climb out of bed, and reports seeing animals on the wall.',
      'A client with moderate dementia who becomes more confused during the evening.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Delirium is characterized by an acute, fluctuating disturbance in attention, awareness, and cognition.\n\nIt is often triggered by an underlying physiological problem such as infection, medication toxicity, hypoxia, electrolyte imbalance, dehydration, pain, or metabolic disturbance.\n\nAcute confusion in a previously oriented older adult is not an expected consequence of aging and requires prompt evaluation.',
      correctLetter: 'C',
      correctOptionText:
        'A previously oriented client who becomes acutely confused, attempts to climb out of bed, and reports seeing animals on the wall.',
      correctExplanation:
        'The abrupt change strongly suggests delirium.\n\nThe attempt to climb out of bed also creates an immediate fall risk.\n\nThe nurse should assess vital signs, oxygenation, blood glucose, medication changes, pain, hydration, urinary symptoms, infection indicators, and other possible physiological causes.\n\nThe underlying condition must be identified rather than simply treating the behavior as dementia.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with Alzheimer disease who repeatedly asks what day it is.',
          explanation:
            'Memory impairment and repetitive questions are expected features of dementia.',
        },
        {
          letter: 'B',
          text: 'A client with chronic dementia who requires assistance locating the dining room.',
          explanation:
            'Disorientation to place can occur with chronic cognitive impairment.',
        },
        {
          letter: 'D',
          text: 'A client with moderate dementia who becomes more confused during the evening.',
          explanation:
            'This may reflect sundowning, which is common in dementia.\n\nThe client still requires safety measures, but the change is less acute and unexpected than option C.',
        },
      ],
      closestDistractor:
        'D. Both clients are confused, but the key distinction is acute change from baseline.',
      nclexKeysReasoning:
        'Dementia = chronic and progressive.\n\nDelirium = acute and fluctuating.\n\nA previously oriented client who becomes suddenly confused should trigger a search for a medical cause.',
    }),
  },

  // ── Q187 — Adult Health / Oncology (Neutropenia) ───────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN observes care being provided to four immunocompromised clients. Which situation requires immediate correction?',
    options: [
      'A client with neutropenia performs hand hygiene before eating.',
      'A client with severe neutropenia is served a meal containing raw sprouts.',
      'A client with thrombocytopenia uses an electric razor.',
      'A client receiving chemotherapy uses a soft toothbrush.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Severe neutropenia increases susceptibility to foodborne and environmental infections.\n\nRaw sprouts can harbor bacteria because warm, humid growing conditions allow microorganisms such as Salmonella and E. coli to multiply.\n\nClients with significant immune suppression should follow food-safety precautions appropriate to their treatment plan.',
      correctLetter: 'B',
      correctOptionText:
        'A client with severe neutropenia is served a meal containing raw sprouts.',
      correctExplanation:
        'The meal should be corrected before the client consumes the sprouts.\n\nThe client has limited ability to fight infection, and contaminated food can result in serious systemic illness.\n\nThe nurse should reinforce safe food preparation and avoidance of high-risk raw foods according to institutional guidance.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with neutropenia performs hand hygiene before eating.',
          explanation:
            'This is an essential infection-prevention measure.',
        },
        {
          letter: 'C',
          text: 'A client with thrombocytopenia uses an electric razor.',
          explanation:
            'This reduces bleeding risk.',
        },
        {
          letter: 'D',
          text: 'A client receiving chemotherapy uses a soft toothbrush.',
          explanation:
            'A soft toothbrush helps maintain oral hygiene while limiting gum trauma.',
        },
      ],
      closestDistractor:
        'D. Mouth care is important in immunocompromised clients, but a soft toothbrush is an appropriate intervention.',
      nclexKeysReasoning:
        'Neutropenia = prevent infection exposure.\n\nRaw sprouts are a high-risk food because they may contain harmful bacteria.',
    }),
  },

  // ── Q188 — Adult Health / Endocrine (DI) ───────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients with endocrine disorders. Which finding requires priority follow-up?',
    options: [
      'A client with diabetes insipidus who has produced 1,800 mL of dilute urine in 4 hours and has a blood pressure of 88/52 mmHg.',
      'A client with hypothyroidism who reports constipation and fatigue.',
      'A client with Cushing syndrome who has thin extremities and truncal obesity.',
      'A client with hyperparathyroidism who reports chronic constipation.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Diabetes insipidus causes excessive excretion of dilute urine because of inadequate antidiuretic hormone activity or decreased renal response to ADH.\n\nLarge fluid losses can rapidly lead to dehydration, hypernatremia, hypotension, tachycardia, neurological changes, and hypovolemic shock.',
      correctLetter: 'A',
      correctOptionText:
        'A client with diabetes insipidus who has produced 1,800 mL of dilute urine in 4 hours and has a blood pressure of 88/52 mmHg.',
      correctExplanation:
        'The client is losing fluid faster than it can likely be replaced and already has evidence of circulatory compromise.\n\nThe nurse should assess heart rate, mental status, mucous membranes, urine output, fluid replacement, serum sodium, and other relevant laboratory findings.\n\nThe hypotension makes this an immediate priority.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client with hypothyroidism who reports constipation and fatigue.',
          explanation:
            'These are expected manifestations of a reduced metabolic rate.',
        },
        {
          letter: 'C',
          text: 'A client with Cushing syndrome who has thin extremities and truncal obesity.',
          explanation:
            'These are characteristic chronic effects of cortisol excess.',
        },
        {
          letter: 'D',
          text: 'A client with hyperparathyroidism who reports chronic constipation.',
          explanation:
            'Hypercalcemia can reduce GI motility and cause constipation.\n\nThis is not an acute finding.',
        },
      ],
      closestDistractor:
        'None of the other options describes circulatory instability.',
      nclexKeysReasoning:
        'DI = excessive free-water loss.\n\nVery high urine output + low blood pressure = volume depletion with threatened circulation.',
    }),
  },

  // ── Q189 — Fundamentals / IV Therapy ───────────────────────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN assesses four peripheral IV sites. Which finding requires the most immediate action?',
    options: [
      'Mild bruising around an IV site inserted yesterday.',
      'Coolness and swelling around a site infusing normal saline.',
      'Burning, blistering, and swelling at a site infusing a vesicant medication.',
      'A small amount of dried blood beneath an intact transparent dressing.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Extravasation occurs when a vesicant medication leaks into surrounding tissue.\n\nUnlike ordinary infiltration with nonvesicant fluids, vesicant extravasation can cause severe tissue injury, blistering, necrosis, and possible loss of function.\n\nImmediate recognition and management are necessary to limit damage.',
      correctLetter: 'C',
      correctOptionText:
        'Burning, blistering, and swelling at a site infusing a vesicant medication.',
      correctExplanation:
        'The infusion should be stopped immediately.\n\nThe catheter is generally left in place initially so medication may be aspirated and a specific antidote administered if indicated, depending on the vesicant and institutional protocol.\n\nThe nurse should not routinely flush the line because flushing may push additional medication into the tissue.\n\nFurther management may include elevation and specific warm or cold applications depending on the medication involved.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Mild bruising around an IV site inserted yesterday.',
          explanation:
            'Small bruises can occur from insertion trauma.\n\nThe site should be monitored but does not indicate active tissue injury.',
        },
        {
          letter: 'B',
          text: 'Coolness and swelling around a site infusing normal saline.',
          explanation:
            'This suggests infiltration of a nonvesicant solution.\n\nThe infusion should be stopped and the site managed, but the risk of tissue necrosis is lower than with vesicant extravasation.',
        },
        {
          letter: 'D',
          text: 'A small amount of dried blood beneath an intact transparent dressing.',
          explanation:
            'A small amount of old blood may occur after insertion and does not necessarily require immediate replacement of the IV.',
        },
      ],
      closestDistractor:
        'B. Both B and C describe fluid leaving the vein.\n\nThe key difference is:\n\nInfiltration = nonvesicant.\n\nExtravasation = vesicant and tissue-destroying.',
      nclexKeysReasoning:
        'Vesicant + burning + blistering = extravasation.\n\nStop the medication immediately.\n\nDo not blindly flush.',
    }),
  },

  // ── Q190 — Pediatrics / Neurological ───────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four pediatric clients with neurological conditions. Which finding requires immediate reporting?',
    options: [
      'A child with a concussion who reports mild headache after reading.',
      'An infant with increased intracranial pressure who develops a high-pitched cry and a tense, bulging fontanel.',
      'A child with migraine who requests a darkened room.',
      'A child with cerebral palsy who has chronic muscle spasticity.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Infants with increased intracranial pressure may show findings different from older children because the cranial sutures and fontanels are not yet fully closed.\n\nA tense bulging fontanel, high-pitched cry, irritability, increasing head circumference, vomiting, or downward gaze can indicate worsening intracranial pressure.',
      correctLetter: 'B',
      correctOptionText:
        'An infant with increased intracranial pressure who develops a high-pitched cry and a tense, bulging fontanel.',
      correctExplanation:
        'These findings indicate significant intracranial pressure.\n\nThe nurse should promptly assess level of responsiveness, pupils, respiratory pattern, vital signs, seizure activity, and other neurological changes and immediately report deterioration.\n\nIf ICP continues to rise, cerebral perfusion may decrease and brain herniation can occur.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A child with a concussion who reports mild headache after reading.',
          explanation:
            'This requires monitoring, but mild headache can occur during concussion recovery.\n\nWorsening headache, repeated vomiting, or declining consciousness would be more concerning.',
        },
        {
          letter: 'C',
          text: 'A child with migraine who requests a darkened room.',
          explanation:
            'Photophobia commonly accompanies migraine.\n\nA quiet dark environment is therapeutic.',
        },
        {
          letter: 'D',
          text: 'A child with cerebral palsy who has chronic muscle spasticity.',
          explanation:
            'This is an expected long-term manifestation.',
        },
      ],
      closestDistractor:
        'A. Headache after concussion always deserves attention, but the infant in B has objective signs of increased ICP.',
      nclexKeysReasoning:
        'Infant neurological warning signs include:\n\nBulging fontanel.\n\nHigh-pitched cry.\n\nIncreasing head circumference.\n\nSetting-sun eyes.\n\nThese should not be dismissed as routine irritability.',
    }),
  },

  // ── Q191 — Pharmacology / Anticoagulants ───────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is reinforcing medication teaching with four clients. Which statement requires priority follow-up?',
    options: [
      '“I\'ll tell my dentist that I take warfarin.”',
      '“I\'ll try to keep my intake of vitamin K-containing foods consistent.”',
      '“I\'ll take aspirin whenever I develop a headache because it is available without a prescription.”',
      '“I\'ll use an electric razor instead of a blade.”',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Warfarin increases bleeding risk.\n\nAspirin inhibits platelet aggregation and can further increase the risk of gastrointestinal and other bleeding when combined with warfarin unless specifically prescribed.\n\nClients should consult the healthcare provider before starting over-the-counter medications.',
      correctLetter: 'C',
      correctOptionText:
        '“I\'ll take aspirin whenever I develop a headache because it is available without a prescription.”',
      correctExplanation:
        'This is unsafe.\n\nThe fact that aspirin is available over the counter does not make it safe to combine with warfarin.\n\nThe client should use only analgesics approved by the healthcare provider and should review all OTC medications and supplements for interactions.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '“I\'ll tell my dentist that I take warfarin.”',
          explanation:
            'This is important because dental procedures can cause bleeding and may require special planning.',
        },
        {
          letter: 'B',
          text: '“I\'ll try to keep my intake of vitamin K-containing foods consistent.”',
          explanation:
            'The goal is consistency rather than completely eliminating vitamin K-rich foods.\n\nLarge fluctuations can affect the INR.',
        },
        {
          letter: 'D',
          text: '“I\'ll use an electric razor instead of a blade.”',
          explanation:
            'This reduces the risk of cuts and is an appropriate bleeding precaution.',
        },
      ],
      closestDistractor:
        'B. Many clients mistakenly think vitamin K foods must be avoided completely.\n\nConsistency is the correct principle.',
      nclexKeysReasoning:
        'Warfarin teaching:\n\nBleeding precautions.\n\nConsistent vitamin K.\n\nAvoid unapproved aspirin/NSAIDs.\n\nReport abnormal bleeding.',
    }),
  },

  // ── Q192 — Adult Health / Postoperative Care ───────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four postoperative clients. Which client requires priority assessment?',
    options: [
      'A client 12 hours after abdominal surgery who has absent bowel sounds and has not passed flatus.',
      'A client 3 days after abdominal surgery who develops increasing abdominal distention, nausea, vomiting, and absent bowel sounds.',
      'A client 24 hours after surgery who reports incisional discomfort when coughing.',
      'A client 8 hours after surgery who has not yet had a bowel movement.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Temporary decreased gastrointestinal motility is expected shortly after abdominal surgery.\n\nHowever, persistent or worsening absence of bowel activity accompanied by distention, nausea, and vomiting several days later suggests paralytic ileus or another postoperative obstruction-related complication.',
      correctLetter: 'B',
      correctOptionText:
        'A client 3 days after abdominal surgery who develops increasing abdominal distention, nausea, vomiting, and absent bowel sounds.',
      correctExplanation:
        'The timing and worsening symptoms are abnormal.\n\nThe client may have paralytic ileus, causing accumulation of gas and gastrointestinal contents.\n\nThe nurse should assess abdominal findings, vomiting characteristics, fluid and electrolyte status, intake and output, and notify the RN/provider.\n\nThe client may require bowel rest, NG decompression, IV fluids, and correction of contributing factors.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client 12 hours after abdominal surgery who has absent bowel sounds and has not passed flatus.',
          explanation:
            'Reduced or absent bowel sounds may occur early after surgery because of anesthesia and bowel manipulation.',
        },
        {
          letter: 'C',
          text: 'A client 24 hours after surgery who reports incisional discomfort when coughing.',
          explanation:
            'Pain with coughing is expected and should be managed with splinting and analgesia.',
        },
        {
          letter: 'D',
          text: 'A client 8 hours after surgery who has not yet had a bowel movement.',
          explanation:
            'A bowel movement is not expected this soon after many procedures.',
        },
      ],
      closestDistractor:
        'A. Both clients have absent bowel sounds.\n\nThe difference is timing plus symptoms.\n\nAt 12 hours, it may be expected.\n\nAt 3 days with distention and vomiting, it is concerning.',
      nclexKeysReasoning:
        'Post-op findings depend on when they occur.\n\nEarly decreased motility can be expected.\n\nPersistent absence + distention + vomiting = possible ileus.',
    }),
  },

  // ── Q193 — Maternal & Newborn Health / Newborn Care ────────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four newborns. Which finding requires priority reporting?',
    options: [
      'A 3-day-old breastfed newborn with mild jaundice of the face and upper chest.',
      'A 12-hour-old newborn who develops visible jaundice extending over the face and trunk.',
      'A 4-day-old newborn who feeds every 2–3 hours and has yellow-brown stools.',
      'A 2-day-old newborn who has lost 5% of birth weight.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Jaundice appearing during the first 24 hours of life is considered pathologic until evaluated.\n\nIt may indicate hemolysis, blood-group incompatibility, infection, or another disorder causing rapid bilirubin accumulation.\n\nHigh unconjugated bilirubin levels can cross the blood-brain barrier and cause bilirubin encephalopathy or kernicterus.',
      correctLetter: 'B',
      correctOptionText:
        'A 12-hour-old newborn who develops visible jaundice extending over the face and trunk.',
      correctExplanation:
        'The timing is the major concern.\n\nPhysiological jaundice generally appears after the first 24 hours.\n\nJaundice within 12 hours requires prompt bilirubin measurement and evaluation for pathological causes.\n\nThe extension over the trunk may also indicate a greater bilirubin burden.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A 3-day-old breastfed newborn with mild jaundice of the face and upper chest.',
          explanation:
            'Physiological jaundice commonly becomes visible after the first day and may peak around days 3–5 in term infants.\n\nThe newborn still requires routine bilirubin monitoring based on age and risk factors.',
        },
        {
          letter: 'C',
          text: 'A 4-day-old newborn who feeds every 2–3 hours and has yellow-brown stools.',
          explanation:
            'These are positive findings suggesting adequate feeding and stool progression.',
        },
        {
          letter: 'D',
          text: 'A 2-day-old newborn who has lost 5% of birth weight.',
          explanation:
            'Some postnatal weight loss is expected because of fluid shifts.\n\nA 5% loss is generally not concerning by itself.',
        },
      ],
      closestDistractor:
        'A. Both newborns are jaundiced, but timing distinguishes normal from potentially pathological jaundice.',
      nclexKeysReasoning:
        'Newborn jaundice:\n\nBefore 24 hours = abnormal until evaluated.\n\nTiming matters more than simply seeing yellow skin.',
    }),
  },

  // ── Q194 — Adult Health / Oncology (Tumor Lysis) ───────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients receiving cancer treatment. Which client should be assessed first?',
    options: [
      'A client receiving radiation who reports fatigue and dry skin.',
      'A client 24 hours after beginning chemotherapy who develops muscle weakness, nausea, decreased urine output, and cardiac rhythm changes.',
      'A client receiving chemotherapy who reports alopecia.',
      'A client with advanced cancer who reports decreased appetite.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Tumor lysis syndrome occurs when large numbers of malignant cells break down rapidly, often after chemotherapy.\n\nIntracellular contents are released into the bloodstream, producing hyperkalemia, hyperphosphatemia, hypocalcemia, and hyperuricemia.\n\nComplications include dysrhythmias, seizures, acute kidney injury, and death.',
      correctLetter: 'B',
      correctOptionText:
        'A client 24 hours after beginning chemotherapy who develops muscle weakness, nausea, decreased urine output, and cardiac rhythm changes.',
      correctExplanation:
        'The timing and multisystem findings strongly suggest tumor lysis syndrome.\n\nCardiac rhythm changes may reflect hyperkalemia, while decreased urine output may indicate uric-acid-related acute kidney injury.\n\nThe client requires urgent assessment of cardiac status, renal function, electrolytes, fluid balance, and laboratory values.\n\nPrompt treatment may include aggressive hydration and medications to reduce uric acid according to prescription.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving radiation who reports fatigue and dry skin.',
          explanation:
            'Both can occur during radiation treatment and require supportive care.',
        },
        {
          letter: 'C',
          text: 'A client receiving chemotherapy who reports alopecia.',
          explanation:
            'Hair loss is a common treatment effect and does not indicate acute physiological instability.',
        },
        {
          letter: 'D',
          text: 'A client with advanced cancer who reports decreased appetite.',
          explanation:
            'Poor appetite is common and affects nutrition but is not as urgent as a potentially fatal metabolic emergency.',
        },
      ],
      closestDistractor:
        'A. Radiation complications can become serious, but the findings listed are common expected effects.',
      nclexKeysReasoning:
        'Chemotherapy starts + rapid metabolic deterioration = think tumor lysis syndrome.\n\nWatch especially for:\n\nK⁺ up.\n\nPhosphate up.\n\nCalcium down.\n\nUric acid up.\n\nKidneys and heart at risk.',
    }),
  },

  // ── Q195 — Mental Health / Therapeutic Environment ─────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN observes four situations on a psychiatric unit. Which situation requires immediate intervention?',
    options: [
      'Staff use verbal de-escalation with an increasingly agitated client.',
      'A client in seclusion is monitored according to facility policy.',
      'A client who refuses to attend group therapy is placed in seclusion until willing to cooperate.',
      'A client at risk for violence is moved to a quieter environment.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Seclusion and restraints are restrictive interventions used only when necessary to protect the client or others from immediate danger and when less restrictive interventions are ineffective.\n\nThey must never be used as punishment, coercion, convenience, or to force treatment participation.',
      correctLetter: 'C',
      correctOptionText:
        'A client who refuses to attend group therapy is placed in seclusion until willing to cooperate.',
      correctExplanation:
        'This is an inappropriate and potentially unlawful use of seclusion.\n\nDeclining a group activity does not create an immediate safety threat.\n\nThe nurse should intervene and ensure the client is treated using the least restrictive approach.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Staff use verbal de-escalation with an increasingly agitated client.',
          explanation:
            'This is an appropriate least-restrictive intervention.',
        },
        {
          letter: 'B',
          text: 'A client in seclusion is monitored according to facility policy.',
          explanation:
            'Clients in seclusion require ongoing observation and assessment.\n\nThis is appropriate when seclusion itself is clinically justified.',
        },
        {
          letter: 'D',
          text: 'A client at risk for violence is moved to a quieter environment.',
          explanation:
            'Reducing environmental stimulation can prevent escalation and is an appropriate early intervention.',
        },
      ],
      closestDistractor:
        'B. Seclusion itself may sound concerning, but the question says the client is being monitored appropriately.\n\nThe problem in C is the reason seclusion is being used.',
      nclexKeysReasoning:
        'Restraint/seclusion rule:\n\nSafety, not punishment.\n\nNever use restrictive interventions to force compliance.',
    }),
  },

  // ── Q196 — Adult Health / Gastrointestinal ─────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is assisting four clients with meal selection. Which meal choice requires priority correction?',
    options: [
      'A client with cholecystitis chooses fried chicken, French fries, and whole milk.',
      'A client with chronic constipation chooses oatmeal, fruit, and water.',
      'A client with iron-deficiency anemia chooses lean beef and leafy vegetables.',
      'A client with hypertension chooses baked fish, brown rice, and fresh vegetables.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Fat intake stimulates gallbladder contraction.\n\nIn acute or symptomatic cholecystitis, high-fat meals can intensify gallbladder pain and worsen gastrointestinal discomfort.\n\nA lower-fat diet is generally better tolerated.',
      correctLetter: 'A',
      correctOptionText:
        'A client with cholecystitis chooses fried chicken, French fries, and whole milk.',
      correctExplanation:
        'All three choices are relatively high in fat.\n\nThe client should be encouraged to select lower-fat options such as baked or grilled lean protein, vegetables, grains, and lower-fat dairy when appropriate.\n\nReducing dietary fat can decrease stimulation of the inflamed gallbladder.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client with chronic constipation chooses oatmeal, fruit, and water.',
          explanation:
            'This provides fiber and hydration and is an appropriate choice.',
        },
        {
          letter: 'C',
          text: 'A client with iron-deficiency anemia chooses lean beef and leafy vegetables.',
          explanation:
            'These foods provide dietary iron and support treatment.',
        },
        {
          letter: 'D',
          text: 'A client with hypertension chooses baked fish, brown rice, and fresh vegetables.',
          explanation:
            'This meal is generally lower in saturated fat and can fit within a heart-healthy, lower-sodium eating pattern depending on preparation.',
        },
      ],
      closestDistractor:
        'D. Sodium content still depends on preparation, but nothing in the option indicates excessive sodium.',
      nclexKeysReasoning:
        'Cholecystitis = avoid high-fat meals.\n\nFat causes gallbladder contraction and may worsen pain.',
    }),
  },

  // ── Q197 — Health Promotion & Maintenance / Adolescent Safety ──────
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is participating in health screening for four adolescents. Which finding requires the most immediate follow-up?',
    options: [
      'An adolescent reports sleeping 7 hours on most school nights.',
      'An adolescent reports drinking energy drinks before sports practice.',
      'An adolescent privately reports frequently riding with a friend who drives after drinking alcohol.',
      'An adolescent reports spending several hours daily using a smartphone.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Health promotion prioritizes behaviors that place the client at immediate risk for serious injury or death.\n\nRiding with an alcohol-impaired driver creates a direct and recurrent risk for motor vehicle collision, traumatic injury, and death.',
      correctLetter: 'C',
      correctOptionText:
        'An adolescent privately reports frequently riding with a friend who drives after drinking alcohol.',
      correctExplanation:
        'The risk is immediate, severe, and repeated.\n\nThe nurse should assess the adolescent\'s safety plan, access to alternative transportation, ability to contact a trusted adult, and understanding of impaired-driving risk.\n\nThe goal is practical harm prevention without judgment.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'An adolescent reports sleeping 7 hours on most school nights.',
          explanation:
            'Many adolescents benefit from more sleep, and inadequate sleep deserves counseling.\n\nHowever, it is not as immediately dangerous as repeated exposure to impaired driving.',
        },
        {
          letter: 'B',
          text: 'An adolescent reports drinking energy drinks before sports practice.',
          explanation:
            'High caffeine intake may cause palpitations, dehydration concerns, or sleep disruption and warrants education.\n\nThe immediate injury risk is lower than in option C.',
        },
        {
          letter: 'D',
          text: 'An adolescent reports spending several hours daily using a smartphone.',
          explanation:
            'Excessive screen time may affect sleep, activity, and mental well-being but does not represent the same immediate threat.',
        },
      ],
      closestDistractor:
        'B. Energy drinks during athletics can carry health risks, but riding with an intoxicated driver presents a much more immediate chance of catastrophic injury.',
      nclexKeysReasoning:
        'Health-promotion priority still follows safety.\n\nAsk:\n\nWhich behavior could kill the client tonight?',
    }),
  },

  // ── Q198 — Adult Health / Fluid and Electrolytes ───────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory findings for four clients. Which client requires priority assessment?',
    options: [
      'A client with sodium of 132 mEq/L who reports mild nausea.',
      'A client with sodium of 124 mEq/L who reports headache but is alert and oriented.',
      'A client with sodium of 116 mEq/L who becomes confused and develops muscle twitching.',
      'A client with sodium of 134 mEq/L who is receiving a thiazide diuretic.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Severe hyponatremia causes water to shift into brain cells, creating cerebral edema.\n\nNeurological manifestations may include headache, confusion, lethargy, muscle twitching, seizures, coma, and respiratory arrest.\n\nThe severity of symptoms and rate of sodium decline are clinically important.',
      correctLetter: 'C',
      correctOptionText:
        'A client with sodium of 116 mEq/L who becomes confused and develops muscle twitching.',
      correctExplanation:
        'This client has severe symptomatic hyponatremia.\n\nConfusion indicates cerebral dysfunction, and muscle twitching may precede seizure activity.\n\nThe nurse should promptly assess neurological status, initiate seizure precautions as indicated, and immediately report the findings.\n\nCorrection of severe hyponatremia must be carefully controlled because overly rapid sodium correction can cause serious neurological injury.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with sodium of 132 mEq/L who reports mild nausea.',
          explanation:
            'This is mild hyponatremia and does not indicate immediate neurological compromise.',
        },
        {
          letter: 'B',
          text: 'A client with sodium of 124 mEq/L who reports headache but is alert and oriented.',
          explanation:
            'This is more significant and deserves timely assessment, but the client remains neurologically intact compared with C.',
        },
        {
          letter: 'D',
          text: 'A client with sodium of 134 mEq/L who is receiving a thiazide diuretic.',
          explanation:
            'Thiazide diuretics can contribute to hyponatremia, but this value is only mildly decreased.',
        },
      ],
      closestDistractor:
        'B. A sodium of 124 is significantly abnormal, but symptoms determine priority.\n\nOption C already has neurological deterioration.',
      nclexKeysReasoning:
        'Electrolyte questions:\n\nDo not choose the abnormal number alone.\n\nChoose the abnormal number plus dangerous symptoms.\n\nNa⁺ 116 + confusion/twitching = seizure risk.',
    }),
  },

  // ── Q199 — Leadership & Management / Delegation ────────────────────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'medium',
    questionText:
      'An experienced LPN/LVN is supervising an experienced UAP. Which task is most appropriate to delegate?',
    options: [
      'Assess a client\'s skin after removal of a pressure-relieving device.',
      'Determine whether a postoperative client is ready to ambulate for the first time.',
      'Assist a stable client who has previously ambulated safely with a walker to the bathroom.',
      'Evaluate a client\'s tolerance of activity after ambulation.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'UAPs may perform routine tasks for stable clients when the task has predictable outcomes and does not require nursing assessment, teaching, interpretation, or evaluation.\n\nThe licensed nurse remains responsible for assessing the client, determining readiness, and evaluating the response.',
      correctLetter: 'C',
      correctOptionText:
        'Assist a stable client who has previously ambulated safely with a walker to the bathroom.',
      correctExplanation:
        'The client is stable, and the method of ambulation has already been established.\n\nThe UAP can assist with the routine activity and report any abnormal findings to the LPN/LVN.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Assess a client\'s skin after removal of a pressure-relieving device.',
          explanation:
            'Assessment requires licensed nursing judgment.\n\nA UAP can observe and report redness or skin changes but does not independently perform a nursing assessment.',
        },
        {
          letter: 'B',
          text: 'Determine whether a postoperative client is ready to ambulate for the first time.',
          explanation:
            'First-time postoperative ambulation requires assessment of blood pressure, pain, strength, balance, neurological status, and safety.\n\nA licensed nurse should determine readiness.',
        },
        {
          letter: 'D',
          text: 'Evaluate a client\'s tolerance of activity after ambulation.',
          explanation:
            'Evaluation requires interpretation of the client\'s response and remains a nursing responsibility.',
        },
      ],
      closestDistractor:
        'B. UAPs commonly assist with ambulation, but the first postoperative ambulation requires nursing assessment before delegation.',
      nclexKeysReasoning:
        'UAP:\n\nRoutine.\n\nStable.\n\nPredictable.\n\nPreviously established.\n\nNot:\n\nAssess.\n\nTeach.\n\nEvaluate.\n\nMake clinical decisions.',
    }),
  },

  // ── Q200 — Emergency Nursing / Triage ──────────────────────────────
  {
    category: 'Emergency Nursing',
    clientNeed: 'Management of Care',
    difficulty: 'hard',
    questionText:
      'Four clients arrive at an urgent care center simultaneously. Which client requires the most immediate escalation for emergency treatment?',
    options: [
      'A client with a deep hand laceration whose bleeding is controlled with direct pressure and whose fingers remain warm.',
      'A client with fever, severe headache, neck stiffness, and a new nonblanching purple rash.',
      'A client with an ankle injury who cannot bear weight but has a palpable pedal pulse.',
      'A client with vomiting and diarrhea who is alert, thirsty, and has dry oral mucosa.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Fever, severe headache, and neck stiffness are concerning for meningitis.\n\nA nonblanching petechial or purpuric rash raises particular concern for meningococcal disease and meningococcemia.\n\nThis infection can progress rapidly to septic shock, disseminated intravascular coagulation, multiorgan failure, and death.',
      correctLetter: 'B',
      correctOptionText:
        'A client with fever, severe headache, neck stiffness, and a new nonblanching purple rash.',
      correctExplanation:
        'The client requires immediate escalation for emergency evaluation and treatment.\n\nThe nonblanching rash suggests bleeding into the skin and possible invasive meningococcal infection.\n\nAppropriate droplet precautions should be implemented, and urgent antimicrobial and sepsis management may be required.\n\nThis client\'s condition can deteriorate within hours.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with a deep hand laceration whose bleeding is controlled with direct pressure and whose fingers remain warm.',
          explanation:
            'The client requires wound evaluation, possible repair, tetanus review, and assessment of tendon or nerve injury.\n\nHowever, hemorrhage is controlled and distal perfusion is preserved.',
        },
        {
          letter: 'C',
          text: 'A client with an ankle injury who cannot bear weight but has a palpable pedal pulse.',
          explanation:
            'The client may have a fracture and needs imaging, immobilization, and pain control, but distal circulation is intact.',
        },
        {
          letter: 'D',
          text: 'A client with vomiting and diarrhea who is alert, thirsty, and has dry oral mucosa.',
          explanation:
            'The client is likely dehydrated and requires fluid assessment and replacement.\n\nHowever, the client remains alert and does not demonstrate severe shock.',
        },
      ],
      closestDistractor:
        'D. Dehydration can progress to shock, but the client remains alert and compensating.\n\nOption B suggests a rapidly progressive, life-threatening infectious emergency.',
      nclexKeysReasoning:
        'Fever + stiff neck + severe headache + nonblanching rash = meningococcal emergency.\n\nThis is not a routine meningitis presentation.\n\nThink:\n\nSepsis.\n\nDIC.\n\nRapid deterioration.\n\nEscalate immediately.',
    }),
  },

  // ════════════════════════════════════════════════════════════════════
  // ── BATCH 9 CONFLICTS (Q173, Q175, Q180) ────────────────────────────
  // These 3 were skipped during Batch 9 insertion because their questionText
  // collided with existing DB rows. Per user instruction "do something about
  // the word that follows nclex pn since nothing is the same apart from the
  // question text", we modify the questionText slightly (add a clarifying
  // context phrase) so they can be inserted as separate questions.
  // ════════════════════════════════════════════════════════════════════

  // ── Q173b — Maternal & Newborn Health / Postpartum Endometritis ────
  // MODIFIED questionText: added "with one reporting fever" to disambiguate
  // from existing DB row about DVT.
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four postpartum clients, including one reporting fever and foul-smelling lochia. Which client should be assessed first?',
    options: [
      'A client 12 hours postpartum who has a firm fundus and moderate lochia rubra.',
      'A client 2 days postpartum who reports uterine cramping while breastfeeding.',
      'A client 5 days postpartum who has a temperature of 39°C (102.2°F), uterine tenderness, and foul-smelling lochia.',
      'A client 3 days postpartum who reports bilateral breast fullness before feeding.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Postpartum endometritis is an infection of the uterine lining.\n\nFever, uterine tenderness, foul-smelling lochia, chills, malaise, and tachycardia are concerning findings.\n\nUntreated infection can progress to sepsis.',
      correctLetter: 'C',
      correctOptionText:
        'A client 5 days postpartum who has a temperature of 39°C (102.2°F), uterine tenderness, and foul-smelling lochia.',
      correctExplanation:
        'The combination strongly suggests postpartum uterine infection.\n\nThe client requires prompt assessment and provider notification so cultures, antibiotics, hydration, and other interventions can be initiated as prescribed.\n\nThe nurse should also assess for signs of systemic deterioration such as hypotension, tachycardia, altered mental status, and decreased urine output.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client 12 hours postpartum who has a firm fundus and moderate lochia rubra.',
          explanation: 'These findings can be expected during the early postpartum period.',
        },
        {
          letter: 'B',
          text: 'A client 2 days postpartum who reports uterine cramping while breastfeeding.',
          explanation: 'Oxytocin released during breastfeeding causes uterine contractions and may produce afterpains.',
        },
        {
          letter: 'D',
          text: 'A client 3 days postpartum who reports bilateral breast fullness before feeding.',
          explanation: 'Engorgement commonly develops as milk production increases.',
        },
      ],
      closestDistractor:
        'Option D. Breast complications can involve infection, but bilateral fullness without focal redness or systemic symptoms is consistent with engorgement.',
      nclexKeysReasoning:
        'Postpartum:\n\nFever + tender uterus + foul lochia = endometritis.\n\nThink infection with potential progression to sepsis.',
    }),
  },

  // ── Q175b — Pediatrics / GI (Appendicitis Rupture) ─────────────────
  // MODIFIED questionText: added "with abdominal concerns" to disambiguate
  // from existing DB row about respiratory distress.
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four pediatric clients with abdominal concerns. Which child should the nurse assess first?',
    options: [
      'An infant with gastroesophageal reflux who spits up a small amount after feeding and continues gaining weight.',
      'A toddler with gastroenteritis who has three loose stools during the shift and drinks oral rehydration solution.',
      'A school-aged child with suspected appendicitis whose abdominal pain suddenly decreases and is followed by increasing abdominal rigidity.',
      'A child with constipation who has not had a bowel movement for 2 days.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Sudden relief of appendicitis pain followed by generalized abdominal findings can indicate rupture of the appendix.\n\nPerforation allows infected material to enter the peritoneal cavity and may cause peritonitis, sepsis, and shock.',
      correctLetter: 'C',
      correctOptionText:
        'A school-aged child with suspected appendicitis whose abdominal pain suddenly decreases and is followed by increasing abdominal rigidity.',
      correctExplanation:
        'The decrease in pain is not necessarily improvement.\n\nIf the appendix ruptures, localized pressure may temporarily decrease before peritoneal inflammation develops.\n\nAbdominal rigidity is particularly concerning for peritoneal irritation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'An infant with gastroesophageal reflux who spits up a small amount after feeding and continues gaining weight.',
          explanation: 'This is common in infancy and does not indicate an emergency.',
        },
        {
          letter: 'B',
          text: 'A toddler with gastroenteritis who has three loose stools during the shift and drinks oral rehydration solution.',
          explanation:
            'The child needs continued hydration monitoring but currently demonstrates ability to replace fluid losses.',
        },
        {
          letter: 'D',
          text: 'A child with constipation who has not had a bowel movement for 2 days.',
          explanation: 'This is lower priority without severe pain, vomiting, distention, or obstruction findings.',
        },
      ],
      closestDistractor:
        'Option B. Gastroenteritis can rapidly cause dehydration in young children, but the toddler is drinking replacement fluids and no severe dehydration is described.',
      nclexKeysReasoning:
        'Appendicitis pain suddenly disappears?\n\nDo not automatically celebrate.\n\nPain relief + new rigid abdomen = possible rupture/peritonitis.',
    }),
  },

  // ── Q180b — Leadership & Management / Post-op Dyspnea ──────────────
  // MODIFIED questionText: added "on a surgical unit" to disambiguate
  // from existing DB row about chronic conditions.
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'hard',
    questionText:
      'An experienced LPN/LVN is supervising an experienced UAP on a surgical unit. Which report from the UAP requires the LPN/LVN to assess the client first?',
    options: [
      '“The client with chronic heart failure gained 0.2 kg since yesterday.”',
      '“The client with dementia ate about half of breakfast and asked to return to bed.”',
      '“The client who had hip surgery yesterday suddenly became short of breath while I was helping with morning care.”',
      '“The client with chronic constipation had a small formed bowel movement.”',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'UAPs may collect and report routine information, but the licensed nurse must assess unexpected or potentially unstable findings.\n\nSudden dyspnea following orthopedic surgery raises concern for serious postoperative complications, including pulmonary embolism or fat embolism syndrome.',
      correctLetter: 'C',
      correctOptionText:
        '“The client who had hip surgery yesterday suddenly became short of breath while I was helping with morning care.”',
      correctExplanation:
        'Sudden respiratory symptoms represent an acute change in condition and require immediate licensed-nurse assessment.\n\nThe LPN/LVN should rapidly assess respiratory status, oxygen saturation, vital signs, mental status, chest symptoms, and other relevant findings and immediately communicate significant deterioration to the RN.\n\nThe nurse should not ask the UAP to determine the cause of the dyspnea.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '“The client with chronic heart failure gained 0.2 kg since yesterday.”',
          explanation: 'Daily weight is important, but this small change alone does not suggest acute decompensation.',
        },
        {
          letter: 'B',
          text: '“The client with dementia ate about half of breakfast and asked to return to bed.”',
          explanation: 'This requires continued monitoring, but no acute deterioration is described.',
        },
        {
          letter: 'D',
          text: '“The client with chronic constipation had a small formed bowel movement.”',
          explanation: 'This is routine elimination information and does not require immediate assessment.',
        },
      ],
      closestDistractor:
        'Option A. Weight gain in heart failure is an important cue, but magnitude and associated symptoms matter.\n\nOption C represents a sudden respiratory change after major orthopedic surgery.',
      nclexKeysReasoning:
        'When a UAP reports something abnormal, ask:\n\nIs this new? Is it acute? Does it threaten ABCs?\n\nPost-op + sudden dyspnea = assess first.',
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

  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const superAdmin = await User.findOne({ email: SUPERADMIN_EMAIL });
  if (!superAdmin) {
    log(`ERROR: super admin not found for email "${SUPERADMIN_EMAIL}"`);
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

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
