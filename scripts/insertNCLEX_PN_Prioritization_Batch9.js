/**
 * insertNCLEX_PN_Prioritization_Batch9.js
 * ─────────────────────────────────────────
 * Inserts 20 NCLEX-PN prioritization questions (Batch 9, Q161–Q180).
 *
 * Source content provided by user (Batch 9: Q161–Q180).
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (same as Batch 5/6/7):
 *   **MAJOR CONCEPT** → **CORRECT OPTION** (no bullet, plain letter prefix)
 *   → **INCORRECT OPTIONS** (each option on own line, explanation below)
 *   → **CLOSEST DISTRACTOR** (pure prose, no bullet)
 *   → **NURSING EXAM KEYS REASONING**
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch9.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch9.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch9]`, ...args);

// ── Rationale composer ────────────────────────────────────────────────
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
  lines.push(`${correctLetter.toUpperCase()}. ${correctOptionText}`);
  lines.push('');
  correctExplanation.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  for (const opt of incorrectOptions) {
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

// ── The 20 questions (Q161–Q180) ──────────────────────────────────────
const questions = [
  // ── Q161 — Adult Health / Cardiovascular ────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients with cardiovascular disorders. Which client should the nurse assess first?',
    options: [
      'A client with chronic heart failure who has gained 1 kg (2.2 lb) during the past 3 days and has 1+ ankle edema.',
      'A client with stable angina who reports chest pressure after walking that resolved within 3 minutes of resting.',
      'A client with pericarditis who develops increasing dyspnea, jugular venous distention, muffled heart sounds, and blood pressure of 86/54 mmHg.',
      'A client with peripheral arterial disease who reports calf pain after walking approximately one block.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Pericardial fluid can accumulate and compress the heart, producing cardiac tamponade.\n\nHypotension, jugular venous distention, and muffled heart sounds are classic findings associated with tamponade. As intrapericardial pressure rises, ventricular filling decreases, cardiac output falls, and obstructive shock may develop.',
      correctLetter: 'C',
      correctOptionText:
        'A client with pericarditis who develops increasing dyspnea, jugular venous distention, muffled heart sounds, and blood pressure of 86/54 mmHg.',
      correctExplanation:
        'This client demonstrates findings strongly suggestive of cardiac tamponade with hemodynamic compromise.\n\nThe hypotension indicates that cardiac output is already being affected. Increasing dyspnea further suggests worsening cardiopulmonary compromise.\n\nThe LPN/LVN should immediately assess the client, notify the RN, and anticipate urgent intervention to relieve the pressure around the heart.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic heart failure who has gained 1 kg and has ankle edema.',
          explanation:
            'These findings suggest fluid retention and require follow-up. However, they do not indicate the same immediate circulatory collapse as cardiac tamponade.',
        },
        {
          letter: 'B',
          text: 'A client with stable angina whose discomfort resolves with rest.',
          explanation:
            'This presentation follows the client\'s expected stable angina pattern. A change in frequency, severity, duration, or occurrence at rest would increase priority.',
        },
        {
          letter: 'D',
          text: 'A client with peripheral arterial disease who develops calf pain with walking.',
          explanation: 'Intermittent claudication is an expected manifestation of chronic peripheral arterial disease.',
        },
      ],
      closestDistractor:
        'Option A. Fluid retention in heart failure can progress to pulmonary edema, but the findings described are relatively mild and chronic.',
      nclexKeysReasoning:
        'Pericarditis + hypotension + JVD + muffled heart sounds = suspect cardiac tamponade.\n\nThink:\n\nCirculation is failing now.',
    }),
  },

  // ── Q162 — Pediatrics / Respiratory ────────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four children with respiratory disorders. Which child requires immediate intervention?',
    options: [
      'A toddler with bronchiolitis who has nasal congestion and mild subcostal retractions.',
      'A preschooler with asthma who has expiratory wheezing and an oxygen saturation of 94% after bronchodilator therapy.',
      'A school-aged child with asthma who is sitting upright, appears exhausted, and has minimal air movement despite marked respiratory effort.',
      'A child with pneumonia who has a temperature of 38.5°C (101.3°F) and productive cough.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'In severe asthma, decreasing or absent wheezing does not necessarily indicate improvement.\n\nIf respiratory effort remains high while air movement becomes minimal, severe airway obstruction may be preventing enough airflow to produce wheezing.\n\nThis is sometimes described as a silent chest and may precede respiratory failure.',
      correctLetter: 'C',
      correctOptionText:
        'A school-aged child with asthma who is sitting upright, appears exhausted, and has minimal air movement despite marked respiratory effort.',
      correctExplanation:
        'This child may be approaching respiratory failure.\n\nExhaustion indicates that the child may no longer be able to sustain the work required to breathe against severe airway obstruction.\n\nImmediate respiratory intervention and escalation of care are required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A toddler with bronchiolitis who has nasal congestion and mild subcostal retractions.',
          explanation:
            'The child requires monitoring, suctioning, hydration assessment, and supportive care, but the findings do not indicate impending respiratory failure.',
        },
        {
          letter: 'B',
          text: 'A preschooler with asthma who has expiratory wheezing and an oxygen saturation of 94% after bronchodilator therapy.',
          explanation:
            'The child still requires reassessment, but adequate air movement is occurring.',
        },
        {
          letter: 'D',
          text: 'A child with pneumonia who has a temperature of 38.5°C (101.3°F) and productive cough.',
          explanation:
            'These are expected manifestations of pneumonia and are less urgent than severely impaired ventilation.',
        },
      ],
      closestDistractor:
        'Option B. Wheezing can sound concerning, but wheezing requires moving air.\n\nMinimal air movement with exhaustion is more dangerous.',
      nclexKeysReasoning:
        'Asthma question?\n\nDo not automatically choose the client with the loudest wheezing.\n\nVery little air movement + exhaustion = impending respiratory failure.',
    }),
  },

  // ── Q163 — Pharmacology / Cardiovascular ───────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews morning findings for four clients receiving cardiovascular medications. Which finding requires priority follow-up?',
    options: [
      'A client taking spironolactone who has a potassium level of 6.1 mEq/L and reports muscle weakness.',
      'A client taking hydrochlorothiazide who reports increased urination after the morning dose.',
      'A client taking amlodipine who has mild dependent ankle edema.',
      'A client taking atorvastatin who asks whether periodic laboratory testing is necessary.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Spironolactone is a potassium-sparing diuretic.\n\nHyperkalemia is a major adverse effect because excessive serum potassium can interfere with cardiac conduction and produce life-threatening dysrhythmias.',
      correctLetter: 'A',
      correctOptionText:
        'A client taking spironolactone who has a potassium level of 6.1 mEq/L and reports muscle weakness.',
      correctExplanation:
        'This client has significant hyperkalemia accompanied by a clinical manifestation.\n\nMuscle weakness may occur with elevated potassium, but the greatest danger is cardiac dysrhythmia.\n\nThe medication should be held according to prescribed parameters, and the finding requires immediate reporting and further evaluation.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client taking hydrochlorothiazide who reports increased urination after the morning dose.',
          explanation: 'Diuresis is an expected therapeutic effect.',
        },
        {
          letter: 'C',
          text: 'A client taking amlodipine who has mild dependent ankle edema.',
          explanation:
            'Peripheral edema is a known adverse effect of calcium channel blockers such as amlodipine. It should be monitored but is not the priority described here.',
        },
        {
          letter: 'D',
          text: 'A client taking atorvastatin who asks whether periodic laboratory testing is necessary.',
          explanation:
            'This is an appropriate teaching opportunity and does not represent an acute complication.',
        },
      ],
      closestDistractor:
        'Option C. Medication-related edema warrants follow-up, but potassium of 6.1 mEq/L presents a potential cardiac emergency.',
      nclexKeysReasoning:
        'Potassium-sparing means exactly that:\n\nThe body keeps potassium.\n\nSpironolactone + K⁺ 6.1 = think dangerous hyperkalemia.',
    }),
  },

  // ── Q164 — Maternity / Intrapartum Care ────────────────────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with four clients in labor. Which finding requires immediate intervention?',
    options: [
      'A client at 9 cm dilation who reports increasing rectal pressure during contractions.',
      'A client receiving oxytocin whose contractions occur every 90 seconds, last 100 seconds, and are accompanied by recurrent late fetal heart rate decelerations.',
      'A client in early labor who reports bloody show after a cervical examination.',
      'A client at 7 cm dilation who becomes nauseated and begins trembling.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Excessive uterine activity can decrease uteroplacental blood flow and compromise fetal oxygenation.\n\nRecurrent late decelerations indicate impaired fetal oxygenation associated with uteroplacental insufficiency.\n\nWhen excessive contractions occur during oxytocin administration, immediate intervention is necessary.',
      correctLetter: 'B',
      correctOptionText:
        'A client receiving oxytocin whose contractions occur every 90 seconds, last 100 seconds, and are accompanied by recurrent late fetal heart rate decelerations.',
      correctExplanation:
        'The fetus may not have adequate time to recover between contractions.\n\nThe LPN/LVN should recognize this as an urgent change, stop oxytocin according to protocol and scope, position the client laterally, and promptly notify the RN while other intrauterine resuscitative measures are initiated as indicated.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client at 9 cm dilation who reports increasing rectal pressure during contractions.',
          explanation: 'Rectal pressure is expected as fetal descent occurs during advanced labor.',
        },
        {
          letter: 'C',
          text: 'A client in early labor who reports bloody show after a cervical examination.',
          explanation: 'A small amount of blood-tinged mucus can occur with cervical change or examination.',
        },
        {
          letter: 'D',
          text: 'A client at 7 cm dilation who becomes nauseated and begins trembling.',
          explanation: 'These findings can occur during the transition phase of labor.',
        },
      ],
      closestDistractor:
        'Option A. Rectal pressure may indicate rapid progression toward birth and deserves attention, but option B demonstrates fetal compromise.',
      nclexKeysReasoning:
        'Oxytocin + too many/too long contractions + late decelerations = fetus is not tolerating labor.\n\nPriority: reduce uterine stimulation and improve fetal oxygenation.',
    }),
  },

  // ── Q165 — Mental Health / Substance Use Disorders ─────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN receives report on four clients undergoing substance withdrawal. Which client should be assessed first?',
    options: [
      'A client withdrawing from opioids who has abdominal cramping, rhinorrhea, and yawning.',
      'A client withdrawing from nicotine who reports irritability and difficulty concentrating.',
      'A client withdrawing from alcohol who has increasing confusion, severe tremors, diaphoresis, and visual hallucinations.',
      'A client withdrawing from cannabis who reports insomnia and decreased appetite.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Severe alcohol withdrawal can progress to delirium tremens, seizures, autonomic instability, and death.\n\nConfusion, severe tremors, hallucinations, agitation, and autonomic hyperactivity require rapid recognition and treatment.',
      correctLetter: 'C',
      correctOptionText:
        'A client withdrawing from alcohol who has increasing confusion, severe tremors, diaphoresis, and visual hallucinations.',
      correctExplanation:
        'These findings suggest severe alcohol withdrawal and possible progression toward delirium tremens.\n\nThe client requires immediate assessment of vital signs, neurological status, seizure risk, hydration, and safety.\n\nPrescribed benzodiazepine therapy and close monitoring may be required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client withdrawing from opioids who has abdominal cramping, rhinorrhea, and yawning.',
          explanation:
            'Opioid withdrawal is highly uncomfortable but is generally less likely to produce the same life-threatening complications as severe alcohol withdrawal.',
        },
        {
          letter: 'B',
          text: 'A client withdrawing from nicotine who reports irritability and difficulty concentrating.',
          explanation: 'Irritability and impaired concentration are common manifestations.',
        },
        {
          letter: 'D',
          text: 'A client withdrawing from cannabis who reports insomnia and decreased appetite.',
          explanation: 'Insomnia and appetite changes may occur but are not the highest priority.',
        },
      ],
      closestDistractor:
        'Option A. Opioid withdrawal can appear dramatic, but severe alcohol withdrawal carries greater risk for seizures and cardiovascular instability.',
      nclexKeysReasoning:
        'Withdrawal priority:\n\nAlcohol and sedative-hypnotic withdrawal can kill.\n\nHallucinations + confusion + tremors = urgent.',
    }),
  },

  // ── Q166 — Adult Health / Renal and Urinary ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients with urinary disorders. Which client should be assessed first?',
    options: [
      'A client with cystitis who reports burning with urination and urinary frequency.',
      'A client with renal calculi who reports severe intermittent flank pain and nausea.',
      'A client with pyelonephritis who develops blood pressure of 84/48 mmHg, confusion, and respirations of 28/min.',
      'A client with benign prostatic hyperplasia who reports difficulty starting the urinary stream.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A urinary infection can progress to systemic infection and septic shock.\n\nHypotension, altered mental status, and tachypnea in a client with infection indicate possible sepsis with impaired tissue perfusion.',
      correctLetter: 'C',
      correctOptionText:
        'A client with pyelonephritis who develops blood pressure of 84/48 mmHg, confusion, and respirations of 28/min.',
      correctExplanation:
        'This client demonstrates systemic deterioration rather than localized urinary symptoms.\n\nThe low blood pressure suggests compromised perfusion. New confusion can be an early manifestation of decreased cerebral perfusion, while tachypnea may reflect systemic metabolic stress.\n\nRapid escalation and sepsis management are required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with cystitis who reports burning with urination and urinary frequency.',
          explanation: 'These are expected lower urinary tract infection manifestations.',
        },
        {
          letter: 'B',
          text: 'A client with renal calculi who reports severe intermittent flank pain and nausea.',
          explanation:
            'Renal colic can produce severe pain and nausea, but no evidence of hemodynamic instability or infection is described.',
        },
        {
          letter: 'D',
          text: 'A client with benign prostatic hyperplasia who reports difficulty starting the urinary stream.',
          explanation: 'This is a common chronic manifestation of prostatic enlargement.',
        },
      ],
      closestDistractor:
        'Option B. Pain is severe, but priority is not determined by pain score alone.\n\nOption C shows circulatory instability.',
      nclexKeysReasoning:
        'Infection + hypotension + confusion + tachypnea = think sepsis/shock.\n\nUnstable beats painful.',
    }),
  },

  // ── Q167 — Fundamentals / Mobility and Positioning ─────────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN observes four clients using assistive devices. Which observation requires intervention?',
    options: [
      'A client with left-leg weakness holds a cane in the right hand.',
      'A client using a walker advances the walker, moves the weaker leg forward, and then advances the stronger leg.',
      'A client using crutches rests the body weight on the axillary pads while waiting for the elevator.',
      'A client with arthritis uses a raised toilet seat.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Body weight should be supported through the hands and arms when using axillary crutches.\n\nProlonged pressure in the axilla can compress nerves and blood vessels and cause neurovascular injury.',
      correctLetter: 'C',
      correctOptionText:
        'A client using crutches rests the body weight on the axillary pads while waiting for the elevator.',
      correctExplanation:
        'The nurse should immediately correct this technique.\n\nThe client should support weight through the handgrips rather than leaning into the axillae.\n\nProper crutch fit should also leave adequate space between the axilla and the top of the crutch.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with left-leg weakness holds a cane in the right hand.',
          explanation: 'This is correct technique and provides a wider base of support.',
        },
        {
          letter: 'B',
          text: 'A client using a walker advances the walker, moves the weaker leg forward, and then advances the stronger leg.',
          explanation: 'This is an appropriate sequence for many clients with unilateral weakness.',
        },
        {
          letter: 'D',
          text: 'A client with arthritis uses a raised toilet seat.',
          explanation: 'This adaptive device can improve safety and reduce joint strain.',
        },
      ],
      closestDistractor:
        'Option B. Walker sequencing can be confusing, but the sequence described is appropriate.',
      nclexKeysReasoning:
        'Crutches do not belong in the armpits.\n\nWeight goes through the hands, not the axillae.',
    }),
  },

  // ── Q168 — Pediatrics / Neurological ───────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four children with neurological conditions. Which child should be assessed first?',
    options: [
      'A child with cerebral palsy who has increased muscle tone in both legs.',
      'A child with a seizure disorder who is sleepy 15 minutes after a generalized tonic-clonic seizure.',
      'A child with bacterial meningitis who develops unequal pupils and irregular respirations.',
      'A child with spina bifida who requires scheduled intermittent catheterization.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Meningitis can cause cerebral edema and increased intracranial pressure.\n\nUnequal pupils and abnormal respiratory patterns are late neurological findings that may indicate brainstem compression and impending herniation.',
      correctLetter: 'C',
      correctOptionText:
        'A child with bacterial meningitis who develops unequal pupils and irregular respirations.',
      correctExplanation:
        'This represents acute neurological deterioration.\n\nIrregular breathing suggests involvement of the brainstem respiratory centers. Pupillary changes may indicate compression of cranial nerves from rising intracranial pressure.\n\nImmediate escalation of care is required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A child with cerebral palsy who has increased muscle tone in both legs.',
          explanation: 'Spasticity is commonly associated with cerebral palsy.',
        },
        {
          letter: 'B',
          text: 'A child with a seizure disorder who is sleepy 15 minutes after a generalized tonic-clonic seizure.',
          explanation:
            'A temporary postictal period is expected following a generalized tonic-clonic seizure.\n\nThe child should continue to be monitored for recovery.',
        },
        {
          letter: 'D',
          text: 'A child with spina bifida who requires scheduled intermittent catheterization.',
          explanation: 'This is commonly part of established bladder management.',
        },
      ],
      closestDistractor:
        'Option B. Altered consciousness following a seizure deserves monitoring, but 15 minutes of postictal sleepiness can be expected.',
      nclexKeysReasoning:
        'Neurological priority:\n\nNew pupils + abnormal breathing = possible brain herniation.\n\nLate ICP findings outrank expected neurological symptoms.',
    }),
  },

  // ── Q169 — Health Promotion & Maintenance / Screening ──────────────
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is reinforcing preventive health teaching with four clients. Which client statement requires priority follow-up?',
    options: [
      '“I understand that screening tests may be recommended even when I feel healthy.”',
      '“I\'ll report a new breast lump even if my recent screening test was normal.”',
      '“Because cancer does not run in my family, I don\'t need routine age-appropriate cancer screening.”',
      '“I\'ll discuss my personal risk factors with my healthcare provider.”',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Screening recommendations are based on multiple factors, including age, sex, anatomy, personal history, risk factors, and current evidence-based guidelines.\n\nAbsence of a family history does not eliminate the need for routine screening.',
      correctLetter: 'C',
      correctOptionText:
        '“Because cancer does not run in my family, I don\'t need routine age-appropriate cancer screening.”',
      correctExplanation:
        'This statement reflects a significant misunderstanding.\n\nMany cancers occur in individuals without a strong family history.\n\nThe client should understand that appropriate screening can detect disease before symptoms develop.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '“I understand that screening tests may be recommended even when I feel healthy.”',
          explanation: 'This correctly reflects the purpose of screening.',
        },
        {
          letter: 'B',
          text: '“I\'ll report a new breast lump even if my recent screening test was normal.”',
          explanation: 'A new clinical finding should be evaluated even after a recent normal screening result.',
        },
        {
          letter: 'D',
          text: '“I\'ll discuss my personal risk factors with my healthcare provider.”',
          explanation: 'Screening decisions should incorporate individualized risk assessment.',
        },
      ],
      closestDistractor:
        'None of the other statements indicates unsafe understanding.',
      nclexKeysReasoning:
        'Screening is for people who may have no symptoms.\n\nNo family history does not equal no risk.',
    }),
  },

  // ── Q170 — Adult Health / Neurological ─────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is monitoring four clients after neurological procedures. Which finding requires immediate action?',
    options: [
      'A client after lumbar puncture who reports a headache that worsens when sitting upright.',
      'A client after cerebral angiography who has a warm foot with palpable pedal pulses.',
      'A client after carotid endarterectomy who develops neck swelling, difficulty swallowing, and a high-pitched inspiratory sound.',
      'A client after EEG who reports residual adhesive in the hair.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Postoperative neck swelling after carotid surgery can indicate hematoma formation.\n\nA rapidly expanding neck hematoma may compress the trachea and cause acute airway obstruction.\n\nStridor is a particularly dangerous finding because it indicates narrowing of the upper airway.',
      correctLetter: 'C',
      correctOptionText:
        'A client after carotid endarterectomy who develops neck swelling, difficulty swallowing, and a high-pitched inspiratory sound.',
      correctExplanation:
        'This client has a threatened airway.\n\nAirway compromise takes immediate priority. The nurse should summon assistance, rapidly assess respiratory status, and prepare for emergency airway management while the surgical team is notified.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client after lumbar puncture who reports a headache that worsens when sitting upright.',
          explanation:
            'A post-dural puncture headache commonly worsens when upright and improves when lying down.\n\nIt requires management but does not outrank airway obstruction.',
        },
        {
          letter: 'B',
          text: 'A client after cerebral angiography who has a warm foot with palpable pedal pulses.',
          explanation: 'These findings indicate adequate distal circulation.',
        },
        {
          letter: 'D',
          text: 'A client after EEG who reports residual adhesive in the hair.',
          explanation: 'This is a comfort and hygiene concern only.',
        },
      ],
      closestDistractor:
        'Option A. Post-lumbar-puncture headache can be significant, but the client in C has an immediate airway threat.',
      nclexKeysReasoning:
        'After neck surgery:\n\nSwelling + difficulty swallowing + stridor = airway emergency.\n\nAirway always wins.',
    }),
  },

  // ── Q171 — Pharmacology / Antibiotics ──────────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four clients receiving antibiotics. Which client requires immediate follow-up?',
    options: [
      'A client receiving azithromycin who reports mild nausea.',
      'A client receiving clindamycin who develops frequent watery diarrhea and abdominal cramping.',
      'A client receiving doxycycline who reports mild photosensitivity.',
      'A client receiving amoxicillin who reports decreased appetite.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Antibiotic therapy can disrupt normal intestinal flora and allow overgrowth of Clostridioides difficile.\n\nClindamycin is strongly associated with antibiotic-associated diarrhea and C. difficile infection.\n\nFrequent watery diarrhea with abdominal cramping requires prompt evaluation.',
      correctLetter: 'B',
      correctOptionText:
        'A client receiving clindamycin who develops frequent watery diarrhea and abdominal cramping.',
      correctExplanation:
        'The nurse should suspect antibiotic-associated C. difficile infection.\n\nThe finding requires prompt reporting, appropriate stool evaluation, hydration assessment, and implementation of infection-control measures when indicated.\n\nAntidiarrheal medications should not simply be given without appropriate evaluation because slowing intestinal motility may be undesirable in certain infectious diarrheas.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving azithromycin who reports mild nausea.',
          explanation: 'Gastrointestinal upset is a relatively common adverse effect.',
        },
        {
          letter: 'C',
          text: 'A client receiving doxycycline who reports mild photosensitivity.',
          explanation: 'This is a known adverse effect. The client should receive sun-protection teaching.',
        },
        {
          letter: 'D',
          text: 'A client receiving amoxicillin who reports decreased appetite.',
          explanation: 'This can occur and should be monitored but does not indicate a serious complication by itself.',
        },
      ],
      closestDistractor:
        'Option A. Both involve gastrointestinal symptoms, but frequent watery diarrhea suggests a potentially serious antibiotic-associated infection.',
      nclexKeysReasoning:
        'Antibiotic + new profuse watery diarrhea = think C. difficile.\n\nDo not dismiss it as a routine medication side effect.',
    }),
  },

  // ── Q172 — Fundamentals / Safety and Infection Control ─────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN observes four staff members caring for clients. Which action requires immediate correction?',
    options: [
      'A UAP performs hand hygiene before assisting a client with feeding.',
      'A nurse uses soap and water after caring for a client with C. difficile infection.',
      'A staff member recaps a used hollow-bore needle with two hands before placing it in a sharps container.',
      'A nurse wears gloves when handling a client\'s blood-soiled dressing.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Used needles should be disposed of immediately in an approved sharps container without routine recapping.\n\nTwo-handed recapping significantly increases the risk of accidental needlestick injury and bloodborne pathogen exposure.',
      correctLetter: 'C',
      correctOptionText:
        'A staff member recaps a used hollow-bore needle with two hands before placing it in a sharps container.',
      correctExplanation:
        'The nurse should intervene immediately to prevent an occupational exposure.\n\nThe used needle should be placed directly into the sharps container.\n\nWhen recapping is exceptionally required for a specific procedure, a safety device or approved one-handed technique should be used according to policy.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A UAP performs hand hygiene before assisting a client with feeding.',
          explanation: 'This is appropriate infection prevention.',
        },
        {
          letter: 'B',
          text: 'A nurse uses soap and water after caring for a client with C. difficile infection.',
          explanation: 'Soap-and-water handwashing is appropriate because physical removal of spores is important.',
        },
        {
          letter: 'D',
          text: 'A nurse wears gloves when handling a client\'s blood-soiled dressing.',
          explanation: 'Gloves are required when contact with blood or body fluids is anticipated.',
        },
      ],
      closestDistractor:
        'None. The needle practice creates an immediate preventable occupational hazard.',
      nclexKeysReasoning:
        'Used needle?\n\nDo not recap routinely.\n\nDispose directly into the sharps container.',
    }),
  },

  // ── Q173 — Maternal & Newborn Health / Postpartum Care ─────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four postpartum clients. Which client should be assessed first?',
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

  // ── Q174 — Adult Health / Hematology ───────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory findings for four clients. Which client requires immediate follow-up?',
    options: [
      'A client with chronic anemia whose hemoglobin is 9.8 g/dL.',
      'A client receiving chemotherapy whose platelet count is 76,000/mm³ without active bleeding.',
      'A client receiving unfractionated heparin whose platelet count decreased from 238,000/mm³ to 104,000/mm³ during therapy.',
      'A client with iron-deficiency anemia whose hematocrit is 31%.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Heparin-induced thrombocytopenia is an immune-mediated complication of heparin exposure characterized by a substantial decline in platelet count and paradoxically increased risk of thrombosis.\n\nThe percentage decline can be highly significant even when the platelet count has not fallen to extremely low levels.',
      correctLetter: 'C',
      correctOptionText:
        'A client receiving unfractionated heparin whose platelet count decreased from 238,000/mm³ to 104,000/mm³ during therapy.',
      correctExplanation:
        'The platelet count has decreased by more than half from baseline.\n\nThis pattern should raise concern for HIT.\n\nHeparin exposure requires prompt review and reporting because continuing heparin in suspected HIT can increase the risk of serious arterial or venous thrombosis.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic anemia whose hemoglobin is 9.8 g/dL.',
          explanation: 'This is abnormal but may be consistent with the client\'s chronic condition.',
        },
        {
          letter: 'B',
          text: 'A client receiving chemotherapy whose platelet count is 76,000/mm³ without active bleeding.',
          explanation:
            'This client has thrombocytopenia and requires bleeding precautions and monitoring, but the sudden substantial decline associated with heparin is more suggestive of a dangerous medication complication.',
        },
        {
          letter: 'D',
          text: 'A client with iron-deficiency anemia whose hematocrit is 31%.',
          explanation: 'This is consistent with anemia and does not represent the most acute finding.',
        },
      ],
      closestDistractor:
        'Option B. The absolute platelet count is lower in B.\n\nThe trap is choosing the lowest number without considering the clinical context.\n\nOption C suggests HIT, which carries major thrombotic risk.',
      nclexKeysReasoning:
        'NCLEX does not always ask:\n\n“Which number is lowest?”\n\nAsk:\n\nWhich change indicates the most dangerous complication?\n\nHeparin + major platelet drop = suspect HIT.',
    }),
  },

  // ── Q175 — Pediatrics / Gastrointestinal ───────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four pediatric clients. Which child should the nurse assess first?',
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

  // ── Q176 — Adult Health / Endocrine ────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients with endocrine disorders. Which client requires immediate assessment?',
    options: [
      'A client with hypothyroidism who reports constipation and weight gain.',
      'A client with diabetes insipidus who has urine output of 1,800 mL over 3 hours, heart rate of 124/min, and blood pressure of 86/50 mmHg.',
      'A client with Cushing syndrome who has thin extremities and purple abdominal striae.',
      'A client with hyperthyroidism who reports increased appetite and heat intolerance.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Diabetes insipidus causes deficient antidiuretic hormone activity or renal resistance to it, producing excessive dilute urine.\n\nSevere fluid loss can cause dehydration, hypernatremia, hypotension, tachycardia, and hypovolemic shock.',
      correctLetter: 'B',
      correctOptionText:
        'A client with diabetes insipidus who has urine output of 1,800 mL over 3 hours, heart rate of 124/min, and blood pressure of 86/50 mmHg.',
      correctExplanation:
        'This client is losing fluid rapidly and already shows signs of hemodynamic compromise.\n\nThe nurse should immediately assess volume status, neurological status, urine output, fluid replacement, and relevant laboratory values and notify the RN.\n\nPrescribed desmopressin and fluid therapy may be necessary depending on the cause.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with hypothyroidism who reports constipation and weight gain.',
          explanation: 'These are common manifestations of reduced metabolic activity.',
        },
        {
          letter: 'C',
          text: 'A client with Cushing syndrome who has thin extremities and purple abdominal striae.',
          explanation: 'These are characteristic manifestations of chronic cortisol excess.',
        },
        {
          letter: 'D',
          text: 'A client with hyperthyroidism who reports increased appetite and heat intolerance.',
          explanation: 'These are expected manifestations unless accompanied by findings suggesting thyroid storm.',
        },
      ],
      closestDistractor:
        'Option D. Hyperthyroidism can progress to thyroid storm, but no fever, extreme tachycardia, or neurological deterioration is described.',
      nclexKeysReasoning:
        'DI = water is leaving the body.\n\nMassive urine output + tachycardia + hypotension = severe volume depletion.',
    }),
  },

  // ── Q177 — Mental Health / Therapeutic Communication ───────────────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'easy',
    questionText:
      'A client whose spouse died unexpectedly says to the LPN/LVN, “I should have noticed something was wrong. Maybe my spouse would still be alive.” Which response by the nurse is most therapeutic?',
    options: [
      '“You shouldn\'t blame yourself because there was probably nothing you could have done.”',
      '“Why do you think you were responsible for what happened?”',
      '“It sounds like you\'re struggling with feelings of guilt about your spouse\'s death.”',
      '“Try to focus on the good memories you shared instead of what happened.”',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Therapeutic communication encourages clients to express feelings without judgment, false reassurance, premature advice, or changing the subject.\n\nReflection and acknowledgment help clients explore emotions.',
      correctLetter: 'C',
      correctOptionText:
        '“It sounds like you\'re struggling with feelings of guilt about your spouse\'s death.”',
      correctExplanation:
        'This response identifies and reflects the client\'s expressed emotion.\n\nIt communicates acceptance while encouraging further discussion.\n\nThe nurse does not tell the client what to feel or prematurely attempt to eliminate the guilt.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '“You shouldn\'t blame yourself because there was probably nothing you could have done.”',
          explanation: 'This is premature reassurance and may minimize the client\'s feelings.',
        },
        {
          letter: 'B',
          text: '“Why do you think you were responsible for what happened?”',
          explanation: '“Why” questions can sound accusatory and may cause the client to become defensive.',
        },
        {
          letter: 'D',
          text: '“Try to focus on the good memories you shared instead of what happened.”',
          explanation: 'This redirects the conversation away from the emotion the client is attempting to express.',
        },
      ],
      closestDistractor:
        'Option A. The response sounds comforting, which makes it attractive, but therapeutic communication prioritizes exploration rather than reassurance.',
      nclexKeysReasoning:
        'When a client expresses emotion:\n\nDo not fix it.\n\nDo not argue with it.\n\nDo not redirect it.\n\nAcknowledge and explore it.',
    }),
  },

  // ── Q178 — Adult Health / Respiratory ──────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four clients with chest tubes. Which finding requires immediate intervention?',
    options: [
      'The water level in the water-seal chamber rises during inspiration and falls during expiration in a spontaneously breathing client.',
      'Gentle bubbling is present in the suction-control chamber of a wet-suction system.',
      'A chest tube becomes disconnected from the drainage tubing while the client is repositioning.',
      'Serosanguineous drainage totals 35 mL during the previous 2 hours.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A chest drainage system helps maintain negative intrapleural pressure and allows air or fluid to leave the pleural space.\n\nA disconnection can permit atmospheric air to enter the system and potentially the pleural space.',
      correctLetter: 'C',
      correctOptionText:
        'A chest tube becomes disconnected from the drainage tubing while the client is repositioning.',
      correctExplanation:
        'The nurse should act immediately.\n\nUsing sterile technique and facility protocol, the drainage system should be re-established promptly, and the client should be assessed for respiratory distress.\n\nThe nurse should avoid unnecessarily clamping a chest tube because trapped pleural air can contribute to tension pneumothorax.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'The water level in the water-seal chamber rises during inspiration and falls during expiration in a spontaneously breathing client.',
          explanation: 'Tidaling with respiration is generally expected when the system is patent.',
        },
        {
          letter: 'B',
          text: 'Gentle bubbling is present in the suction-control chamber of a wet-suction system.',
          explanation: 'This may be expected when suction is functioning as designed.',
        },
        {
          letter: 'D',
          text: 'Serosanguineous drainage totals 35 mL during the previous 2 hours.',
          explanation: 'This amount is not inherently alarming without a rapid increase, bright-red hemorrhagic drainage, or other evidence of deterioration.',
        },
      ],
      closestDistractor:
        'Option A. Movement in the water seal can concern inexperienced nurses, but appropriate tidaling generally indicates pressure changes during respiration.',
      nclexKeysReasoning:
        'Chest tube questions:\n\nKnow what is expected before choosing the abnormal finding.\n\nDisconnection = loss of closed drainage system = intervene.',
    }),
  },

  // ── Q179 — Health Promotion & Maintenance / Older Adult Safety ─────
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN makes home visits to four older adults. Which situation requires priority intervention?',
    options: [
      'A client with mild hearing impairment turns the television volume higher than other family members prefer.',
      'A client with osteoarthritis uses a shower chair and grab bars.',
      'A client taking an antihypertensive reports dizziness when standing and has fallen twice during the past week.',
      'A client with reduced vision uses brighter lighting in hallways.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Older adults are at increased risk for falls because of medication effects, sensory changes, impaired balance, and chronic disease.\n\nRecurrent falls associated with positional dizziness suggest a potentially modifiable physiological cause such as orthostatic hypotension.',
      correctLetter: 'C',
      correctOptionText:
        'A client taking an antihypertensive reports dizziness when standing and has fallen twice during the past week.',
      correctExplanation:
        'This client has already experienced recurrent falls and remains at risk for another event.\n\nThe nurse should assess orthostatic vital signs when appropriate, medication timing, hydration, mobility, environmental hazards, and the circumstances surrounding the falls.\n\nThe prescribing provider may need to review the antihypertensive regimen.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with mild hearing impairment turns the television volume higher than other family members prefer.',
          explanation: 'This suggests hearing impairment but does not create the same immediate injury risk.',
        },
        {
          letter: 'B',
          text: 'A client with osteoarthritis uses a shower chair and grab bars.',
          explanation: 'These are appropriate fall-prevention interventions.',
        },
        {
          letter: 'D',
          text: 'A client with reduced vision uses brighter lighting in hallways.',
          explanation: 'Improved lighting helps compensate for reduced vision and decreases fall risk.',
        },
      ],
      closestDistractor:
        'Option A. Sensory impairment can contribute to safety problems, but C demonstrates an active pattern of recurrent injury risk.',
      nclexKeysReasoning:
        'Prioritize:\n\nProblem that could happen versus problem already happening repeatedly.\n\nTwo falls + ongoing dizziness = intervene.',
    }),
  },

  // ── Q180 — Leadership & Management / Delegation and Supervision ────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'hard',
    questionText:
      'An experienced LPN/LVN is supervising an experienced UAP. Which report from the UAP requires the LPN/LVN to assess the client first?',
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
