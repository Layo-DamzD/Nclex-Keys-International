/**
 * insertNCLEX_PN_Values_Lab_Batch1and2.js
 * ──────────────────────────────────────────
 * Inserts 40 NCLEX-PN Values & Laboratory Master Bank questions into the qbank:
 *   - Q1-Q20 from "NCLEX-PN VALUES & LABORATORY MASTER BANK — BATCH 1"
 *   - Q21-Q40 from "NCLEX-PN VALUES & LABORATORY MASTER BANK — BATCH 2"
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true
 *
 * RATIONALE FORMAT (per user feedback 2026-08-18):
 *   **MAJOR CONCEPT**
 *   **CORRECT OPTION**       → plain "C. text" (NO bullet, NO dash)
 *   **INCORRECT OPTIONS**    → each option prefixed with "- A. text" (WITH bullet)
 *   **CLOSEST DISTRACTOR**   → pure prose (no bullet, no letter prefix)
 *   **NURSING EXAM KEYS REASONING**
 *
 * NOTE (2026-08-18): User clarified — INCORRECT options KEEP the bullet,
 * CORRECT option does NOT have a bullet. Earlier draft had both plain;
 * reverted to bullet-on-incorrect-only.
 *
 * Idempotent: skips insertion if a question with the same questionText already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch1and2.js              # dry-run
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch1and2.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-values-lab]`, ...args);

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
  // CORRECT option: PLAIN, no bullet prefix
  lines.push(`${correctLetter.toUpperCase()}. ${correctOptionText}`);
  lines.push('');
  correctExplanation.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  for (const opt of incorrectOptions) {
    // INCORRECT options: WITH bullet ("- A. text") — per user instruction 2026-08-18
    // CORRECT option stays plain (no bullet).
    lines.push(`- ${opt.letter.toUpperCase()}. ${opt.text}`);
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

// ── The 40 questions ──────────────────────────────────────────────────
const questions = [
  // ── Q1 — Adult Health / Fluid & Electrolytes — Potassium ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews morning laboratory results for four clients. Which client should the nurse assess first?',
    options: [
      'Potassium 3.4 mEq/L in a client receiving hydrochlorothiazide who reports mild leg cramps.',
      'Potassium 5.2 mEq/L in a client with chronic kidney disease who denies symptoms.',
      'Potassium 6.4 mEq/L in a client who has muscle weakness and tall peaked T waves on the ECG.',
      'Potassium 3.6 mEq/L in a client who had two episodes of diarrhea overnight.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Normal serum potassium is approximately 3.5–5.0 mEq/L.\n\nPotassium has a major role in cardiac conduction and neuromuscular function. Significant hyperkalemia can cause dangerous ECG changes and life-threatening ventricular dysrhythmias.\n\nTall peaked T waves are an important cardiac manifestation of hyperkalemia.',
      correctLetter: 'C',
      correctOptionText:
        'Potassium 6.4 mEq/L in a client who has muscle weakness and tall peaked T waves on the ECG.',
      correctExplanation:
        'This client has significant hyperkalemia accompanied by both neuromuscular and cardiac manifestations.\n\nThe ECG changes make the finding especially urgent because worsening hyperkalemia can cause PR prolongation, widening of the QRS complex, conduction abnormalities, ventricular dysrhythmias, and cardiac arrest.\n\nThe LPN/LVN should immediately assess the client and promptly report the findings to the RN/provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Potassium 3.4 mEq/L in a client receiving hydrochlorothiazide who reports mild leg cramps.',
          explanation:
            'This represents mild hypokalemia. Hydrochlorothiazide can increase urinary potassium loss.\n\nThe client requires follow-up and potassium replacement may be needed, but mild cramping without serious cardiac manifestations is lower priority.',
        },
        {
          letter: 'B',
          text: 'Potassium 5.2 mEq/L in a client with chronic kidney disease who denies symptoms.',
          explanation:
            'This represents mild hyperkalemia.\n\nBecause kidney disease impairs potassium excretion, continued monitoring is important, but this client does not have the severe elevation or ECG changes seen in option C.',
        },
        {
          letter: 'D',
          text: 'Potassium 3.6 mEq/L in a client who had two episodes of diarrhea overnight.',
          explanation:
            'This value remains within the generally accepted reference range.\n\nFurther diarrhea could lower potassium, so monitoring is appropriate.',
        },
      ],
      closestDistractor:
        'B. Chronic kidney disease increases the risk of worsening hyperkalemia, but the value of 5.2 mEq/L without symptoms is less urgent than potassium 6.4 mEq/L with ECG changes.',
      nclexKeysReasoning:
        'With potassium, do not look only at the number.\n\nAsk:\n\nIs the heart being affected?\n\nK⁺ 6.4 + peaked T waves = immediate cardiac risk.',
    }),
  },

  // ── Q2 — Adult Health / Fluid & Electrolytes — Sodium ─────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'Which client with an abnormal serum sodium level requires priority intervention?',
    options: [
      'Sodium 133 mEq/L with mild nausea.',
      'Sodium 129 mEq/L with headache and fatigue.',
      'Sodium 117 mEq/L with confusion and a generalized seizure.',
      'Sodium 147 mEq/L with thirst and dry oral mucosa.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Normal sodium is approximately 135–145 mEq/L.\n\nSevere hyponatremia can cause water to move into brain cells, producing cerebral edema.\n\nNeurological manifestations include headache, confusion, muscle twitching, seizures, decreased level of consciousness, coma, and respiratory arrest.',
      correctLetter: 'C',
      correctOptionText:
        'Sodium 117 mEq/L with confusion and a generalized seizure.',
      correctExplanation:
        'This client has severe symptomatic hyponatremia.\n\nThe seizure represents significant neurological involvement and requires immediate intervention.\n\nThe nurse should protect the client from injury, assess airway and breathing, institute seizure precautions, and promptly report the finding.\n\nCorrection of severe hyponatremia must be carefully controlled because overly rapid correction can cause serious neurological injury.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Sodium 133 mEq/L with mild nausea.',
          explanation:
            'This represents mild hyponatremia.\n\nThe client requires evaluation but does not demonstrate serious neurological compromise.',
        },
        {
          letter: 'B',
          text: 'Sodium 129 mEq/L with headache and fatigue.',
          explanation:
            'This is more significant and deserves follow-up.\n\nHowever, the client has not developed seizure activity or severe neurological deterioration.',
        },
        {
          letter: 'D',
          text: 'Sodium 147 mEq/L with thirst and dry oral mucosa.',
          explanation:
            'This represents mild hypernatremia and likely free-water deficit.\n\nHydration assessment is important, but the client is less unstable than option C.',
        },
      ],
      closestDistractor:
        'B. Headache can be an early neurological manifestation of hyponatremia, but seizure activity indicates much more severe cerebral involvement.',
      nclexKeysReasoning:
        'Sodium problems become especially dangerous when the brain becomes involved.\n\nLow Na⁺ + confusion + seizure = priority.',
    }),
  },

  // ── Q3 — Adult Health / Fluid & Electrolytes — Calcium ────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN reviews laboratory results for a client reporting perioral tingling and hand spasms. Which result best explains these findings?',
    options: [
      'Calcium 7.1 mg/dL.',
      'Calcium 10.0 mg/dL.',
      'Sodium 139 mEq/L.',
      'Potassium 4.1 mEq/L.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Normal total serum calcium is approximately 8.5–10.5 mg/dL.\n\nHypocalcemia increases neuromuscular excitability.\n\nManifestations include perioral and fingertip tingling, muscle cramps, hyperreflexia, tetany, carpopedal spasm, positive Chvostek and Trousseau signs, seizures, and potentially laryngospasm.',
      correctLetter: 'A',
      correctOptionText: 'Calcium 7.1 mg/dL.',
      correctExplanation:
        'This is significant hypocalcemia.\n\nPerioral tingling and hand spasms are classic manifestations of increased neuromuscular excitability from low calcium.\n\nThe client should be monitored for worsening tetany, seizures, stridor, and cardiac conduction abnormalities.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Calcium 10.0 mg/dL.',
          explanation:
            'This is within the normal total calcium range and would not explain the symptoms.',
        },
        {
          letter: 'C',
          text: 'Sodium 139 mEq/L.',
          explanation:
            'This is within the expected sodium range.',
        },
        {
          letter: 'D',
          text: 'Potassium 4.1 mEq/L.',
          explanation:
            'This is a normal potassium level.',
        },
      ],
      closestDistractor:
        'There is no strong competing option because the symptom pattern strongly points to hypocalcemia.',
      nclexKeysReasoning:
        'Think:\n\nLow calcium = nerves and muscles become excitable.\n\nTingling + spasms = check calcium.',
    }),
  },

  // ── Q4 — Adult Health / Fluid & Electrolytes — Magnesium ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'Which finding in a client with a magnesium level of 1.1 mg/dL requires the greatest concern?',
    options: [
      'Decreased appetite.',
      'Mild nausea.',
      'Ventricular dysrhythmia.',
      'Increased thirst.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Normal magnesium is approximately 1.7–2.2 mg/dL, depending on the laboratory.\n\nHypomagnesemia increases neuromuscular and cardiac excitability.\n\nSevere deficiency can cause tremors, hyperreflexia, muscle cramps, seizures, and dangerous ventricular dysrhythmias.',
      correctLetter: 'C',
      correctOptionText: 'Ventricular dysrhythmia.',
      correctExplanation:
        'A magnesium level of 1.1 mg/dL is markedly low.\n\nThe development of a ventricular dysrhythmia indicates cardiac electrical instability and creates a risk of sudden deterioration.\n\nThe client requires immediate cardiac assessment and prompt reporting.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Decreased appetite.',
          explanation:
            'This is nonspecific and does not indicate a life-threatening complication.',
        },
        {
          letter: 'B',
          text: 'Mild nausea.',
          explanation:
            'Nausea may accompany electrolyte disturbances but is lower priority than cardiac instability.',
        },
        {
          letter: 'D',
          text: 'Increased thirst.',
          explanation:
            'This is not a classic dangerous manifestation of hypomagnesemia.',
        },
      ],
      closestDistractor:
        'B. GI symptoms may occur, but ventricular dysrhythmia represents direct cardiac danger.',
      nclexKeysReasoning:
        'With magnesium abnormalities, think:\n\nHeart + neuromuscular system.\n\nA dysrhythmia always outranks mild GI symptoms.',
    }),
  },

  // ── Q5 — Adult Health / Renal — Creatinine before contrast ────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client is scheduled for a diagnostic study requiring iodinated contrast. Which laboratory result should the LPN/LVN report before the procedure?',
    options: [
      'Sodium 140 mEq/L.',
      'Creatinine 2.4 mg/dL.',
      'Hemoglobin 13.6 g/dL.',
      'Platelets 238,000/mm³.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Serum creatinine is an important indicator of renal filtration.\n\nIodinated contrast can contribute to acute kidney injury in susceptible clients, particularly those with impaired baseline renal function.',
      correctLetter: 'B',
      correctOptionText: 'Creatinine 2.4 mg/dL.',
      correctExplanation:
        'This value indicates impaired renal function in most adults.\n\nBecause the kidneys eliminate contrast material, the elevated creatinine should be reported before contrast administration.\n\nThe healthcare team may need to assess estimated glomerular filtration rate, hydration status, medication use, and whether alternative imaging or preventive measures are appropriate.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Sodium 140 mEq/L.',
          explanation:
            'This is within the normal range.',
        },
        {
          letter: 'C',
          text: 'Hemoglobin 13.6 g/dL.',
          explanation:
            'This is within an acceptable adult range for many clients and does not indicate contrast-related renal risk.',
        },
        {
          letter: 'D',
          text: 'Platelets 238,000/mm³.',
          explanation:
            'This is within the expected platelet range.',
        },
      ],
      closestDistractor:
        'None. Creatinine is the laboratory result most directly relevant to kidney risk from contrast.',
      nclexKeysReasoning:
        'Before iodinated contrast, think:\n\nHow are the kidneys functioning?\n\nElevated creatinine = clarify before proceeding.',
    }),
  },

  // ── Q6 — Adult Health / Cardiovascular — Troponin ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives laboratory results for a client who reports substernal pressure radiating to the left arm. Which result is most important to report immediately?',
    options: [
      'LDL cholesterol 142 mg/dL.',
      'BNP 125 pg/mL.',
      'Troponin above the laboratory\'s upper reference limit with a rising serial value.',
      'Triglycerides 186 mg/dL.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Cardiac troponin is a biomarker of myocardial injury.\n\nA value above the assay-specific reference limit, particularly when serial measurements demonstrate a rise or fall in the appropriate clinical context, raises concern for acute myocardial injury.',
      correctLetter: 'C',
      correctOptionText:
        'Troponin above the laboratory\'s upper reference limit with a rising serial value.',
      correctExplanation:
        'The client already has symptoms concerning for myocardial ischemia.\n\nThe rising troponin provides biochemical evidence of active myocardial injury.\n\nThe LPN/LVN should promptly report the result and continue monitoring vital signs, cardiac rhythm, pain, and overall stability.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'LDL cholesterol 142 mg/dL.',
          explanation:
            'Elevated LDL contributes to long-term atherosclerotic cardiovascular risk but does not diagnose an acute myocardial event.',
        },
        {
          letter: 'B',
          text: 'BNP 125 pg/mL.',
          explanation:
            'BNP may be useful when evaluating heart failure, but interpretation varies with age, renal function, obesity, and laboratory assay.\n\nIt is not the most specific result for the client\'s acute ischemic presentation.',
        },
        {
          letter: 'D',
          text: 'Triglycerides 186 mg/dL.',
          explanation:
            'This represents a cardiovascular risk factor but is not evidence of acute myocardial damage.',
        },
      ],
      closestDistractor:
        'B. BNP is a cardiac biomarker, but it reflects cardiac wall stress rather than myocardial necrosis.',
      nclexKeysReasoning:
        'Chest pressure radiating to the arm + rising troponin = acute myocardial injury until evaluated.',
    }),
  },

  // ── Q7 — Adult Health / Cardiovascular — BNP ──────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client has progressive dyspnea, orthopnea, bilateral crackles, and dependent edema. Which laboratory result most strongly supports the suspected diagnosis?',
    options: [
      'BNP markedly elevated above the laboratory reference range.',
      'Troponin within the laboratory reference range.',
      'INR 1.0.',
      'Platelet count 220,000/mm³.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'B-type natriuretic peptide is released when ventricular myocardial fibers are stretched by increased volume or pressure.\n\nA markedly elevated BNP can support the diagnosis of heart failure when interpreted together with clinical findings.',
      correctLetter: 'A',
      correctOptionText: 'BNP markedly elevated above the laboratory reference range.',
      correctExplanation:
        'The client has classic findings of fluid-overloaded heart failure:\n\nOrthopnea.\n\nPulmonary crackles.\n\nPeripheral edema.\n\nProgressive dyspnea.\n\nAn elevated BNP supports ventricular stretch and cardiac volume overload.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Troponin within the laboratory reference range.',
          explanation:
            'A normal troponin does not rule out heart failure because heart failure can occur without acute myocardial necrosis.',
        },
        {
          letter: 'C',
          text: 'INR 1.0.',
          explanation:
            'INR assesses clotting related primarily to the extrinsic/common pathway and is commonly used for warfarin monitoring.\n\nIt does not diagnose heart failure.',
        },
        {
          letter: 'D',
          text: 'Platelet count 220,000/mm³.',
          explanation:
            'This is a normal platelet count and does not explain the client\'s fluid-overload findings.',
        },
      ],
      closestDistractor:
        'B. Troponin and BNP are both associated with cardiac evaluation, but they measure different processes.',
      nclexKeysReasoning:
        'Heart failure symptoms + elevated BNP = strong supporting clue.\n\nRemember:\n\nTroponin → myocardial injury.\n\nBNP → ventricular stretch/heart failure.',
    }),
  },

  // ── Q8 — Adult Health / Hematology — Hemoglobin ───────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews morning laboratory results. Which client requires priority assessment?',
    options: [
      'Hemoglobin 11.2 g/dL with chronic iron-deficiency anemia.',
      'Hemoglobin 9.8 g/dL in a stable client with chronic kidney disease.',
      'Hemoglobin 6.7 g/dL in a client who is tachycardic, dyspneic, and dizzy.',
      'Hemoglobin 12.1 g/dL in a client who reports fatigue.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Hemoglobin carries oxygen to tissues.\n\nSevere anemia reduces oxygen-carrying capacity and can produce compensatory tachycardia, dyspnea, weakness, dizziness, chest pain, and cardiovascular strain.',
      correctLetter: 'C',
      correctOptionText:
        'Hemoglobin 6.7 g/dL in a client who is tachycardic, dyspneic, and dizzy.',
      correctExplanation:
        'This client has severe anemia accompanied by evidence of impaired oxygen delivery.\n\nThe symptoms indicate that the laboratory abnormality is having significant physiological consequences.\n\nThe LPN/LVN should promptly assess respiratory and cardiovascular status and report the findings.\n\nBlood transfusion or other urgent treatment may be considered depending on the clinical context and provider orders.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Hemoglobin 11.2 g/dL with chronic iron-deficiency anemia.',
          explanation:
            'This is mildly decreased and consistent with the established diagnosis.',
        },
        {
          letter: 'B',
          text: 'Hemoglobin 9.8 g/dL in a stable client with chronic kidney disease.',
          explanation:
            'Chronic kidney disease commonly causes anemia because of reduced erythropoietin production.\n\nThe value requires management but the client is stable.',
        },
        {
          letter: 'D',
          text: 'Hemoglobin 12.1 g/dL in a client who reports fatigue.',
          explanation:
            'This value may be within or near the normal range depending on the client and laboratory.\n\nThe fatigue may have another cause.',
        },
      ],
      closestDistractor:
        'B. Hemoglobin 9.8 is abnormal, but chronicity and absence of symptoms lower its priority.',
      nclexKeysReasoning:
        'Lab priority = value + symptoms.\n\nHgb 6.7 + dyspnea + tachycardia = impaired oxygen delivery now.',
    }),
  },

  // ── Q9 — Adult Health / Hematology — Platelets ────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which platelet count places a client at the greatest risk for spontaneous bleeding?',
    options: [
      '148,000/mm³.',
      '96,000/mm³.',
      '48,000/mm³.',
      '14,000/mm³.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'The normal platelet count is approximately 150,000–400,000/mm³.\n\nBleeding risk generally increases as platelet count decreases.\n\nVery severe thrombocytopenia, especially around or below 20,000/mm³, creates substantial risk for spontaneous bleeding.',
      correctLetter: 'D',
      correctOptionText: '14,000/mm³.',
      correctExplanation:
        'This is severe thrombocytopenia.\n\nThe client is at risk for spontaneous mucosal, gastrointestinal, urinary, or intracranial bleeding.\n\nBleeding precautions and prompt clinical follow-up are required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '148,000/mm³.',
          explanation:
            'This is only slightly below a commonly used lower reference limit.',
        },
        {
          letter: 'B',
          text: '96,000/mm³.',
          explanation:
            'This is thrombocytopenia and requires precautions, but spontaneous bleeding risk is substantially lower than at 14,000/mm³.',
        },
        {
          letter: 'C',
          text: '48,000/mm³.',
          explanation:
            'This represents significant thrombocytopenia and increases bleeding risk, particularly with trauma or invasive procedures.\n\nHowever, 14,000/mm³ carries greater spontaneous bleeding risk.',
        },
      ],
      closestDistractor:
        'C. Platelets of 48,000/mm³ are concerning, but the much lower count in D carries the greater spontaneous hemorrhage risk.',
      nclexKeysReasoning:
        'Platelets go down → bleeding risk goes up.\n\nBelow approximately 20,000/mm³ = spontaneous bleeding becomes a major concern.',
    }),
  },

  // ── Q10 — Pharmacology / Anticoagulants — Warfarin INR ────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews laboratory results for four clients receiving warfarin. Which client requires priority follow-up?',
    options: [
      'INR 2.3 with no evidence of bleeding.',
      'INR 2.8 for treatment of atrial fibrillation.',
      'INR 5.8 with hematuria and bleeding from the gums.',
      'INR 1.0 before warfarin therapy is initiated.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Warfarin prolongs the INR.\n\nThe therapeutic goal varies by indication, but many common indications use a target around 2.0–3.0.\n\nA markedly elevated INR with active bleeding indicates excessive anticoagulation and requires urgent evaluation.',
      correctLetter: 'C',
      correctOptionText: 'INR 5.8 with hematuria and bleeding from the gums.',
      correctExplanation:
        'The client has both laboratory evidence of excessive anticoagulation and clinical evidence of bleeding.\n\nWarfarin should be held according to protocol and the findings immediately reported.\n\nTreatment may involve vitamin K or blood products depending on the severity and location of bleeding and provider orders.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'INR 2.3 with no evidence of bleeding.',
          explanation:
            'This falls within the therapeutic range for many warfarin indications.',
        },
        {
          letter: 'B',
          text: 'INR 2.8 for treatment of atrial fibrillation.',
          explanation:
            'This is commonly within the desired therapeutic range.',
        },
        {
          letter: 'D',
          text: 'INR 1.0 before warfarin therapy is initiated.',
          explanation:
            'This is approximately normal for a client who is not anticoagulated.',
        },
      ],
      closestDistractor:
        'None. Option C clearly combines a dangerously elevated INR with active bleeding.',
      nclexKeysReasoning:
        'Warfarin questions:\n\nDo not look at INR alone.\n\nHigh INR + active bleeding = priority.',
    }),
  },

  // ── Q11 — Pharmacology / Anticoagulants — Heparin aPTT ────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'Which laboratory value is commonly used to monitor an IV unfractionated heparin infusion when the facility uses clotting-time monitoring?',
    options: [
      'PT.',
      'INR.',
      'aPTT.',
      'Hemoglobin A1C.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Unfractionated heparin affects the intrinsic and common coagulation pathways.\n\nWhen clotting-time monitoring is used, activated partial thromboplastin time (aPTT) is commonly measured.\n\nSome facilities instead use anti-factor Xa testing.',
      correctLetter: 'C',
      correctOptionText: 'aPTT.',
      correctExplanation:
        'The aPTT is traditionally used to evaluate the anticoagulant effect of IV unfractionated heparin.\n\nThe therapeutic target is based on institutional protocols and laboratory calibration.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'PT.',
          explanation:
            'PT primarily evaluates the extrinsic and common pathways.',
        },
        {
          letter: 'B',
          text: 'INR.',
          explanation:
            'INR standardizes PT and is most commonly associated with warfarin monitoring.',
        },
        {
          letter: 'D',
          text: 'Hemoglobin A1C.',
          explanation:
            'A1C evaluates long-term glycemic control and has no role in monitoring heparin effect.',
        },
      ],
      closestDistractor:
        'B. Both heparin and warfarin are anticoagulants, but they are monitored differently.',
      nclexKeysReasoning:
        'Classic pairing:\n\nHeparin → aPTT.\n\nWarfarin → PT/INR.',
    }),
  },

  // ── Q12 — Adult Health / Diabetes Mellitus — Fasting glucose ──────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which fasting blood glucose value is within the generally accepted normal range for an adult without diabetes?',
    options: [
      '42 mg/dL.',
      '92 mg/dL.',
      '142 mg/dL.',
      '208 mg/dL.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'A commonly used normal fasting plasma glucose range is approximately 70–99 mg/dL.\n\nValues below this may indicate hypoglycemia, while persistently elevated fasting glucose requires further evaluation for impaired fasting glucose or diabetes.',
      correctLetter: 'B',
      correctOptionText: '92 mg/dL.',
      correctExplanation:
        'This falls within the generally accepted normal fasting range.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '42 mg/dL.',
          explanation:
            'This is significant hypoglycemia and can cause sweating, tremors, confusion, seizures, and loss of consciousness.',
        },
        {
          letter: 'C',
          text: '142 mg/dL.',
          explanation:
            'This is above the normal fasting range and, if confirmed appropriately, may be consistent with diabetes.',
        },
        {
          letter: 'D',
          text: '208 mg/dL.',
          explanation:
            'This is markedly elevated for a fasting glucose.',
        },
      ],
      closestDistractor:
        'None. Only 92 mg/dL falls within the expected fasting range.',
      nclexKeysReasoning:
        'Fasting glucose to remember:\n\n70–99 mg/dL = generally normal.',
    }),
  },

  // ── Q13 — Adult Health / Diabetes Mellitus — A1C ──────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN reinforces teaching about hemoglobin A1C testing. Which statement by the client demonstrates correct understanding?',
    options: [
      '“It tells me what my blood glucose was at breakfast today.”',
      '“It estimates my average glucose control over approximately the previous 2 to 3 months.”',
      '“It measures how much insulin my pancreas produced this morning.”',
      '“It is mainly used to determine my potassium level.”',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Hemoglobin A1C reflects the proportion of hemoglobin molecules that have glucose attached.\n\nBecause red blood cells circulate for approximately 120 days, A1C provides an estimate of average glycemic exposure over the preceding several months, with greater weighting toward recent weeks.',
      correctLetter: 'B',
      correctOptionText:
        '“It estimates my average glucose control over approximately the previous 2 to 3 months.”',
      correctExplanation:
        'This accurately describes the purpose of A1C testing.\n\nIt is useful for assessing longer-term glycemic management rather than a single glucose measurement.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '“It tells me what my blood glucose was at breakfast today.”',
          explanation:
            'A point-of-care or serum blood glucose provides current glucose information.\n\nA1C is not a moment-to-moment glucose test.',
        },
        {
          letter: 'C',
          text: '“It measures how much insulin my pancreas produced this morning.”',
          explanation:
            'A1C does not directly measure pancreatic insulin secretion.',
        },
        {
          letter: 'D',
          text: '“It is mainly used to determine my potassium level.”',
          explanation:
            'Potassium is measured separately as an electrolyte.',
        },
      ],
      closestDistractor:
        'A. Both tests relate to glucose, but they measure very different time periods.',
      nclexKeysReasoning:
        'Think:\n\nFinger-stick glucose = now.\n\nA1C = months.',
    }),
  },

  // ── Q14 — Adult Health / Respiratory/ABG — Resp acidosis ─────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews the following arterial blood gas results:\n\npH 7.28\nPaCO₂ 58 mmHg\nHCO₃⁻ 25 mEq/L\n\nWhich interpretation is most appropriate?',
    options: [
      'Uncompensated respiratory acidosis.',
      'Uncompensated respiratory alkalosis.',
      'Uncompensated metabolic acidosis.',
      'Uncompensated metabolic alkalosis.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Normal ABG values commonly used for NCLEX are:\n\npH: 7.35–7.45\n\nPaCO₂: 35–45 mmHg\n\nHCO₃⁻: 22–26 mEq/L\n\nThe pH determines whether the blood is acidotic or alkalotic.\n\nPaCO₂ represents the respiratory component.\n\nHCO₃⁻ represents the metabolic component.',
      correctLetter: 'A',
      correctOptionText: 'Uncompensated respiratory acidosis.',
      correctExplanation:
        'The pH of 7.28 indicates acidosis.\n\nThe PaCO₂ of 58 mmHg is elevated, which causes respiratory acidosis.\n\nThe HCO₃⁻ of 25 mEq/L remains within the normal range, indicating that metabolic compensation has not occurred significantly.\n\nTherefore:\n\nLow pH + high CO₂ + normal HCO₃⁻ = uncompensated respiratory acidosis.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Uncompensated respiratory alkalosis.',
          explanation:
            'Respiratory alkalosis would involve a low PaCO₂ and elevated pH.',
        },
        {
          letter: 'C',
          text: 'Uncompensated metabolic acidosis.',
          explanation:
            'Metabolic acidosis would involve a decreased HCO₃⁻.',
        },
        {
          letter: 'D',
          text: 'Uncompensated metabolic alkalosis.',
          explanation:
            'Metabolic alkalosis would involve an elevated HCO₃⁻ and elevated pH.',
        },
      ],
      closestDistractor:
        'C. Both respiratory and metabolic disorders can cause acidemia, but the abnormal component here is PaCO₂.',
      nclexKeysReasoning:
        'ABG in three steps:\n\n1. pH 7.28 = acid.\n\n2. CO₂ 58 = acid direction.\n\n3. HCO₃⁻ 25 = normal.\n\nAnswer = uncompensated respiratory acidosis.',
    }),
  },

  // ── Q15 — Adult Health / Respiratory/ABG — Normal pH ─────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which arterial blood gas value represents a normal arterial pH?',
    options: [
      '7.20.',
      '7.30.',
      '7.40.',
      '7.55.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Normal arterial pH is approximately 7.35–7.45.\n\nValues below 7.35 indicate acidemia.\n\nValues above 7.45 indicate alkalemia.',
      correctLetter: 'C',
      correctOptionText: '7.40.',
      correctExplanation:
        'This falls directly within the expected arterial pH range.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '7.20.',
          explanation:
            'This represents significant acidemia.',
        },
        {
          letter: 'B',
          text: '7.30.',
          explanation:
            'This is acidemic.',
        },
        {
          letter: 'D',
          text: '7.55.',
          explanation:
            'This represents significant alkalemia.',
        },
      ],
      closestDistractor:
        'B. It is closest numerically to the normal range but is still below 7.35.',
      nclexKeysReasoning:
        'Remember:\n\n7.35–7.45.\n\nLower = acid.\n\nHigher = alkaline.',
    }),
  },

  // ── Q16 — Adult Health / Infection — WBC range ───────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which WBC value falls within the commonly accepted adult reference range?',
    options: [
      '1,500/mm³.',
      '4,000–11,000/mm³.',
      '18,000–25,000/mm³.',
      '30,000–40,000/mm³.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'A commonly used adult white blood cell reference range is approximately 4,000–11,000/mm³.\n\nThe exact range may vary among laboratories.',
      correctLetter: 'B',
      correctOptionText: '4,000–11,000/mm³.',
      correctExplanation:
        'This is the commonly taught adult NCLEX reference range.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '1,500/mm³.',
          explanation:
            'This represents marked leukopenia and increases infection risk.',
        },
        {
          letter: 'C',
          text: '18,000–25,000/mm³.',
          explanation:
            'This represents substantial leukocytosis and may occur with infection, inflammation, stress, corticosteroid therapy, or other conditions.',
        },
        {
          letter: 'D',
          text: '30,000–40,000/mm³.',
          explanation:
            'This is markedly elevated and requires clinical evaluation.',
        },
      ],
      closestDistractor:
        'None.',
      nclexKeysReasoning:
        'Basic WBC value:\n\n4,000–11,000/mm³.\n\nBut always remember: ANC is more useful than total WBC when evaluating severe neutropenia.',
    }),
  },

  // ── Q17 — Oncology / Hematologic Complications — ANC fever ────────
  {
    category: 'Adult Health',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for a client receiving chemotherapy. Which finding requires priority action?',
    options: [
      'ANC 2,500/mm³ with fatigue.',
      'ANC 1,800/mm³ with mild nausea.',
      'ANC 900/mm³ without fever.',
      'ANC 400/mm³ with an oral temperature of 38.3°C (100.9°F).',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'The absolute neutrophil count estimates the client\'s ability to defend against bacterial and fungal infection.\n\nAn ANC below approximately 500/mm³ represents severe neutropenia.\n\nFever in a severely neutropenic client is an emergency because serious infection can progress rapidly with few local inflammatory signs.',
      correctLetter: 'D',
      correctOptionText: 'ANC 400/mm³ with an oral temperature of 38.3°C (100.9°F).',
      correctExplanation:
        'The client has severe neutropenia plus fever.\n\nThis combination is concerning for febrile neutropenia and potentially life-threatening infection.\n\nThe nurse should promptly assess the client and immediately report the finding.\n\nCultures and rapid antimicrobial therapy may be anticipated according to protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'ANC 2,500/mm³ with fatigue.',
          explanation:
            'This does not indicate neutropenia.',
        },
        {
          letter: 'B',
          text: 'ANC 1,800/mm³ with mild nausea.',
          explanation:
            'This is generally adequate and does not suggest severe infection risk.',
        },
        {
          letter: 'C',
          text: 'ANC 900/mm³ without fever.',
          explanation:
            'This represents clinically important neutropenia and requires infection precautions and close monitoring.\n\nHowever, the absence of fever makes it less urgent than option D.',
        },
      ],
      closestDistractor:
        'C. ANC 900 is concerning, but ANC 400 + fever represents the true emergency.',
      nclexKeysReasoning:
        'ANC shortcut:\n\n<500 = severe neutropenia.\n\nThen add fever → act immediately.',
    }),
  },

  // ── Q18 — Adult Health / Liver Disorders — Albumin ────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'medium',
    questionText:
      'A client with advanced cirrhosis has generalized edema and ascites. Which laboratory finding contributes to the development of these manifestations?',
    options: [
      'Albumin 2.1 g/dL.',
      'Sodium 140 mEq/L.',
      'Potassium 4.0 mEq/L.',
      'Glucose 96 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Normal serum albumin is approximately 3.5–5.0 g/dL.\n\nAlbumin is a major contributor to plasma oncotic pressure.\n\nWhen albumin falls substantially, fluid is less effectively retained within the vascular compartment and moves into interstitial and third spaces.',
      correctLetter: 'A',
      correctOptionText: 'Albumin 2.1 g/dL.',
      correctExplanation:
        'This is markedly low.\n\nIn advanced cirrhosis, impaired hepatic albumin synthesis contributes to reduced oncotic pressure.\n\nFluid then shifts into tissues and the peritoneal cavity, contributing to peripheral edema and ascites.\n\nPortal hypertension and sodium/water retention also contribute to ascites.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 140 mEq/L.',
          explanation:
            'This is a normal sodium level.',
        },
        {
          letter: 'C',
          text: 'Potassium 4.0 mEq/L.',
          explanation:
            'This is within the expected range.',
        },
        {
          letter: 'D',
          text: 'Glucose 96 mg/dL.',
          explanation:
            'This is a normal glucose value and does not explain the edema.',
        },
      ],
      closestDistractor:
        'None. Low albumin is the key laboratory finding associated with reduced oncotic pressure.',
      nclexKeysReasoning:
        'Remember:\n\nAlbumin holds water inside blood vessels.\n\nAlbumin falls → oncotic pressure falls → fluid moves out → edema/ascites.',
    }),
  },

  // ── Q19 — Adult Health / Endocrine — Hypothyroid labs ────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client has primary hypothyroidism. Which laboratory pattern should the LPN/LVN expect?',
    options: [
      'Increased TSH and decreased free T4.',
      'Decreased TSH and increased free T4.',
      'Increased TSH and increased free T4.',
      'Normal TSH with markedly increased free T4.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'In primary hypothyroidism, the thyroid gland fails to produce adequate thyroid hormone.\n\nLow circulating free T4 removes negative feedback on the pituitary gland, causing the pituitary to release more thyroid-stimulating hormone.',
      correctLetter: 'A',
      correctOptionText: 'Increased TSH and decreased free T4.',
      correctExplanation:
        'This is the classic laboratory pattern of primary hypothyroidism.\n\nThe thyroid gland is underactive, so free T4 is low.\n\nThe pituitary responds by increasing TSH in an attempt to stimulate the thyroid.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Decreased TSH and increased free T4.',
          explanation:
            'This pattern is consistent with primary hyperthyroidism.',
        },
        {
          letter: 'C',
          text: 'Increased TSH and increased free T4.',
          explanation:
            'This is not the usual pattern of primary hypothyroidism and would require investigation for other causes.',
        },
        {
          letter: 'D',
          text: 'Normal TSH with markedly increased free T4.',
          explanation:
            'This is inconsistent with primary hypothyroidism.',
        },
      ],
      closestDistractor:
        'B. It represents the opposite thyroid state.',
      nclexKeysReasoning:
        'Primary thyroid disorder:\n\nLook at what the thyroid is producing, then see how the pituitary reacts.\n\nPrimary hypothyroidism: T4 down → TSH up.',
    }),
  },

  // ── Q20 — Pharmacology / Cardiovascular — Digoxin toxicity ───────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN prepares to administer digoxin to a client with heart failure. The client reports nausea and seeing yellow-green halos. The apical pulse is 52/min. Which action is most appropriate?',
    options: [
      'Administer the medication because the symptoms are expected therapeutic effects.',
      'Hold the medication and promptly report the findings according to facility protocol.',
      'Administer the medication with food and reassess in 1 hour.',
      'Give the medication and encourage additional oral fluids.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Digoxin toxicity may cause gastrointestinal, neurological, visual, and cardiac manifestations.\n\nImportant findings include:\n\nAnorexia.\n\nNausea and vomiting.\n\nWeakness.\n\nConfusion.\n\nVisual disturbances such as blurred or yellow-green vision.\n\nBradycardia.\n\nVarious cardiac dysrhythmias.',
      correctLetter: 'B',
      correctOptionText:
        'Hold the medication and promptly report the findings according to facility protocol.',
      correctExplanation:
        'This client has several findings consistent with digoxin toxicity:\n\nNausea.\n\nYellow-green visual halos.\n\nApical pulse of 52/min.\n\nAdministering another dose could worsen bradycardia and cardiac conduction abnormalities.\n\nThe LPN/LVN should hold digoxin according to prescribed parameters and report the findings.\n\nA serum digoxin level, potassium level, renal function, and ECG may be evaluated depending on the clinical situation.\n\nHypokalemia can increase susceptibility to digoxin toxicity because potassium and digoxin compete for binding at the sodium-potassium ATPase pump.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Administer the medication because the symptoms are expected therapeutic effects.',
          explanation:
            'These are not desired therapeutic effects. They are concerning for toxicity.',
        },
        {
          letter: 'C',
          text: 'Administer the medication with food and reassess in 1 hour.',
          explanation:
            'Food may reduce some gastrointestinal irritation, but it does not correct suspected digoxin toxicity or bradycardia.',
        },
        {
          letter: 'D',
          text: 'Give the medication and encourage additional oral fluids.',
          explanation:
            'Increasing oral fluids does not make administration safe when toxicity is suspected.',
        },
      ],
      closestDistractor:
        'C. Nausea alone could possibly be mistaken for simple GI intolerance, but the combination of nausea, visual changes, and bradycardia makes toxicity much more likely.',
      nclexKeysReasoning:
        'Digoxin question?\n\nAlways connect:\n\nApical pulse + GI symptoms + vision changes + potassium/renal status.\n\nPulse 52 + nausea + yellow-green halos = hold digoxin and report.',
    }),
  },

  // ════════════════════════════════════════════════════════════════════
  // BATCH 2: Q21-Q40
  // ════════════════════════════════════════════════════════════════════

  // ── Q21 — Adult Health / Renal — Creatinine + oliguria ───────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews laboratory results for four clients with kidney disorders. Which result requires priority follow-up?',
    options: [
      'BUN 24 mg/dL in a client who has been mildly dehydrated.',
      'Creatinine 1.1 mg/dL in a client with hypertension.',
      'Creatinine 4.8 mg/dL in a client whose urine output has fallen to 20 mL/hr.',
      'BUN 18 mg/dL in a client receiving maintenance IV fluids.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Serum creatinine is a key indicator of renal filtration.\n\nA markedly elevated creatinine combined with oliguria suggests significant impairment in kidney function and possible acute kidney injury.\n\nUrine output below approximately 0.5 mL/kg/hr or markedly reduced hourly output requires prompt assessment because it may reflect decreased renal perfusion or worsening renal failure.',
      correctLetter: 'C',
      correctOptionText:
        'Creatinine 4.8 mg/dL in a client whose urine output has fallen to 20 mL/hr.',
      correctExplanation:
        'The laboratory abnormality is accompanied by objective evidence of reduced kidney function.\n\nThe client is not merely showing an elevated creatinine; the kidneys are also producing very little urine.\n\nThe LPN/LVN should assess fluid status, blood pressure, intake and output, medications, potassium, and other renal-related laboratory findings and promptly report the change.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'BUN 24 mg/dL in a client who has been mildly dehydrated.',
          explanation:
            'BUN can rise mildly with dehydration because reduced renal perfusion increases urea reabsorption.\n\nThis warrants hydration assessment but is less urgent.',
        },
        {
          letter: 'B',
          text: 'Creatinine 1.1 mg/dL in a client with hypertension.',
          explanation:
            'This is within or near the expected adult reference range for many laboratories.',
        },
        {
          letter: 'D',
          text: 'BUN 18 mg/dL in a client receiving maintenance IV fluids.',
          explanation:
            'This is within a commonly accepted reference range.',
        },
      ],
      closestDistractor:
        'A. BUN 24 mg/dL is mildly elevated, but BUN is influenced by hydration, diet, bleeding, and catabolism.\n\nThe combination of markedly elevated creatinine and oliguria is much more concerning.',
      nclexKeysReasoning:
        'Renal questions:\n\nLook at more than one value.\n\nCreatinine high + urine output low = kidney function is failing.',
    }),
  },

  // ── Q22 — Adult Health / Renal — eGFR ─────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which laboratory value is most useful for estimating overall kidney filtration when interpreted with the client\'s age, sex, and creatinine?',
    options: [
      'Estimated glomerular filtration rate.',
      'Hemoglobin A1C.',
      'INR.',
      'BNP.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Estimated glomerular filtration rate, or eGFR, is used to estimate kidney filtration.\n\nIt is derived largely from serum creatinine and demographic variables and helps classify the severity of chronic kidney disease.',
      correctLetter: 'A',
      correctOptionText: 'Estimated glomerular filtration rate.',
      correctExplanation:
        'eGFR provides a more direct estimate of kidney filtration than serum creatinine alone.\n\nA persistently reduced eGFR may indicate chronic kidney disease when interpreted with clinical context and other kidney findings.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Hemoglobin A1C.',
          explanation:
            'A1C reflects average glucose control over several months.',
        },
        {
          letter: 'C',
          text: 'INR.',
          explanation:
            'INR evaluates anticoagulation and coagulation status.',
        },
        {
          letter: 'D',
          text: 'BNP.',
          explanation:
            'BNP is associated with ventricular wall stretch and heart failure.',
        },
      ],
      closestDistractor:
        'None. eGFR is the value designed specifically to estimate kidney filtration.',
      nclexKeysReasoning:
        'Creatinine tells you about renal function.\n\neGFR helps quantify how well the kidneys are filtering.',
    }),
  },

  // ── Q23 — Adult Health / Liver Disorders — INR ────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory results for a client with advanced liver disease. Which finding requires the greatest concern?',
    options: [
      'AST 68 units/L.',
      'ALT 72 units/L.',
      'INR 2.2 in a client who is not receiving anticoagulant therapy.',
      'Albumin 3.3 g/dL.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'The liver synthesizes many clotting factors.\n\nIn advanced hepatic dysfunction, impaired clotting-factor production can prolong PT and INR and increase bleeding risk.\n\nA prolonged INR in a client who is not receiving warfarin may indicate significantly impaired hepatic synthetic function.',
      correctLetter: 'C',
      correctOptionText:
        'INR 2.2 in a client who is not receiving anticoagulant therapy.',
      correctExplanation:
        'This is significantly prolonged.\n\nUnlike mild transaminase elevation, a markedly prolonged INR indicates impaired ability of the liver to produce essential clotting proteins.\n\nThe client is at increased risk for bleeding and requires prompt clinical evaluation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'AST 68 units/L.',
          explanation:
            'This indicates hepatocellular injury but is not by itself evidence of severe loss of liver function.',
        },
        {
          letter: 'B',
          text: 'ALT 72 units/L.',
          explanation:
            'This also indicates hepatocellular injury but is less immediately concerning than impaired coagulation.',
        },
        {
          letter: 'D',
          text: 'Albumin 3.3 g/dL.',
          explanation:
            'This is mildly decreased and may reflect impaired hepatic synthesis or nutritional problems.\n\nIt is clinically relevant but less urgent than significantly prolonged INR.',
        },
      ],
      closestDistractor:
        'D. Albumin also reflects hepatic synthetic function.\n\nHowever, albumin changes relatively slowly, whereas a prolonged INR may reveal more immediate loss of clotting-factor synthesis.',
      nclexKeysReasoning:
        'Liver enzymes tell you injury.\n\nINR and albumin tell you more about function.\n\nA high INR without anticoagulants means bleeding risk.',
    }),
  },

  // ── Q24 — Adult Health / Liver Disorders — Ammonia ────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'A client with cirrhosis becomes increasingly confused and develops asterixis. Which laboratory result would most strongly support hepatic encephalopathy?',
    options: [
      'Elevated serum ammonia.',
      'Low LDL cholesterol.',
      'Elevated calcium.',
      'Low platelet count.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'In severe liver dysfunction, ammonia and other neurotoxins may accumulate because the liver cannot adequately metabolize them.\n\nThis contributes to hepatic encephalopathy.\n\nFindings can include confusion, altered level of consciousness, personality changes, asterixis, and coma.',
      correctLetter: 'A',
      correctOptionText: 'Elevated serum ammonia.',
      correctExplanation:
        'The clinical findings are highly consistent with hepatic encephalopathy.\n\nElevated ammonia supports the diagnosis, although severity of symptoms does not always perfectly correlate with the ammonia number.\n\nThe client requires neurological assessment and treatment aimed at reducing toxin absorption and correcting precipitating causes.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Low LDL cholesterol.',
          explanation:
            'This does not explain the acute neurological changes.',
        },
        {
          letter: 'C',
          text: 'Elevated calcium.',
          explanation:
            'Hypercalcemia can cause confusion, but it does not specifically support hepatic encephalopathy.',
        },
        {
          letter: 'D',
          text: 'Low platelet count.',
          explanation:
            'Thrombocytopenia may occur with cirrhosis, especially with portal hypertension and splenic sequestration, but does not directly explain asterixis.',
        },
      ],
      closestDistractor:
        'C. Hypercalcemia can cause neurological symptoms, but the liver disease plus asterixis strongly points toward ammonia-related encephalopathy.',
      nclexKeysReasoning:
        'Cirrhosis + confusion + asterixis = think ammonia.',
    }),
  },

  // ── Q25 — Adult Health / Cardiovascular — LDL ─────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which lipid result represents the greatest long-term cardiovascular risk when considered independently?',
    options: [
      'LDL 190 mg/dL.',
      'HDL 68 mg/dL.',
      'Triglycerides 120 mg/dL.',
      'Total cholesterol 165 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Low-density lipoprotein cholesterol contributes to atherosclerotic plaque formation.\n\nA markedly elevated LDL is associated with increased risk for coronary artery disease, stroke, and peripheral arterial disease.',
      correctLetter: 'A',
      correctOptionText: 'LDL 190 mg/dL.',
      correctExplanation:
        'This is markedly elevated and is an important cardiovascular risk finding.\n\nThe client requires risk assessment and likely intervention according to current treatment guidelines and individual clinical factors.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'HDL 68 mg/dL.',
          explanation:
            'Higher HDL levels are generally considered favorable in cardiovascular risk assessment.',
        },
        {
          letter: 'C',
          text: 'Triglycerides 120 mg/dL.',
          explanation:
            'This falls within a generally accepted normal range.',
        },
        {
          letter: 'D',
          text: 'Total cholesterol 165 mg/dL.',
          explanation:
            'This is generally within a desirable range.',
        },
      ],
      closestDistractor:
        'None. LDL 190 mg/dL is clearly the most concerning value.',
      nclexKeysReasoning:
        'Think:\n\nLDL = “bad” cholesterol.\n\nHigher LDL means greater atherosclerotic risk.',
    }),
  },

  // ── Q26 — Adult Health / Hematology — Hematocrit ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews a complete blood count. Which hematocrit result is most concerning when accompanied by hypotension and active gastrointestinal bleeding?',
    options: [
      'Hematocrit 41%.',
      'Hematocrit 36%.',
      'Hematocrit 24%.',
      'Hematocrit 47%.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Hematocrit reflects the proportion of blood volume occupied by red blood cells.\n\nA low hematocrit can indicate anemia or blood loss.\n\nThe significance increases substantially when the client also demonstrates active bleeding and hemodynamic instability.',
      correctLetter: 'C',
      correctOptionText: 'Hematocrit 24%.',
      correctExplanation:
        'This is markedly decreased for most adults.\n\nCombined with active GI bleeding and hypotension, it suggests clinically significant blood loss and impaired oxygen-carrying capacity.\n\nThe client requires prompt assessment and escalation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Hematocrit 41%.',
          explanation:
            'This falls within a typical adult range.',
        },
        {
          letter: 'B',
          text: 'Hematocrit 36%.',
          explanation:
            'This may be mildly low depending on the client but is far less concerning.',
        },
        {
          letter: 'D',
          text: 'Hematocrit 47%.',
          explanation:
            'This is within or near normal for many adults.',
        },
      ],
      closestDistractor:
        'B. It may be mildly low, but 24% with active bleeding is much more clinically significant.',
      nclexKeysReasoning:
        'Low hematocrit becomes especially dangerous when paired with:\n\nActive bleeding + hypotension + symptoms.',
    }),
  },

  // ── Q27 — Adult Health / Hematology — Microcytic anemia ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A client has the following laboratory results:\n\nHemoglobin 8.2 g/dL\nMCV 68 fL\nFerritin markedly decreased\n\nWhich condition is most consistent with these findings?',
    options: [
      'Iron-deficiency anemia.',
      'Vitamin B12 deficiency.',
      'Polycythemia vera.',
      'Acute hemolysis.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Mean corpuscular volume describes the average size of red blood cells.\n\nA low MCV indicates microcytosis.\n\nIron deficiency typically produces microcytic, hypochromic anemia and is associated with reduced iron stores, reflected by low ferritin.',
      correctLetter: 'A',
      correctOptionText: 'Iron-deficiency anemia.',
      correctExplanation:
        'The low hemoglobin confirms anemia.\n\nThe MCV of 68 fL indicates microcytic red blood cells.\n\nThe markedly decreased ferritin indicates depleted iron stores.\n\nTogether, these findings strongly support iron-deficiency anemia.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Vitamin B12 deficiency.',
          explanation:
            'B12 deficiency generally causes macrocytic anemia with elevated MCV.',
        },
        {
          letter: 'C',
          text: 'Polycythemia vera.',
          explanation:
            'This disorder usually causes increased red blood cell mass and elevated hemoglobin or hematocrit.',
        },
        {
          letter: 'D',
          text: 'Acute hemolysis.',
          explanation:
            'Hemolytic anemia may produce increased bilirubin and reticulocytosis rather than a classic low-ferritin microcytic picture.',
        },
      ],
      closestDistractor:
        'None. Low MCV plus low ferritin strongly points to iron deficiency.',
      nclexKeysReasoning:
        'Microcytic = think iron.\n\nMacrocytic = think B12/folate.',
    }),
  },

  // ── Q28 — Adult Health / Hematology — Ferritin ───────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which laboratory value is most useful for evaluating iron stores in a client suspected of having iron-deficiency anemia?',
    options: [
      'Ferritin.',
      'Troponin.',
      'BNP.',
      'Amylase.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Ferritin reflects stored iron in the body.\n\nLow ferritin is strongly associated with depleted iron stores and is commonly used to support the diagnosis of iron-deficiency anemia.',
      correctLetter: 'A',
      correctOptionText: 'Ferritin.',
      correctExplanation:
        'A low ferritin level is a strong indicator of reduced iron stores.\n\nIt is especially helpful when interpreted together with hemoglobin, MCV, serum iron, and total iron-binding capacity.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Troponin.',
          explanation:
            'Troponin evaluates myocardial injury.',
        },
        {
          letter: 'C',
          text: 'BNP.',
          explanation:
            'BNP supports assessment of heart failure.',
        },
        {
          letter: 'D',
          text: 'Amylase.',
          explanation:
            'Amylase is associated primarily with pancreatic and salivary disorders.',
        },
      ],
      closestDistractor:
        'None.',
      nclexKeysReasoning:
        'Ferritin = storage form of iron.\n\nLow ferritin = iron stores depleted.',
    }),
  },

  // ── Q29 — Adult Health / Endocrine — Hyperthyroid labs ───────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A client has the following thyroid studies:\n\nTSH 0.01 mIU/L\nFree T4 elevated\n\nWhich interpretation is most consistent with these findings?',
    options: [
      'Primary hyperthyroidism.',
      'Primary hypothyroidism.',
      'Euthyroid state.',
      'Hypoparathyroidism.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'In primary hyperthyroidism, the thyroid gland produces excessive thyroid hormone.\n\nThe elevated circulating free T4 suppresses pituitary TSH production through negative feedback.',
      correctLetter: 'A',
      correctOptionText: 'Primary hyperthyroidism.',
      correctExplanation:
        'The free T4 is elevated.\n\nThe TSH is markedly suppressed.\n\nThis is the classic laboratory pattern for primary hyperthyroidism.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Primary hypothyroidism.',
          explanation:
            'Primary hypothyroidism generally produces low free T4 with elevated TSH.',
        },
        {
          letter: 'C',
          text: 'Euthyroid state.',
          explanation:
            'The values are clearly abnormal.',
        },
        {
          letter: 'D',
          text: 'Hypoparathyroidism.',
          explanation:
            'Parathyroid disease is assessed through calcium, phosphorus, and PTH rather than TSH and free T4.',
        },
      ],
      closestDistractor:
        'B. It is the opposite thyroid pattern.',
      nclexKeysReasoning:
        'Primary hyperthyroidism:\n\nT4 up → TSH down.\n\nPrimary hypothyroidism:\n\nT4 down → TSH up.',
    }),
  },

  // ── Q30 — Adult Health / Endocrine — Addisonian crisis ───────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client with suspected adrenal insufficiency has the following findings:\n\nSodium 126 mEq/L\nPotassium 5.9 mEq/L\nGlucose 58 mg/dL\nBlood pressure 84/50 mmHg\n\nWhich condition is most consistent with this pattern?',
    options: [
      'Addisonian crisis.',
      'Cushing syndrome.',
      'SIADH without adrenal involvement.',
      'Hyperparathyroidism.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Adrenal insufficiency can produce deficient cortisol and aldosterone.\n\nAldosterone deficiency causes sodium loss and potassium retention.\n\nCortisol deficiency can contribute to hypoglycemia and inability to maintain vascular tone.\n\nDuring adrenal crisis, severe hypotension and shock may occur.',
      correctLetter: 'A',
      correctOptionText: 'Addisonian crisis.',
      correctExplanation:
        'The pattern strongly supports acute adrenal insufficiency:\n\nLow sodium.\n\nHigh potassium.\n\nLow glucose.\n\nSevere hypotension.\n\nThis client is at risk for circulatory collapse and requires immediate treatment.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Cushing syndrome.',
          explanation:
            'Cortisol excess commonly causes hyperglycemia, sodium retention, and sometimes hypokalemia.',
        },
        {
          letter: 'C',
          text: 'SIADH without adrenal involvement.',
          explanation:
            'SIADH can cause hyponatremia, but hyperkalemia, hypoglycemia, and profound hypotension are not characteristic of uncomplicated SIADH.',
        },
        {
          letter: 'D',
          text: 'Hyperparathyroidism.',
          explanation:
            'This primarily affects calcium and phosphorus regulation.',
        },
      ],
      closestDistractor:
        'C. Hyponatremia is common to both, but the potassium, glucose, and blood-pressure abnormalities strongly support adrenal crisis.',
      nclexKeysReasoning:
        'Addison = not enough adrenal hormones.\n\nThink:\n\nNa down.\n\nK up.\n\nGlucose down.\n\nBP down.',
    }),
  },

  // ── Q31 — Adult Health / Endocrine — SIADH ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'Which laboratory pattern is most consistent with syndrome of inappropriate antidiuretic hormone secretion?',
    options: [
      'Sodium 120 mEq/L with low serum osmolality and concentrated urine.',
      'Sodium 154 mEq/L with high serum osmolality and very dilute urine.',
      'Potassium 6.4 mEq/L with peaked T waves.',
      'Calcium 12.1 mg/dL with constipation.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'SIADH causes excessive water retention.\n\nThe retained water dilutes serum sodium and lowers serum osmolality.\n\nAt the same time, urine remains inappropriately concentrated because ADH continues to promote water reabsorption.',
      correctLetter: 'A',
      correctOptionText:
        'Sodium 120 mEq/L with low serum osmolality and concentrated urine.',
      correctExplanation:
        'This is the classic SIADH pattern.\n\nThe client retains free water, leading to dilutional hyponatremia.\n\nSevere hyponatremia can cause confusion, seizures, and cerebral edema.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 154 mEq/L with high serum osmolality and very dilute urine.',
          explanation:
            'This pattern is much more consistent with diabetes insipidus.',
        },
        {
          letter: 'C',
          text: 'Potassium 6.4 mEq/L with peaked T waves.',
          explanation:
            'This reflects potassium dysregulation rather than SIADH.',
        },
        {
          letter: 'D',
          text: 'Calcium 12.1 mg/dL with constipation.',
          explanation:
            'This is not characteristic of SIADH.',
        },
      ],
      closestDistractor:
        'B. Both SIADH and DI involve ADH, but they are opposites.',
      nclexKeysReasoning:
        'SIADH = too much water retained.\n\nSerum gets diluted. Urine stays concentrated.\n\nDI = too much water lost.\n\nSerum concentrates. Urine becomes dilute.',
    }),
  },

  // ── Q32 — Adult Health / Endocrine — DI ───────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'Which laboratory pattern is most consistent with diabetes insipidus?',
    options: [
      'Sodium 152 mEq/L, high serum osmolality, urine specific gravity 1.002.',
      'Sodium 122 mEq/L, low serum osmolality, urine specific gravity 1.030.',
      'Sodium 138 mEq/L, potassium 4.1 mEq/L, urine specific gravity 1.018.',
      'Calcium 7.0 mg/dL with positive Trousseau sign.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Diabetes insipidus causes excessive loss of free water because of deficient ADH action.\n\nAs water is lost, serum sodium and osmolality rise.\n\nUrine becomes abnormally dilute.',
      correctLetter: 'A',
      correctOptionText:
        'Sodium 152 mEq/L, high serum osmolality, urine specific gravity 1.002.',
      correctExplanation:
        'A urine specific gravity of 1.002 indicates highly dilute urine.\n\nThe high sodium and serum osmolality demonstrate the effects of excessive water loss.\n\nThis is highly consistent with diabetes insipidus.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 122 mEq/L, low serum osmolality, urine specific gravity 1.030.',
          explanation:
            'This is more consistent with SIADH.',
        },
        {
          letter: 'C',
          text: 'Sodium 138 mEq/L, potassium 4.1 mEq/L, urine specific gravity 1.018.',
          explanation:
            'These findings do not suggest DI.',
        },
        {
          letter: 'D',
          text: 'Calcium 7.0 mg/dL with positive Trousseau sign.',
          explanation:
            'This relates to calcium regulation, not ADH function.',
        },
      ],
      closestDistractor:
        'B. Again, SIADH and DI are often tested together because their laboratory patterns are opposite.',
      nclexKeysReasoning:
        'DI:\n\nDry serum, dilute urine.\n\nSodium up.\n\nSerum osmolality up.\n\nUrine specific gravity down.',
    }),
  },

  // ── Q33 — Adult Health / Respiratory/ABG — Resp alkalosis ────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews the following ABG results:\n\npH 7.50\nPaCO₂ 30 mmHg\nHCO₃⁻ 24 mEq/L\n\nWhich interpretation is correct?',
    options: [
      'Uncompensated respiratory alkalosis.',
      'Uncompensated respiratory acidosis.',
      'Uncompensated metabolic alkalosis.',
      'Compensated metabolic acidosis.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Normal ABG ranges commonly used are:\n\npH 7.35–7.45\n\nPaCO₂ 35–45 mmHg\n\nHCO₃⁻ 22–26 mEq/L\n\nA high pH with low PaCO₂ indicates respiratory alkalosis.',
      correctLetter: 'A',
      correctOptionText: 'Uncompensated respiratory alkalosis.',
      correctExplanation:
        'The pH is elevated at 7.50.\n\nThe PaCO₂ is low at 30 mmHg, which moves the pH toward alkalosis.\n\nThe bicarbonate remains normal, indicating no significant metabolic compensation.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Uncompensated respiratory acidosis.',
          explanation:
            'Respiratory acidosis requires elevated PaCO₂ and decreased pH.',
        },
        {
          letter: 'C',
          text: 'Uncompensated metabolic alkalosis.',
          explanation:
            'Metabolic alkalosis requires elevated bicarbonate.',
        },
        {
          letter: 'D',
          text: 'Compensated metabolic acidosis.',
          explanation:
            'The pH would be low or normalized with a decreased bicarbonate.',
        },
      ],
      closestDistractor:
        'C. Both cause alkalemia, but the abnormal value here is PaCO₂, not bicarbonate.',
      nclexKeysReasoning:
        'High pH = alkalosis.\n\nCO₂ low = respiratory cause.\n\nHCO₃⁻ normal = uncompensated.',
    }),
  },

  // ── Q34 — Adult Health / Respiratory/ABG — Metabolic acidosis ────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews the following ABG results:\n\npH 7.29\nPaCO₂ 38 mmHg\nHCO₃⁻ 18 mEq/L\n\nWhich interpretation is correct?',
    options: [
      'Uncompensated metabolic acidosis.',
      'Uncompensated respiratory acidosis.',
      'Uncompensated metabolic alkalosis.',
      'Uncompensated respiratory alkalosis.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'A decreased bicarbonate level drives the pH downward and produces metabolic acidosis.\n\nCommon causes include diabetic ketoacidosis, severe diarrhea, renal failure, and lactic acidosis.',
      correctLetter: 'A',
      correctOptionText: 'Uncompensated metabolic acidosis.',
      correctExplanation:
        'The pH is acidic at 7.29.\n\nThe HCO₃⁻ is low at 18 mEq/L and therefore explains the acidosis.\n\nPaCO₂ is within normal range, meaning respiratory compensation has not yet significantly occurred.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Uncompensated respiratory acidosis.',
          explanation:
            'PaCO₂ is not elevated.',
        },
        {
          letter: 'C',
          text: 'Uncompensated metabolic alkalosis.',
          explanation:
            'Bicarbonate is decreased, not increased.',
        },
        {
          letter: 'D',
          text: 'Uncompensated respiratory alkalosis.',
          explanation:
            'PaCO₂ is not low, and the pH is acidic rather than alkaline.',
        },
      ],
      closestDistractor:
        'B. Both produce acidemia, but the abnormal component here is bicarbonate.',
      nclexKeysReasoning:
        'Low pH + low HCO₃⁻ = metabolic acidosis.',
    }),
  },

  // ── Q35 — Adult Health / Respiratory/ABG — Met alkalosis w/ comp ─
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews the following ABG results:\n\npH 7.48\nPaCO₂ 46 mmHg\nHCO₃⁻ 33 mEq/L\n\nWhich interpretation is most appropriate?',
    options: [
      'Metabolic alkalosis with respiratory compensation.',
      'Respiratory alkalosis with metabolic compensation.',
      'Respiratory acidosis without compensation.',
      'Metabolic acidosis with respiratory compensation.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Metabolic alkalosis is characterized by elevated bicarbonate and an alkalemic pH.\n\nRespiratory compensation occurs when ventilation decreases, allowing PaCO₂ to rise and partially oppose the alkalosis.',
      correctLetter: 'A',
      correctOptionText: 'Metabolic alkalosis with respiratory compensation.',
      correctExplanation:
        'The pH remains elevated, so alkalemia is present.\n\nThe bicarbonate is elevated, establishing the metabolic cause.\n\nPaCO₂ is also elevated, showing compensatory hypoventilation.\n\nBecause the pH remains abnormal, compensation is partial rather than complete.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Respiratory alkalosis with metabolic compensation.',
          explanation:
            'Respiratory alkalosis would require low PaCO₂.',
        },
        {
          letter: 'C',
          text: 'Respiratory acidosis without compensation.',
          explanation:
            'The pH would be acidic unless compensation fully corrected it.',
        },
        {
          letter: 'D',
          text: 'Metabolic acidosis with respiratory compensation.',
          explanation:
            'Bicarbonate would be decreased.',
        },
      ],
      closestDistractor:
        'B. The respiratory value is abnormal, but its direction is compensatory rather than causal.',
      nclexKeysReasoning:
        'First identify pH.\n\nThen identify which value matches the pH direction.\n\nThe other abnormal value is compensation.',
    }),
  },

  // ── Q36 — Adult Health / Pancreatic Disorders — Lipase ───────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client has severe epigastric pain radiating to the back with nausea and vomiting. Which laboratory result most strongly supports acute pancreatitis?',
    options: [
      'Lipase markedly elevated.',
      'Troponin elevated.',
      'TSH elevated.',
      'INR decreased.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Lipase is a pancreatic enzyme that rises in acute pancreatic inflammation.\n\nIt is generally more pancreas-specific and remains elevated longer than amylase.',
      correctLetter: 'A',
      correctOptionText: 'Lipase markedly elevated.',
      correctExplanation:
        'The client\'s pain pattern is consistent with acute pancreatitis.\n\nA significantly elevated lipase strongly supports pancreatic inflammation.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Troponin elevated.',
          explanation:
            'This indicates myocardial injury.',
        },
        {
          letter: 'C',
          text: 'TSH elevated.',
          explanation:
            'This supports hypothyroidism in the appropriate clinical context.',
        },
        {
          letter: 'D',
          text: 'INR decreased.',
          explanation:
            'This does not support acute pancreatitis.',
        },
      ],
      closestDistractor:
        'None.',
      nclexKeysReasoning:
        'Severe epigastric pain radiating to the back + lipase up = pancreatitis.',
    }),
  },

  // ── Q37 — Adult Health / Pancreatic Disorders — Amylase ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which pancreatic enzyme may also increase in acute pancreatitis but is less specific than lipase?',
    options: [
      'Amylase.',
      'Troponin.',
      'Creatinine.',
      'Albumin.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Amylase is produced by the pancreas and salivary glands.\n\nIts level can rise in pancreatitis but may also increase in other conditions, making it less pancreas-specific than lipase.',
      correctLetter: 'A',
      correctOptionText: 'Amylase.',
      correctExplanation:
        'Amylase is commonly evaluated when pancreatitis is suspected.\n\nHowever, lipase is generally more specific for pancreatic injury.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Troponin.',
          explanation:
            'This is a cardiac biomarker.',
        },
        {
          letter: 'C',
          text: 'Creatinine.',
          explanation:
            'This reflects kidney function.',
        },
        {
          letter: 'D',
          text: 'Albumin.',
          explanation:
            'This relates to oncotic pressure, nutrition, and hepatic synthetic function.',
        },
      ],
      closestDistractor:
        'None.',
      nclexKeysReasoning:
        'Pancreas:\n\nLipase = more specific.\n\nAmylase = useful but less specific.',
    }),
  },

  // ── Q38 — Adult Health / Infection — Lactate sepsis ──────────────
  {
    category: 'Adult Health',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory results for four clients with possible infection. Which client requires priority assessment?',
    options: [
      'WBC 12,500/mm³ with a temperature of 38.0°C (100.4°F).',
      'WBC 3,800/mm³ in a client receiving chemotherapy who is afebrile.',
      'Lactate 5.2 mmol/L in a client with infection, blood pressure 82/46 mmHg, and increasing confusion.',
      'WBC 14,000/mm³ in a client with uncomplicated pneumonia who is receiving antibiotics.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Serum lactate can rise when tissues are inadequately perfused and shift toward anaerobic metabolism.\n\nIn a client with infection, elevated lactate plus hypotension and altered mental status is highly concerning for sepsis with significant tissue hypoperfusion.',
      correctLetter: 'C',
      correctOptionText:
        'Lactate 5.2 mmol/L in a client with infection, blood pressure 82/46 mmHg, and increasing confusion.',
      correctExplanation:
        'The laboratory result is accompanied by clear evidence of circulatory compromise.\n\nThe client may be developing septic shock.\n\nThe nurse should immediately assess perfusion, oxygenation, urine output, mental status, and hemodynamic stability and promptly escalate care.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'WBC 12,500/mm³ with a temperature of 38.0°C (100.4°F).',
          explanation:
            'This supports infection but does not indicate shock.',
        },
        {
          letter: 'B',
          text: 'WBC 3,800/mm³ in a client receiving chemotherapy who is afebrile.',
          explanation:
            'This requires further evaluation, including ANC, but the client is not described as unstable.',
        },
        {
          letter: 'D',
          text: 'WBC 14,000/mm³ in a client with uncomplicated pneumonia who is receiving antibiotics.',
          explanation:
            'Leukocytosis can persist during active infection.',
        },
      ],
      closestDistractor:
        'B. Chemotherapy-associated leukopenia increases infection risk, but the septic client in C already has evidence of organ hypoperfusion.',
      nclexKeysReasoning:
        'Infection + lactate high + BP low + confusion = perfusion failure.\n\nThink sepsis/shock.',
    }),
  },

  // ── Q39 — Adult Health / Infection — Bands ───────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews a complete blood count differential. Which finding most strongly suggests acute bacterial infection?',
    options: [
      'Neutrophilia with increased immature bands.',
      'Eosinophilia.',
      'Decreased monocytes.',
      'Mild lymphocytosis alone.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Neutrophils are the primary white blood cells involved in many acute bacterial infections.\n\nAn increased proportion of immature neutrophils, called bands, is often described as a “left shift.”',
      correctLetter: 'A',
      correctOptionText: 'Neutrophilia with increased immature bands.',
      correctExplanation:
        'This pattern supports an acute bacterial inflammatory response.\n\nThe bone marrow is releasing both mature and immature neutrophils to meet increased demand.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Eosinophilia.',
          explanation:
            'This is more commonly associated with allergic conditions and certain parasitic infections.',
        },
        {
          letter: 'C',
          text: 'Decreased monocytes.',
          explanation:
            'This is not a classic marker of acute bacterial infection.',
        },
        {
          letter: 'D',
          text: 'Mild lymphocytosis alone.',
          explanation:
            'Lymphocytosis is more commonly associated with many viral infections.',
        },
      ],
      closestDistractor:
        'D. Both involve changes in WBC differential, but bacterial infections are more strongly associated with neutrophilia and bands.',
      nclexKeysReasoning:
        'Bacterial = neutrophils.\n\nViral = lymphocytes.\n\nAllergy/parasites = eosinophils.',
    }),
  },

  // ── Q40 — Pharmacology / Therapeutic Drug Monitoring — Lithium ────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'A client taking lithium has a serum lithium concentration above the therapeutic range and develops coarse tremors, vomiting, slurred speech, and ataxia. Which action is most appropriate?',
    options: [
      'Administer the next dose with food.',
      'Hold the medication and promptly report the findings.',
      'Encourage the client to restrict sodium intake.',
      'Reassure the client that these are expected therapeutic effects.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Lithium has a narrow therapeutic range.\n\nToxicity can produce gastrointestinal and neurological manifestations including vomiting, coarse tremor, dysarthria, ataxia, confusion, seizures, and severe neurological deterioration.\n\nDehydration and sodium depletion can increase lithium concentrations.',
      correctLetter: 'B',
      correctOptionText: 'Hold the medication and promptly report the findings.',
      correctExplanation:
        'The client has both an elevated drug concentration and classic clinical manifestations of toxicity.\n\nContinued administration could worsen neurological and systemic complications.\n\nThe nurse should assess hydration, renal function, sodium level, medication interactions, and neurological status and rapidly notify the RN/provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Administer the next dose with food.',
          explanation:
            'Food may reduce mild GI upset but does not make administration safe when toxicity is present.',
        },
        {
          letter: 'C',
          text: 'Encourage the client to restrict sodium intake.',
          explanation:
            'This may actually worsen lithium retention because the kidneys conserve lithium when sodium is depleted.',
        },
        {
          letter: 'D',
          text: 'Reassure the client that these are expected therapeutic effects.',
          explanation:
            'Coarse tremor, vomiting, dysarthria, and ataxia are not expected therapeutic effects.',
        },
      ],
      closestDistractor:
        'A. Mild nausea can occur with lithium, but the combination of coarse tremor, slurred speech, and ataxia indicates toxicity.',
      nclexKeysReasoning:
        'Lithium:\n\nFine tremor = common effect.\n\nCoarse tremor + vomiting + ataxia + slurred speech = toxicity.\n\nHold and report.',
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
