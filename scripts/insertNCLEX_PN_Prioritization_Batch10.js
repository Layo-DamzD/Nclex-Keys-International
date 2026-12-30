/**
 * insertNCLEX_PN_Prioritization_Batch10.js
 * ─────────────────────────────────────────
 * Inserts 20 NCLEX-PN prioritization questions (Batch 10, source labeled
 * "BATCH 9: QUESTIONS 161-180" — different content from previous Batch 9 paste).
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (UPDATED per user feedback 2026-08-15):
 *   **MAJOR CONCEPT** → **CORRECT OPTION** (NO bullet, plain "C. text")
 *   → **INCORRECT OPTIONS** (each option bulleted "- A. text" on own line,
 *      explanation below — NOT bulleted, on own line)
 *   → **CLOSEST DISTRACTOR** (pure prose, no bullet)
 *   → **NURSING EXAM KEYS REASONING**
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch10.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch10.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch10]`, ...args);

// ── Rationale composer ────────────────────────────────────────────────
// CHANGE: incorrect options now prefixed with "- " (bullet). Correct
// option remains plain "C. text" (no bullet). Explanation paragraphs
// stay on their own lines below, unbulleted.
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
  // NO bullet on correct option — plain "C. text"
  lines.push(`${correctLetter.toUpperCase()}. ${correctOptionText}`);
  lines.push('');
  correctExplanation.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  for (const opt of incorrectOptions) {
    // PLAIN (no bullet) on incorrect option — "A. text" — per user instruction 2026-08-18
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

// ── The 20 questions (Batch 10) ───────────────────────────────────────
const questions = [
  // ── Q1 — Adult Health / Cardiac Dysrhythmias ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients being monitored for cardiac dysrhythmias. Which client requires immediate assessment?',
    options: [
      'A client with chronic atrial fibrillation whose ventricular rate is 88/min and who denies symptoms.',
      'A client with sinus bradycardia at 56/min while sleeping who has a blood pressure of 118/68 mmHg.',
      'A client with a new wide-complex tachycardia at 168/min who reports dizziness and has a blood pressure of 78/46 mmHg.',
      'A client with occasional premature ventricular contractions who reports drinking several cups of coffee this morning.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A rapid wide-complex tachycardia accompanied by hypotension and dizziness indicates hemodynamic instability.\n\nThe priority in dysrhythmia questions is not simply the rhythm name. The nurse must determine whether the rhythm is affecting perfusion.\n\nHypotension, altered level of consciousness, chest pain, dyspnea, and signs of shock indicate an unstable dysrhythmia requiring immediate escalation.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a new wide-complex tachycardia at 168/min who reports dizziness and has a blood pressure of 78/46 mmHg.',
      correctExplanation:
        'This client is unstable.\n\nA wide-complex tachycardia may represent ventricular tachycardia or another serious ventricular conduction abnormality. The heart rate is very rapid, and the low blood pressure shows that cardiac output is inadequate.\n\nDizziness suggests impaired cerebral perfusion. Without intervention, the client may deteriorate into pulseless ventricular tachycardia or ventricular fibrillation.\n\nThe LPN/LVN should immediately assess responsiveness, pulse, respiratory status, oxygenation, and notify the RN while activating the appropriate emergency response process.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic atrial fibrillation whose ventricular rate is 88/min and who denies symptoms.',
          explanation:
            'The rhythm is irregular, but the ventricular response is controlled and the client is asymptomatic.\n\nThis is not the priority over an unstable tachydysrhythmia.',
        },
        {
          letter: 'B',
          text: 'A client with sinus bradycardia at 56/min while sleeping who has a blood pressure of 118/68 mmHg.',
          explanation:
            'A mildly slow heart rate can occur during sleep and may be physiologically normal.\n\nThe client has adequate blood pressure and no signs of poor perfusion.',
        },
        {
          letter: 'D',
          text: 'A client with occasional premature ventricular contractions who reports drinking several cups of coffee this morning.',
          explanation:
            'Premature ventricular contractions may occur with caffeine, stress, or electrolyte disturbances.\n\nOccasional PVCs in an otherwise stable client are less urgent than symptomatic wide-complex tachycardia.',
        },
      ],
      closestDistractor:
        'Option D. PVCs are ventricular ectopy and may appear dangerous, but occasional PVCs in a stable client are less concerning than a sustained wide-complex tachycardia causing hypotension.',
      nclexKeysReasoning:
        'With dysrhythmias, ask:\n\nIs the client perfusing?\n\nTachycardia + hypotension + dizziness = unstable.\n\nUnstable rhythm takes priority over the rhythm that only looks abnormal on the monitor.',
    }),
  },

  // ── Q2 — Fundamentals / Wound Drainage Systems ──────────────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four postoperative clients with drainage devices. Which finding requires priority intervention?',
    options: [
      'A Jackson-Pratt drain containing 35 mL of serosanguineous drainage during the past 4 hours.',
      'A Hemovac drain that is compressed and maintaining suction.',
      'A surgical drain that suddenly produces 180 mL of bright-red blood during the past hour.',
      'A Penrose drain with a small amount of drainage on the surrounding dressing.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Postoperative drainage is assessed for amount, color, consistency, and trend.\n\nA sudden large increase in bright-red drainage can indicate active hemorrhage.\n\nThe nurse must distinguish expected postoperative drainage from a change suggesting ongoing blood loss.',
      correctLetter: 'C',
      correctOptionText:
        'A surgical drain that suddenly produces 180 mL of bright-red blood during the past hour.',
      correctExplanation:
        'The sudden increase and bright-red appearance are concerning for active bleeding.\n\nThe client should be assessed immediately for blood pressure, heart rate, skin temperature and color, level of consciousness, increasing drainage, dressing saturation, and other signs of hypovolemia.\n\nThe finding should be reported promptly because internal or surgical-site hemorrhage may be occurring.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A Jackson-Pratt drain containing 35 mL of serosanguineous drainage during the past 4 hours.',
          explanation:
            'A small to moderate amount of serosanguineous drainage may be expected early after surgery depending on the procedure.\n\nThe trend should be monitored, but this does not suggest acute hemorrhage.',
        },
        {
          letter: 'B',
          text: 'A Hemovac drain that is compressed and maintaining suction.',
          explanation: 'This is an expected finding and indicates that the closed-suction system is functioning correctly.',
        },
        {
          letter: 'D',
          text: 'A Penrose drain with a small amount of drainage on the surrounding dressing.',
          explanation: 'Penrose drains are open drainage systems, so some drainage onto the surrounding dressing is expected.',
        },
      ],
      closestDistractor:
        'Option A. Any postoperative blood-tinged drainage can appear concerning, but serosanguineous drainage in a modest amount is often expected.\n\nBright-red rapid drainage is much more concerning.',
      nclexKeysReasoning:
        'Drain questions are trend questions.\n\nSmall serosanguineous amount = may be expected.\n\nSudden large bright-red output = hemorrhage until proven otherwise.',
    }),
  },

  // ── Q3 — Pharmacology / Cardiovascular ─────────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is preparing morning medications for four clients. Which finding requires priority clarification before medication administration?',
    options: [
      'A client prescribed diltiazem who has a heart rate of 44/min and reports dizziness.',
      'A client prescribed amlodipine who has mild dependent ankle edema.',
      'A client prescribed nifedipine who reports facial flushing after previous doses.',
      'A client prescribed verapamil who reports constipation for 2 days.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Non-dihydropyridine calcium channel blockers such as diltiazem and verapamil can slow heart rate and AV-node conduction.\n\nSymptomatic bradycardia before administration requires the nurse to hold the medication according to prescribed parameters and obtain further direction.',
      correctLetter: 'A',
      correctOptionText:
        'A client prescribed diltiazem who has a heart rate of 44/min and reports dizziness.',
      correctExplanation:
        'The client has significant bradycardia and a symptom suggesting impaired cerebral perfusion.\n\nAdministering diltiazem may further slow conduction and reduce cardiac output.\n\nThe nurse should hold the medication according to the prescription and notify the appropriate RN/provider.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client prescribed amlodipine who has mild dependent ankle edema.',
          explanation:
            'Peripheral edema is a common adverse effect of dihydropyridine calcium channel blockers.\n\nIt should be monitored but does not usually require immediate withholding unless severe or otherwise clinically concerning.',
        },
        {
          letter: 'C',
          text: 'A client prescribed nifedipine who reports facial flushing after previous doses.',
          explanation: 'Flushing can occur because of peripheral vasodilation.\n\nThis is a common effect and is not usually an emergency.',
        },
        {
          letter: 'D',
          text: 'A client prescribed verapamil who reports constipation for 2 days.',
          explanation: 'Constipation is a common adverse effect of verapamil.\n\nThe client may need bowel-management teaching, but this is not the priority finding.',
        },
      ],
      closestDistractor:
        'Option D. Verapamil can also affect cardiac conduction, but the option only describes constipation, not bradycardia or hypotension.',
      nclexKeysReasoning:
        'Diltiazem/verapamil can slow the heart.\n\nHR 44 + dizziness = stop and clarify.',
    }),
  },

  // ── Q4 — Pediatrics / Respiratory (Cystic Fibrosis) ────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four children with cystic fibrosis. Which child should be assessed first?',
    options: [
      'A child who has bulky, foul-smelling stools despite prescribed pancreatic enzymes.',
      'A child who coughs productively during chest physiotherapy.',
      'A child who develops increasing work of breathing, lethargy, and an oxygen saturation of 86%.',
      'A child who has difficulty gaining weight despite a high-calorie diet.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Cystic fibrosis causes thick respiratory secretions and chronic pulmonary disease.\n\nAn increase in work of breathing with hypoxemia and lethargy indicates acute respiratory deterioration.\n\nLethargy may reflect hypoxemia or respiratory fatigue.',
      correctLetter: 'C',
      correctOptionText:
        'A child who develops increasing work of breathing, lethargy, and an oxygen saturation of 86%.',
      correctExplanation:
        'This child has actual impaired oxygenation.\n\nThe nurse should immediately assess airway patency, respiratory rate and depth, breath sounds, oxygen saturation, mental status, secretion burden, and response to respiratory treatments.\n\nThe client may have mucus plugging, pulmonary infection, or worsening respiratory failure.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A child who has bulky, foul-smelling stools despite prescribed pancreatic enzymes.',
          explanation:
            'This suggests malabsorption or inadequate pancreatic enzyme therapy.\n\nIt requires adjustment and nutritional evaluation but is not immediately life-threatening.',
        },
        {
          letter: 'B',
          text: 'A child who coughs productively during chest physiotherapy.',
          explanation:
            'The goal of chest physiotherapy is to mobilize respiratory secretions.\n\nProductive coughing may indicate that airway clearance therapy is working.',
        },
        {
          letter: 'D',
          text: 'A child who has difficulty gaining weight despite a high-calorie diet.',
          explanation:
            'Poor growth is common in cystic fibrosis because of increased metabolic needs and malabsorption.\n\nThis requires ongoing nutritional management.',
        },
      ],
      closestDistractor:
        'Option A. Persistent malabsorption can have serious long-term consequences, but acute hypoxemia takes priority.',
      nclexKeysReasoning:
        'CF has both respiratory and nutritional problems.\n\nWhen they compete:\n\nSpO₂ 86% + respiratory distress + lethargy = breathing first.',
    }),
  },

  // ── Q5 — Maternal & Newborn Health / Intrapartum Care ──────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with four laboring clients. Which client requires immediate intervention?',
    options: [
      'A client receiving epidural analgesia who reports numbness of both legs.',
      'A client immediately after rupture of membranes who suddenly develops severe dyspnea, cyanosis, hypotension, and altered consciousness.',
      'A client in transition who reports nausea and an intense urge to bear down.',
      'A client receiving oxytocin who reports increasing discomfort during contractions.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Amniotic fluid embolism is a rare but catastrophic obstetric emergency.\n\nIt can present abruptly with severe respiratory distress, hypoxemia, hypotension, altered mental status, cardiovascular collapse, and later disseminated intravascular coagulation.',
      correctLetter: 'B',
      correctOptionText:
        'A client immediately after rupture of membranes who suddenly develops severe dyspnea, cyanosis, hypotension, and altered consciousness.',
      correctExplanation:
        'This presentation is highly concerning for amniotic fluid embolism.\n\nThe client has simultaneous airway, breathing, and circulation compromise.\n\nThe LPN/LVN should immediately summon emergency assistance, support oxygenation and circulation within scope, and rapidly notify the RN/provider.\n\nResuscitative measures and intensive maternal-fetal management may be required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving epidural analgesia who reports numbness of both legs.',
          explanation:
            'Motor and sensory changes can occur with regional anesthesia.\n\nThe client still requires monitoring for excessive block, hypotension, and respiratory effects, but leg numbness alone is not the highest-priority finding.',
        },
        {
          letter: 'C',
          text: 'A client in transition who reports nausea and an intense urge to bear down.',
          explanation: 'These may occur as labor advances and the fetus descends.',
        },
        {
          letter: 'D',
          text: 'A client receiving oxytocin who reports increasing discomfort during contractions.',
          explanation:
            'Contractions often become more intense with oxytocin.\n\nThe nurse should still assess contraction pattern and fetal response, but pain alone does not indicate the catastrophic deterioration seen in B.',
        },
      ],
      closestDistractor:
        'Option A. Epidural complications can be serious, but option B demonstrates immediate respiratory and cardiovascular collapse.',
      nclexKeysReasoning:
        'Laboring client + sudden:\n\nDyspnea + cyanosis + hypotension + altered LOC\n\n= obstetric emergency.\n\nThink amniotic fluid embolism.',
    }),
  },

  // ── Q6 — Mental Health / Anxiety Disorders ─────────────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is monitoring four clients receiving medications for anxiety. Which client requires priority intervention?',
    options: [
      'A client taking buspirone who reports mild dizziness.',
      'A client taking lorazepam who reports daytime drowsiness after the first dose.',
      'A client who received diazepam and an opioid analgesic and is now difficult to arouse with respirations of 8/min.',
      'A client taking clonazepam who reports mild difficulty concentrating.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Benzodiazepines and opioids both depress the central nervous system.\n\nWhen used together, their sedative and respiratory-depressant effects can be additive, substantially increasing the risk for hypoventilation, respiratory arrest, and death.',
      correctLetter: 'C',
      correctOptionText:
        'A client who received diazepam and an opioid analgesic and is now difficult to arouse with respirations of 8/min.',
      correctExplanation:
        'This client has clinically significant CNS and respiratory depression.\n\nA respiratory rate of 8/min accompanied by decreased responsiveness indicates an immediate breathing emergency.\n\nThe nurse should assess airway, respiratory effort, oxygenation, vital signs, and level of consciousness and promptly escalate care.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client taking buspirone who reports mild dizziness.',
          explanation: 'Dizziness can occur with buspirone and requires safety teaching, but it is not an emergency.',
        },
        {
          letter: 'B',
          text: 'A client taking lorazepam who reports daytime drowsiness after the first dose.',
          explanation:
            'Sedation is a common benzodiazepine effect, especially when therapy begins.\n\nThe client should avoid driving and other hazardous activities until the response is known.',
        },
        {
          letter: 'D',
          text: 'A client taking clonazepam who reports mild difficulty concentrating.',
          explanation: 'Cognitive slowing can occur with benzodiazepines and should be monitored, but this does not indicate severe toxicity.',
        },
      ],
      closestDistractor:
        'Option B. Sedation after lorazepam is relevant, but the client in C has actual respiratory depression.',
      nclexKeysReasoning:
        'Benzodiazepine + opioid = dangerous combination.\n\nDifficult to arouse + RR 8 = breathing priority.',
    }),
  },

  // ── Q7 — Adult Health / Endocrine (Calcium Disorders) ──────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients with calcium-regulation disorders. Which client should be assessed first?',
    options: [
      'A client with hyperparathyroidism who reports constipation and fatigue.',
      'A client with hypoparathyroidism who reports tingling around the mouth and develops stridor.',
      'A client with hypercalcemia who reports increased thirst and urinary frequency.',
      'A client with chronic hypocalcemia who reports brittle fingernails.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Hypoparathyroidism can cause hypocalcemia.\n\nNeuromuscular excitability increases as serum calcium falls, leading to perioral tingling, muscle cramps, tetany, carpopedal spasm, seizures, and laryngospasm.\n\nStridor indicates upper-airway narrowing and may reflect life-threatening laryngospasm.',
      correctLetter: 'B',
      correctOptionText:
        'A client with hypoparathyroidism who reports tingling around the mouth and develops stridor.',
      correctExplanation:
        'The client is demonstrating symptomatic hypocalcemia with possible airway involvement.\n\nThe nurse should immediately assess airway and breathing and notify the RN/provider.\n\nIV calcium replacement and emergency airway management may be required depending on severity.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with hyperparathyroidism who reports constipation and fatigue.',
          explanation:
            'Hypercalcemia caused by excess parathyroid hormone can produce constipation and fatigue.\n\nThese require management but are not an immediate airway threat.',
        },
        {
          letter: 'C',
          text: 'A client with hypercalcemia who reports increased thirst and urinary frequency.',
          explanation:
            'Polyuria and polydipsia can occur with hypercalcemia and may contribute to dehydration.\n\nThe client requires assessment but is less urgent than stridor.',
        },
        {
          letter: 'D',
          text: 'A client with chronic hypocalcemia who reports brittle fingernails.',
          explanation: 'This is a chronic finding and does not indicate acute neuromuscular compromise.',
        },
      ],
      closestDistractor:
        'Option C. Hypercalcemia can cause serious dysrhythmias and neurological changes when severe, but the option gives only chronic symptoms.',
      nclexKeysReasoning:
        'Hypocalcemia signs:\n\nTingling.\n\nTetany.\n\nSpasm.\n\nStridor.\n\nStridor = airway → first.',
    }),
  },

  // ── Q8 — Fundamentals / Allergies and Latex Safety ─────────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN observes four situations involving clients with allergies. Which situation requires immediate intervention?',
    options: [
      'A client with a documented latex allergy has latex-free identification placed at the bedside.',
      'A client with a latex allergy is scheduled as the first surgical case of the day according to facility protocol.',
      'A client with a severe latex allergy is being prepared for urinary catheterization using a kit containing latex gloves and a latex catheter.',
      'A client with a latex allergy receives medication from a latex-safe delivery system.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Latex exposure in a sensitized client can cause reactions ranging from contact dermatitis to severe anaphylaxis.\n\nAvoidance of latex-containing products is the primary safety intervention.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a severe latex allergy is being prepared for urinary catheterization using a kit containing latex gloves and a latex catheter.',
      correctExplanation:
        'The nurse should stop the procedure before exposure occurs.\n\nLatex-free gloves and catheterization equipment must be used.\n\nMucosal exposure may increase absorption and can provoke a serious systemic reaction in a highly sensitized client.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with a documented latex allergy has latex-free identification placed at the bedside.',
          explanation: 'This appropriately alerts staff to the allergy.',
        },
        {
          letter: 'B',
          text: 'A client with a latex allergy is scheduled as the first surgical case of the day according to facility protocol.',
          explanation: 'Many institutions schedule latex-sensitive clients early to minimize environmental latex exposure, depending on local policy.',
        },
        {
          letter: 'D',
          text: 'A client with a latex allergy receives medication from a latex-safe delivery system.',
          explanation: 'This is appropriate allergy prevention.',
        },
      ],
      closestDistractor:
        'Option B. Scheduling practices can vary by facility, but avoiding direct latex exposure is universally important.',
      nclexKeysReasoning:
        'Severe allergy + actual exposure about to occur = intervene now.',
    }),
  },

  // ── Q9 — Adult Health / Fluid and Electrolytes ─────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory results and assessment findings for four clients. Which client requires priority follow-up?',
    options: [
      'A client with magnesium of 1.5 mg/dL who reports mild muscle cramps.',
      'A client with magnesium of 3.0 mg/dL who reports nausea.',
      'A client with magnesium of 5.8 mg/dL who has diminished deep tendon reflexes and a respiratory rate of 10/min.',
      'A client with magnesium of 1.7 mg/dL who has decreased appetite.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Hypermagnesemia depresses neuromuscular and cardiac function.\n\nIncreasing magnesium levels can cause decreased deep tendon reflexes, muscle weakness, respiratory depression, hypotension, bradycardia, and cardiac arrest.',
      correctLetter: 'C',
      correctOptionText:
        'A client with magnesium of 5.8 mg/dL who has diminished deep tendon reflexes and a respiratory rate of 10/min.',
      correctExplanation:
        'The neurological and respiratory findings show that the elevated magnesium is clinically significant.\n\nRespiratory depression is the greatest immediate concern.\n\nThe nurse should promptly assess airway, breathing, blood pressure, heart rate, renal function, and medication sources of magnesium and report the findings.\n\nCalcium gluconate may be used as an antagonist in severe symptomatic hypermagnesemia according to prescription.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with magnesium of 1.5 mg/dL who reports mild muscle cramps.',
          explanation:
            'This represents mild hypomagnesemia and can increase neuromuscular irritability.\n\nIt requires correction, but the client is not showing severe instability.',
        },
        {
          letter: 'B',
          text: 'A client with magnesium of 3.0 mg/dL who reports nausea.',
          explanation: 'This is mildly elevated and may cause GI symptoms, but no serious neuromuscular or respiratory findings are present.',
        },
        {
          letter: 'D',
          text: 'A client with magnesium of 1.7 mg/dL who has decreased appetite.',
          explanation: 'This is only mildly low or borderline depending on laboratory reference range and is not the priority.',
        },
      ],
      closestDistractor:
        'Option A. Hypomagnesemia can cause seizures and dysrhythmias when severe, but option C already demonstrates respiratory depression.',
      nclexKeysReasoning:
        'Electrolyte priority = symptoms matter.\n\nHigh Mg + reduced reflexes + RR 10 = toxicity affecting breathing.',
    }),
  },

  // ── Q10 — Pediatrics / Abuse and Neglect ───────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with four pediatric clients in an urgent care center. Which situation requires priority action?',
    options: [
      'A preschooler has bruises over both knees after learning to ride a bicycle.',
      'A school-aged child has a spiral fracture, and the caregiver\'s explanation of the injury changes repeatedly.',
      'An adolescent has a bruised shin after playing soccer.',
      'A toddler has a small forehead bruise after falling while learning to walk.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Suspected child abuse is identified by considering injury pattern, developmental capability, consistency of the explanation, timing of care, and additional findings.\n\nAn inconsistent or changing history combined with an injury pattern that may be suspicious requires further evaluation and adherence to mandatory reporting requirements.',
      correctLetter: 'B',
      correctOptionText:
        'A school-aged child has a spiral fracture, and the caregiver\'s explanation of the injury changes repeatedly.',
      correctExplanation:
        'The changing history is a major concern.\n\nThe nurse should objectively assess and document the injury, the child\'s statements, caregiver statements, and other findings without accusing or confronting the caregiver.\n\nThe appropriate safeguarding and reporting process must be followed according to law and institutional policy.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A preschooler has bruises over both knees after learning to ride a bicycle.',
          explanation: 'Bruises over bony prominences are common in active children and are consistent with the described activity.',
        },
        {
          letter: 'C',
          text: 'An adolescent has a bruised shin after playing soccer.',
          explanation: 'The location and mechanism are developmentally plausible.',
        },
        {
          letter: 'D',
          text: 'A toddler has a small forehead bruise after falling while learning to walk.',
          explanation: 'Minor forehead bruising can occur in ambulatory toddlers who are developing balance.',
        },
      ],
      closestDistractor:
        'Option A. Multiple bruises may look concerning, but location and developmental context matter.',
      nclexKeysReasoning:
        'Abuse questions are not based on one bruise alone.\n\nLook for:\n\nInconsistent story.\n\nInjury incompatible with developmental ability.\n\nUnusual injury pattern/location.',
    }),
  },

  // ── Q11 — Adult Health / Cardiac Dysrhythmias (Telemetry) ─────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four clients on telemetry. Which finding requires immediate reporting?',
    options: [
      'First-degree AV block with a heart rate of 72/min in an asymptomatic client.',
      'Sinus arrhythmia in a young adult whose rate varies with respirations.',
      'Complete heart block with a ventricular rate of 32/min accompanied by dizziness and hypotension.',
      'Occasional premature atrial contractions in a client who denies symptoms.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Third-degree AV block causes complete dissociation between atrial and ventricular conduction.\n\nA slow ventricular escape rhythm can markedly reduce cardiac output.\n\nSymptoms such as hypotension, dizziness, syncope, chest pain, or altered mental status indicate poor perfusion and require immediate intervention.',
      correctLetter: 'C',
      correctOptionText:
        'Complete heart block with a ventricular rate of 32/min accompanied by dizziness and hypotension.',
      correctExplanation:
        'This client is hemodynamically unstable.\n\nThe ventricular rate is too slow to maintain adequate cardiac output, producing hypotension and cerebral hypoperfusion.\n\nThe client requires immediate reporting and preparation for emergency interventions such as pacing according to the treatment plan.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'First-degree AV block with a heart rate of 72/min in an asymptomatic client.',
          explanation:
            'First-degree AV block is prolonged conduction through the AV node but every atrial impulse is conducted.\n\nIn an asymptomatic client with a normal rate, it usually does not require emergency treatment.',
        },
        {
          letter: 'B',
          text: 'Sinus arrhythmia in a young adult whose rate varies with respirations.',
          explanation: 'Respiratory sinus arrhythmia is common in younger healthy clients and is generally benign.',
        },
        {
          letter: 'D',
          text: 'Occasional premature atrial contractions in a client who denies symptoms.',
          explanation: 'Premature atrial contractions are common and often benign when occasional and asymptomatic.',
        },
      ],
      closestDistractor:
        'Option A. It is technically a heart block, but first-degree block does not have the same effect on perfusion as complete heart block.',
      nclexKeysReasoning:
        'Do not prioritize based on the word “block.”\n\nAsk:\n\nWhich block is compromising cardiac output?\n\nComplete heart block + HR 32 + hypotension = emergency.',
    }),
  },

  // ── Q12 — Health Promotion & Maintenance / Cancer Screening ────────
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is reinforcing health-screening education with four clients. Which statement requires the most prompt follow-up?',
    options: [
      '“I\'ll discuss the appropriate colorectal cancer screening schedule with my healthcare provider.”',
      '“Because I have no breast symptoms, I never need to discuss breast cancer screening with my provider.”',
      '“I\'ll report a new breast lump even if my most recent screening was normal.”',
      '“Screening recommendations may depend on my age and individual risk factors.”',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Screening is intended to identify disease in people who may have no symptoms.\n\nCancer screening decisions are based on age, anatomy, individual risk, family and personal history, and current guideline recommendations.',
      correctLetter: 'B',
      correctOptionText:
        '“Because I have no breast symptoms, I never need to discuss breast cancer screening with my provider.”',
      correctExplanation:
        'This reflects a misunderstanding of preventive screening.\n\nAbsence of symptoms does not eliminate cancer risk.\n\nThe client should discuss appropriate screening with the healthcare provider based on individual circumstances and current recommendations.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '“I\'ll discuss the appropriate colorectal cancer screening schedule with my healthcare provider.”',
          explanation: 'This is appropriate because screening intervals vary by age, risk, and test type.',
        },
        {
          letter: 'C',
          text: '“I\'ll report a new breast lump even if my most recent screening was normal.”',
          explanation: 'A new clinical finding requires evaluation regardless of a prior screening result.',
        },
        {
          letter: 'D',
          text: '“Screening recommendations may depend on my age and individual risk factors.”',
          explanation: 'This is correct understanding.',
        },
      ],
      closestDistractor:
        'None of the remaining statements is unsafe.',
      nclexKeysReasoning:
        'Screening means:\n\nLook for disease before symptoms appear.',
    }),
  },

  // ── Q13 — Adult Health / Gastrointestinal (Appendicitis Rupture) ──
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four clients with abdominal pain. Which change requires immediate intervention?',
    options: [
      'A client with suspected appendicitis who reports nausea and anorexia.',
      'A client with appendicitis whose right lower-quadrant pain suddenly decreases, followed by generalized severe abdominal pain and a rigid abdomen.',
      'A client with gastroenteritis who has three watery stools during the shift.',
      'A client with cholecystitis who reports right upper-quadrant discomfort after eating a fatty meal.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Sudden relief of localized appendicitis pain followed by severe generalized pain and rigidity may indicate rupture of the appendix.\n\nPerforation releases contaminated material into the peritoneal cavity, causing peritonitis and increasing the risk for sepsis and shock.',
      correctLetter: 'B',
      correctOptionText:
        'A client with appendicitis whose right lower-quadrant pain suddenly decreases, followed by generalized severe abdominal pain and a rigid abdomen.',
      correctExplanation:
        'The initial decrease in pain may occur when pressure within the inflamed appendix is relieved by rupture.\n\nThe subsequent generalized pain and rigid abdomen indicate peritoneal irritation.\n\nThe client requires urgent assessment and escalation for a possible perforated appendix and peritonitis.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with suspected appendicitis who reports nausea and anorexia.',
          explanation: 'These are common manifestations of appendicitis.',
        },
        {
          letter: 'C',
          text: 'A client with gastroenteritis who has three watery stools during the shift.',
          explanation: 'Diarrhea requires hydration monitoring but is not the highest-priority finding here.',
        },
        {
          letter: 'D',
          text: 'A client with cholecystitis who reports right upper-quadrant discomfort after eating a fatty meal.',
          explanation: 'This is consistent with gallbladder inflammation and does not indicate perforation.',
        },
      ],
      closestDistractor:
        'Option A. It involves appendicitis, but the manifestations are expected rather than evidence of rupture.',
      nclexKeysReasoning:
        'Appendicitis pain that suddenly disappears can be a trap.\n\nIf it is followed by rigidity and generalized pain, think perforation.',
    }),
  },

  // ── Q14 — Pharmacology / Insulin ───────────────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN observes four medication-administration situations. Which requires immediate intervention?',
    options: [
      'A nurse gently rolls a vial of cloudy NPH insulin between the palms before withdrawing the dose.',
      'A nurse draws regular insulin into the syringe before NPH insulin when mixing compatible insulins.',
      'A nurse mixes insulin glargine with regular insulin in the same syringe to reduce the number of injections.',
      'A nurse rotates subcutaneous insulin injections within the same general anatomical region.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Insulin glargine is a long-acting basal insulin formulated to provide prolonged absorption.\n\nIt should not be mixed with other insulins because mixing can alter its pharmacokinetic properties.',
      correctLetter: 'C',
      correctOptionText:
        'A nurse mixes insulin glargine with regular insulin in the same syringe to reduce the number of injections.',
      correctExplanation:
        'The nurse should stop this action.\n\nGlargine should be administered separately from other insulins.\n\nReducing the number of injections does not justify altering medication preparation in a way that changes drug action.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A nurse gently rolls a vial of cloudy NPH insulin between the palms before withdrawing the dose.',
          explanation: 'NPH is cloudy and should be gently rolled or rotated rather than vigorously shaken to resuspend the insulin.',
        },
        {
          letter: 'B',
          text: 'A nurse draws regular insulin into the syringe before NPH insulin when mixing compatible insulins.',
          explanation: 'When regular and NPH insulin are prescribed to be mixed, the clear regular insulin is drawn up before cloudy NPH insulin.',
        },
        {
          letter: 'D',
          text: 'A nurse rotates subcutaneous insulin injections within the same general anatomical region.',
          explanation: 'Consistent rotation within a region helps reduce lipodystrophy while maintaining more predictable absorption than frequently switching between very different regions.',
        },
      ],
      closestDistractor:
        'Option B. Mixing insulin rules can be confusing, but “clear before cloudy” is the correct sequence.',
      nclexKeysReasoning:
        'Glargine rule:\n\nDo not mix.',
    }),
  },

  // ── Q15 — Maternal & Newborn Health / Newborn Care ────────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four newborns. Which newborn requires priority assessment?',
    options: [
      'A large-for-gestational-age newborn who is jittery, lethargic, and feeding poorly.',
      'A term newborn who sneezes several times after delivery.',
      'A breastfed newborn who feeds every 2–3 hours.',
      'A newborn who has transient acrocyanosis during the first hours of life.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Large-for-gestational-age newborns are at increased risk for hypoglycemia, especially when maternal diabetes or hyperinsulinemia is present.\n\nJitteriness, lethargy, poor feeding, temperature instability, apnea, and seizures may indicate neonatal hypoglycemia.',
      correctLetter: 'A',
      correctOptionText:
        'A large-for-gestational-age newborn who is jittery, lethargic, and feeding poorly.',
      correctExplanation:
        'This infant has multiple signs consistent with hypoglycemia.\n\nThe nurse should promptly assess blood glucose and overall neonatal stability.\n\nUntreated hypoglycemia can cause seizures and neurological injury.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A term newborn who sneezes several times after delivery.',
          explanation: 'Sneezing can be a normal newborn reflex used to clear nasal passages.',
        },
        {
          letter: 'C',
          text: 'A breastfed newborn who feeds every 2–3 hours.',
          explanation: 'This is an expected feeding pattern for many breastfed newborns.',
        },
        {
          letter: 'D',
          text: 'A newborn who has transient acrocyanosis during the first hours of life.',
          explanation: 'Blue discoloration of the hands and feet can occur normally in the early neonatal period.',
        },
      ],
      closestDistractor:
        'Option D. Cyanosis sounds dangerous, but acrocyanosis is peripheral and can be normal shortly after birth.',
      nclexKeysReasoning:
        'LGA newborn + jittery + poor feeding + lethargic = check glucose.',
    }),
  },

  // ── Q16 — Adult Health / Integumentary (Stevens-Johnson) ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives telephone messages from four clients who recently started medications. Which client requires immediate evaluation?',
    options: [
      'A client taking an antibiotic who reports mild nausea after each dose.',
      'A client taking an anticonvulsant who develops fever, painful oral lesions, and a spreading blistering rash.',
      'A client taking an antihypertensive who reports mild fatigue.',
      'A client taking an iron supplement who reports dark stools.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Stevens-Johnson syndrome is a severe mucocutaneous reaction that may be triggered by medications including certain anticonvulsants and antibiotics.\n\nFever, painful mucosal lesions, blistering, epidermal detachment, and systemic illness require immediate evaluation.',
      correctLetter: 'B',
      correctOptionText:
        'A client taking an anticonvulsant who develops fever, painful oral lesions, and a spreading blistering rash.',
      correctExplanation:
        'This pattern is highly concerning for Stevens-Johnson syndrome or toxic epidermal necrolysis.\n\nThe medication requires immediate evaluation, and the client may need hospitalization for intensive supportive care.\n\nExtensive skin and mucosal injury can cause major fluid loss, infection, electrolyte abnormalities, and multiorgan complications.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client taking an antibiotic who reports mild nausea after each dose.',
          explanation: 'This is a common GI adverse effect and is not by itself a severe hypersensitivity reaction.',
        },
        {
          letter: 'C',
          text: 'A client taking an antihypertensive who reports mild fatigue.',
          explanation: 'Fatigue may occur with several cardiovascular medications.',
        },
        {
          letter: 'D',
          text: 'A client taking an iron supplement who reports dark stools.',
          explanation: 'Dark or greenish-black stools are an expected effect of iron therapy.',
        },
      ],
      closestDistractor:
        'Option A. Antibiotics can also cause severe skin reactions, but mild nausea is not suggestive of SJS.',
      nclexKeysReasoning:
        'Medication + fever + mucosal lesions + blistering rash = emergency drug reaction.',
    }),
  },

  // ── Q17 — Mental Health / Eating Disorders (Refeeding) ─────────────
  {
    category: 'Mental Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with care of four clients receiving nutritional rehabilitation. Which finding requires priority reporting?',
    options: [
      'A client with anorexia nervosa who reports abdominal fullness after meals.',
      'A client who has gained 0.5 kg after several days of nutritional therapy.',
      'A severely malnourished client who develops weakness, edema, confusion, and a markedly decreased serum phosphate after feeding is initiated.',
      'A client with bulimia nervosa who reports anxiety during supervised meals.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Refeeding syndrome can occur when nutrition is rapidly reintroduced to a severely malnourished client.\n\nInsulin secretion drives phosphate, potassium, and magnesium into cells, causing potentially severe electrolyte depletion.\n\nHypophosphatemia is a hallmark and can lead to respiratory failure, cardiac dysfunction, neurological changes, and death.',
      correctLetter: 'C',
      correctOptionText:
        'A severely malnourished client who develops weakness, edema, confusion, and a markedly decreased serum phosphate after feeding is initiated.',
      correctExplanation:
        'The timing after initiation of feeding and the electrolyte change strongly suggest refeeding syndrome.\n\nWeakness may reflect impaired ATP production, confusion indicates neurological dysfunction, and edema reflects fluid shifts.\n\nThe client requires immediate reporting, careful electrolyte replacement, and adjustment of nutritional therapy.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with anorexia nervosa who reports abdominal fullness after meals.',
          explanation:
            'Clients with severe malnutrition often experience early satiety and gastrointestinal discomfort as feeding resumes.\n\nThis requires management but is not necessarily dangerous.',
        },
        {
          letter: 'B',
          text: 'A client who has gained 0.5 kg after several days of nutritional therapy.',
          explanation:
            'Gradual weight restoration is an expected treatment goal.\n\nRapid fluid-related gain would be more concerning if accompanied by other findings.',
        },
        {
          letter: 'D',
          text: 'A client with bulimia nervosa who reports anxiety during supervised meals.',
          explanation: 'Meal-related anxiety is common in eating-disorder treatment and requires therapeutic support.',
        },
      ],
      closestDistractor:
        'Option B. Weight gain can signal edema, but option C gives specific evidence of dangerous electrolyte shifts.',
      nclexKeysReasoning:
        'Severe malnutrition + feeding starts + low phosphate + neuro/cardiac symptoms = refeeding syndrome.',
    }),
  },

  // ── Q18 — Fundamentals / Preoperative Care (Informed Consent) ─────
  {
    category: 'Fundamentals',
    clientNeed: 'Management of Care',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is preparing four clients for scheduled procedures. Which situation should be reported to the RN first?',
    options: [
      'A client scheduled for surgery says, “I signed the consent, but I still don\'t understand why this operation is necessary.”',
      'A client scheduled for colonoscopy reports completing the prescribed bowel preparation.',
      'A client scheduled for surgery has removed jewelry and dentures.',
      'A client awaiting a diagnostic procedure asks when family members may visit afterward.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Valid informed consent requires that the client understand the nature, purpose, risks, benefits, and alternatives of the procedure.\n\nThe provider performing the procedure is responsible for explaining the procedure and answering questions necessary for informed consent.\n\nThe nurse may witness the signature and verify voluntariness, but should not provide the provider\'s procedural explanation in place of the provider.',
      correctLetter: 'A',
      correctOptionText:
        'A client scheduled for surgery says, “I signed the consent, but I still don\'t understand why this operation is necessary.”',
      correctExplanation:
        'This indicates that informed consent may not truly be informed.\n\nThe procedure should not proceed until the provider has clarified the client\'s questions and the client demonstrates adequate understanding.\n\nThe LPN/LVN should report the concern to the RN so the provider can return and explain the procedure.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client scheduled for colonoscopy reports completing the prescribed bowel preparation.',
          explanation: 'This is appropriate preparation for many colonoscopy procedures.',
        },
        {
          letter: 'C',
          text: 'A client scheduled for surgery has removed jewelry and dentures.',
          explanation: 'This is appropriate preoperative preparation.',
        },
        {
          letter: 'D',
          text: 'A client awaiting a diagnostic procedure asks when family members may visit afterward.',
          explanation: 'This is a routine informational question and does not affect the validity or safety of the procedure.',
        },
      ],
      closestDistractor:
        'None of the others represents a legal or ethical concern.',
      nclexKeysReasoning:
        'Signed form does not automatically equal valid informed consent.\n\nClient does not understand = stop and clarify.',
    }),
  },

  // ── Q19 — Adult Health / Blood Transfusion (TACO) ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is monitoring four older adult clients receiving IV therapy. Which finding requires immediate action?',
    options: [
      'A client receiving maintenance IV fluids who reports needing to urinate more frequently.',
      'A client receiving a blood transfusion who develops dyspnea, bilateral crackles, hypertension, and jugular venous distention.',
      'A client receiving normal saline whose peripheral IV site feels cool without swelling.',
      'A client receiving IV antibiotics who reports mild discomfort while the medication is infusing.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Transfusion-associated circulatory overload can occur when blood products are infused faster or in greater volume than the cardiovascular system can tolerate.\n\nOlder adults and clients with cardiac or renal disease are at increased risk.\n\nFindings include dyspnea, crackles, hypertension, tachycardia, jugular venous distention, and pulmonary edema.',
      correctLetter: 'B',
      correctOptionText:
        'A client receiving a blood transfusion who develops dyspnea, bilateral crackles, hypertension, and jugular venous distention.',
      correctExplanation:
        'The client is developing acute volume overload with pulmonary congestion.\n\nThe transfusion should be stopped or addressed immediately according to protocol, and the client should be placed in a position that supports breathing, usually upright if tolerated.\n\nThe nurse should assess oxygenation, vital signs, lung sounds, and cardiac status and notify the RN/provider promptly.\n\nSupplemental oxygen and prescribed diuretic therapy may be required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving maintenance IV fluids who reports needing to urinate more frequently.',
          explanation: 'This may occur with increased fluid intake and is not inherently abnormal.',
        },
        {
          letter: 'C',
          text: 'A client receiving normal saline whose peripheral IV site feels cool without swelling.',
          explanation: 'The site should be assessed for infiltration, but there is no clear evidence of significant extravasation or systemic compromise.',
        },
        {
          letter: 'D',
          text: 'A client receiving IV antibiotics who reports mild discomfort while the medication is infusing.',
          explanation: 'This requires site assessment for phlebitis or infiltration, but it is lower priority than acute pulmonary congestion.',
        },
      ],
      closestDistractor:
        'Option C. IV-site coolness can indicate infiltration, but TACO threatens breathing and circulation.',
      nclexKeysReasoning:
        'Transfusion + dyspnea + crackles + JVD + hypertension = volume overload.\n\nThink TACO.',
    }),
  },

  // ── Q20 — Leadership & Management / Assignment and Competency ─────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'hard',
    questionText:
      'The charge RN is assigning clients to an experienced LPN/LVN and an inexperienced LPN/LVN. Which client is most appropriate for the experienced LPN/LVN rather than the inexperienced LPN/LVN?',
    options: [
      'A client with stable hypothyroidism requiring routine medications and assistance with morning hygiene.',
      'A client with chronic heart failure whose condition is currently stable but who requires complex wound care for a chronic lower-extremity ulcer and focused reassessment after treatment.',
      'A client with uncomplicated hypertension awaiting discharge after previously completed teaching.',
      'A client with stable osteoarthritis requiring a scheduled oral analgesic before physical therapy.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Assignment decisions consider both client stability and staff competency.\n\nA stable client may still require a more experienced LPN/LVN when the care involves greater technical complexity, focused reassessment, or specialized skill.\n\nThe less experienced LPN/LVN should generally receive stable, predictable clients with routine care needs.',
      correctLetter: 'B',
      correctOptionText:
        'A client with chronic heart failure whose condition is currently stable but who requires complex wound care for a chronic lower-extremity ulcer and focused reassessment after treatment.',
      correctExplanation:
        'The client is stable enough for LPN/LVN care but has more complex treatment needs.\n\nThe experienced LPN/LVN is better suited to perform specialized wound care, recognize abnormal wound findings, and complete appropriate focused reassessment afterward.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with stable hypothyroidism requiring routine medications and assistance with morning hygiene.',
          explanation: 'This is predictable routine care and is suitable for an inexperienced LPN/LVN who has completed orientation.',
        },
        {
          letter: 'C',
          text: 'A client with uncomplicated hypertension awaiting discharge after teaching is already complete.',
          explanation: 'This is stable, routine care with minimal complexity.',
        },
        {
          letter: 'D',
          text: 'A client with stable osteoarthritis requiring a scheduled oral analgesic before physical therapy.',
          explanation: 'This is also predictable and routine.',
        },
      ],
      closestDistractor:
        'Option A. Both A and B are stable.\n\nThe key difference is complexity, not stability.',
      nclexKeysReasoning:
        'Assignment between experienced and inexperienced LPN/LVNs:\n\nBoth can receive stable clients.\n\nGive the more technically complex stable client to the more experienced nurse.',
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
