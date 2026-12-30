/**
 * insertNCLEX_PN_Values_Lab_Batch6.js
 * ─────────────────────────────────────────────────────
 * Inserts 20 NCLEX-PN Values & Laboratory Master Bank questions
 * (Q101–Q120 from Batch 6) into the qbank.
 *
 * Source:
 *   Pasted Content_1787406115305.txt  — Batch 6: Q101–Q120 (20 questions)
 *
 * NOTE: This batch uses DIFFERENT source section headers than previous batches:
 *   "Major Concept" instead of "MAJOR CONCEPT"
 *   "Why X Is Correct" instead of "CORRECT OPTION"
 *   "Why the Other Options Are Incorrect" instead of "INCORRECT OPTIONS"
 *   Some questions use a combined "Rationale" section instead of separate sections.
 *   The OUTPUT rationale stored in DB uses the SAME markdown format as Batches 3/4/5.
 *
 * NOTE: Q108 had a correction applied in the source (original had two valid
 *   answers: 4.5 and 6.0 both within urine pH 4.5–8.0). The corrected version
 *   changes B from 4.5 to 3.0, making C (6.0) the single unambiguous answer.
 *
 * NOTE: The source commentary line ("Absolutely. I'll keep each original
 *   question...") is EXCLUDED. The "BATCH 6 HIGH-YIELD LAB VALUES" and
 *   "Nursing Exam Keys MASTER TAKEAWAYS" summary sections at the end are also EXCLUDED.
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true
 *
 * RATIONALE FORMAT (same as Batches 3/4/5):
 *   **MAJOR CONCEPT**
 *   **CORRECT OPTION**       -> plain "C. text" (NO bullet, NO dash)
 *   **INCORRECT OPTIONS**    -> each option prefixed with "- A. text" (WITH bullet)
 *   **CLOSEST DISTRACTOR**   -> pure prose (no bullet, no letter prefix)
 *   **NURSING EXAM KEYS REASONING**
 *
 * Idempotent: skips insertion if a question with the same questionText already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch6.js              # dry-run
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch6.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-values-lab-batch6]`, ...args);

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

// ── The 20 questions (Q101–Q120) ──────────────────────────────────────
const questions = [
  // ═══════════════════════════════════════════════════════════════════
  // BATCH 6: Q101–Q120
  // ═══════════════════════════════════════════════════════════════════

  // ── Q101 — Adult Health / Cardiovascular – PT/INR ────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews morning laboratory results for four clients receiving warfarin. Which client requires priority assessment?',
    options: [
      'INR 2.2 with no evidence of bleeding.',
      'INR 2.7 with stable vital signs.',
      'INR 4.9 with new melena and dizziness.',
      'INR 1.1 before the first prescribed dose of warfarin.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Warfarin is an anticoagulant monitored primarily using the PT/INR.\n\nFor many common indications, a therapeutic INR is approximately 2.0\u20133.0, although some conditions require different targets.\n\nThe nurse must never evaluate the INR alone. The presence of active bleeding and hemodynamic symptoms dramatically increases urgency.',
      correctLetter: 'C',
      correctOptionText: 'INR 4.9 with new melena and dizziness.',
      correctExplanation:
        'An INR of 4.9 indicates excessive anticoagulation for most common warfarin indications.\n\nMore importantly, this client has melena, dizziness, and a markedly elevated INR.\n\nMelena is black, tarry stool caused by gastrointestinal bleeding, usually from an upper GI source. Dizziness may indicate decreased circulating volume, anemia, hypotension, or impaired cerebral perfusion secondary to blood loss.\n\nTherefore, this is not simply an abnormal laboratory value. The client has laboratory evidence of excessive anticoagulation plus clinical evidence of active bleeding.\n\nThe nurse should promptly assess vital signs, bleeding, neurological status, and other manifestations of blood loss and notify the appropriate RN/provider.\n\nDepending on severity, treatment may include holding warfarin and administering vitamin K and/or clotting-factor replacement according to the clinical situation and prescription.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'INR 2.2 with no evidence of bleeding.',
          explanation:
            'This is within the typical therapeutic range for many warfarin indications.',
        },
        {
          letter: 'B',
          text: 'INR 2.7 with stable vital signs.',
          explanation:
            'This is also within the usual therapeutic range of 2.0\u20133.0 for many indications.',
        },
        {
          letter: 'D',
          text: 'INR 1.1 before the first prescribed dose of warfarin.',
          explanation:
            'This is approximately normal for a person who has not yet begun anticoagulation. It is expected before therapy.',
        },
      ],
      closestDistractor:
        'D may appear concerning because 1.1 is below a therapeutic warfarin INR. However, the client has not yet received the first dose, so therapeutic anticoagulation is not expected.',
      nclexKeysReasoning:
        'Do not prioritize the INR alone.\n\nHigh INR + active bleeding = priority.',
    }),
  },

  // ── Q102 — Adult Health / Cardiovascular – aPTT ──────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'A client is receiving an IV unfractionated heparin infusion. The facility uses an aPTT therapeutic target of 60\u201380 seconds. Which result requires the most immediate follow-up?',
    options: [
      'aPTT 67 seconds with no bleeding.',
      'aPTT 74 seconds with stable hemoglobin.',
      'aPTT 126 seconds with bleeding from the gums.',
      'aPTT 78 seconds with several old bruises.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'IV unfractionated heparin may be monitored using aPTT or anti-Xa, depending on facility protocol.\n\nIn this question, the therapeutic aPTT range is specifically given as 60\u201380 seconds.',
      correctLetter: 'C',
      correctOptionText: 'aPTT 126 seconds with bleeding from the gums.',
      correctExplanation:
        "The client's aPTT is 126 seconds, far above the prescribed therapeutic target.\n\nThe client also has active gum bleeding.\n\nThis combination indicates excessive anticoagulation with actual bleeding.\n\nThat creates a greater immediate safety threat than a laboratory abnormality without symptoms.\n\nThe heparin infusion may need to be held or adjusted according to protocol, and severe bleeding may require the heparin antidote, protamine sulfate.",
      incorrectOptions: [
        {
          letter: 'A',
          text: 'aPTT 67 seconds with no bleeding.',
          explanation:
            'This is within the stated therapeutic range.',
        },
        {
          letter: 'B',
          text: 'aPTT 74 seconds with stable hemoglobin.',
          explanation:
            'Also therapeutic.',
        },
        {
          letter: 'D',
          text: 'aPTT 78 seconds with several old bruises.',
          explanation:
            'The aPTT is therapeutic. Old bruising should be assessed, but it does not indicate the same immediate threat as new active bleeding with a grossly supratherapeutic aPTT.',
        },
      ],
      closestDistractor:
        'D. The aPTT of 78 seconds is near the upper end of the therapeutic range, and old bruising may raise concern. However, old bruising is a much less urgent finding than new active bleeding with a grossly supratherapeutic aPTT.',
      nclexKeysReasoning:
        'Warfarin \u2192 PT/INR\n\nUnfractionated heparin \u2192 aPTT or anti-Xa\n\nExcessive anticoagulation + active bleeding outranks an abnormal number alone.',
    }),
  },

  // ── Q103 — Adult Health / Hematology – Fibrinogen ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client with septic shock develops petechiae, hematuria, and oozing from venipuncture sites. Which laboratory pattern most strongly supports disseminated intravascular coagulation?',
    options: [
      'Increased platelets, increased fibrinogen, and decreased D-dimer.',
      'Decreased platelets, decreased fibrinogen, prolonged clotting times, and increased D-dimer.',
      'Increased hemoglobin, shortened PT, and normal D-dimer.',
      'Increased platelets, shortened aPTT, and increased fibrinogen.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Disseminated intravascular coagulation, or DIC, involves widespread activation of coagulation.\n\nNumerous microscopic clots form throughout the circulation, consuming platelets, fibrinogen, and other clotting factors.\n\nAfter these substances are consumed, the client becomes highly vulnerable to bleeding.',
      correctLetter: 'B',
      correctOptionText:
        'Decreased platelets, decreased fibrinogen, prolonged clotting times, and increased D-dimer.',
      correctExplanation:
        'The characteristic pattern is: Platelets \u2193, Fibrinogen \u2193, PT/aPTT prolonged, D-dimer \u2191.\n\nThe increased D-dimer reflects increased breakdown of fibrin clots.\n\nThis client also has classic clinical evidence of DIC: petechiae, hematuria, oozing from puncture sites, and severe underlying sepsis.\n\nSepsis is an important precipitating cause of DIC.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Increased platelets, increased fibrinogen, and decreased D-dimer.',
          explanation:
            'DIC consumes platelets and fibrinogen, so they commonly decrease. D-dimer typically increases, not decreases.',
        },
        {
          letter: 'C',
          text: 'Increased hemoglobin, shortened PT, and normal D-dimer.',
          explanation:
            'Clotting times generally become prolonged because clotting factors are consumed, not shortened.',
        },
        {
          letter: 'D',
          text: 'Increased platelets, shortened aPTT, and increased fibrinogen.',
          explanation:
            'This is opposite the typical consumptive pattern seen in DIC.',
        },
      ],
      closestDistractor:
        'A. This option describes increased platelets and fibrinogen, which is the opposite of the consumptive pattern seen in DIC. A student might mistakenly select this if they confuse \u201cincreased coagulation activity\u201d with \u201cincreased clotting factors\u201d rather than recognizing that DIC consumes them.',
      nclexKeysReasoning:
        'Remember DIC as:\n\nClot everywhere \u2192 consume everything \u2192 bleed everywhere.\n\nLaboratory pattern:\n\nPlatelets \u2193 + fibrinogen \u2193 + PT/aPTT \u2191 + D-dimer \u2191',
    }),
  },

  // ── Q104 — Adult Health / Hematology – ESR ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reinforces teaching about the erythrocyte sedimentation rate (ESR). Which statement is accurate?',
    options: [
      'ESR is a nonspecific marker that may increase with inflammation.',
      'ESR specifically confirms bacterial infection.',
      'ESR directly measures renal filtration.',
      'ESR is used to determine therapeutic warfarin dosing.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'ESR is a nonspecific inflammatory marker.\n\nWhen inflammatory proteins increase in the blood, red blood cells tend to aggregate and settle more rapidly in the test tube, producing an increased ESR.\n\nHowever, an elevated ESR does not identify the exact disease responsible.\n\nIt may be elevated with inflammatory disorders, infections, autoimmune diseases and other conditions.',
      correctLetter: 'A',
      correctOptionText:
        'ESR is a nonspecific marker that may increase with inflammation.',
      correctExplanation:
        'ESR is correctly described as a nonspecific marker of inflammation. It may increase with various inflammatory conditions but does not identify the specific disease process.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'ESR specifically confirms bacterial infection.',
          explanation:
            'ESR cannot specifically diagnose bacterial infection.',
        },
        {
          letter: 'C',
          text: 'ESR directly measures renal filtration.',
          explanation:
            'Renal filtration is more directly evaluated with values such as creatinine and estimated GFR.',
        },
        {
          letter: 'D',
          text: 'ESR is used to determine therapeutic warfarin dosing.',
          explanation:
            'Warfarin therapy is monitored with PT/INR.',
        },
      ],
      closestDistractor:
        'B. ESR is related to inflammation, and bacterial infection can cause inflammation. A student might confuse \u201csupports the presence of inflammation\u201d with \u201cspecifically confirms bacterial infection.\u201d',
      nclexKeysReasoning:
        'ESR tells you:\n\n\u201cInflammation may be present.\u201d\n\nIt does NOT tell you:\n\n\u201cThis particular disease is definitely present.\u201d',
    }),
  },

  // ── Q105 — Adult Health / Hematology – C-Reactive Protein ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client with an inflammatory disorder has serial C-reactive protein (CRP) measurements. Which trend most strongly suggests improvement when correlated with the clinical condition?',
    options: [
      'CRP increases substantially over several days.',
      'CRP remains markedly elevated while fever worsens.',
      'CRP progressively decreases as symptoms improve.',
      'CRP increases while the WBC count also rises.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'CRP is an acute-phase protein that commonly increases during inflammation.\n\nBecause CRP can change relatively quickly, serial measurements may help evaluate the direction of an inflammatory process.\n\nA progressively decreasing CRP accompanied by clinical improvement supports a favorable response.\n\nCRP should never be interpreted in isolation because it is nonspecific.',
      correctLetter: 'C',
      correctOptionText:
        'CRP progressively decreases as symptoms improve.',
      correctExplanation:
        'A decreasing CRP trend that correlates with symptom improvement is the expected pattern when treatment is effective and inflammation is resolving.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'CRP increases substantially over several days.',
          explanation:
            'Increasing CRP suggests increasing rather than resolving inflammation.',
        },
        {
          letter: 'B',
          text: 'CRP remains markedly elevated while fever worsens.',
          explanation:
            'Persistent CRP elevation plus worsening fever suggests deterioration.',
        },
        {
          letter: 'D',
          text: 'CRP increases while the WBC count also rises.',
          explanation:
            'Rising CRP and WBC count may suggest ongoing inflammation or infection.',
        },
      ],
      closestDistractor:
        'A. An increasing CRP could be misinterpreted as the body \u201cfighting harder\u201d and therefore improving, when it actually suggests worsening inflammation.',
      nclexKeysReasoning:
        'With inflammatory markers, NCLEX often tests trends.\n\nCRP \u2193 + symptoms improve = treatment likely working.',
    }),
  },

  // ── Q106 — Adult Health / Renal – Urinalysis/Protein ───────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which urinalysis finding requires follow-up in a client with diabetes mellitus?',
    options: [
      'Negative protein.',
      'Negative ketones.',
      'Persistent albumin/protein in the urine.',
      'Urine specific gravity 1.015.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Persistent urinary albumin can indicate diabetic kidney disease.\n\nChronic hyperglycemia damages the glomerular microvasculature, allowing albumin to leak into the urine.\n\nPersistent albuminuria therefore warrants follow-up and evaluation of renal function and diabetes management.',
      correctLetter: 'C',
      correctOptionText: 'Persistent albumin/protein in the urine.',
      correctExplanation:
        'Persistent albumin in the urine is an early sign of diabetic nephropathy and requires further evaluation of renal function and glycemic management.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Negative protein.',
          explanation:
            'Negative protein is generally favorable.',
        },
        {
          letter: 'B',
          text: 'Negative ketones.',
          explanation:
            'Negative ketones are generally expected in a stable client.',
        },
        {
          letter: 'D',
          text: 'Urine specific gravity 1.015.',
          explanation:
            'A specific gravity of 1.015 falls within the commonly accepted range of approximately 1.005\u20131.030.',
        },
      ],
      closestDistractor:
        'D. Specific gravity can be confusing because abnormal values require attention. However, 1.015 is within the normal range, whereas persistent albuminuria in diabetes always warrants follow-up.',
      nclexKeysReasoning:
        'Diabetes damages three major microvascular targets:\n\nKidneys \u2192 nephropathy\n\nEyes \u2192 retinopathy\n\nNerves \u2192 neuropathy\n\nPersistent albuminuria is an early warning sign of diabetic kidney involvement.',
    }),
  },

  // ── Q107 — Adult Health / Renal – Urinalysis/UTI ──────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client reports dysuria, urinary frequency, and suprapubic discomfort. Which urinalysis findings support a urinary tract infection?',
    options: [
      'Positive leukocyte esterase and nitrites.',
      'Negative leukocyte esterase and negative nitrites.',
      'Increased glucose without leukocytes.',
      'Increased ketones without leukocytes.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Leukocyte esterase indicates the presence/activity of white blood cells in the urine and therefore supports urinary inflammation or infection.\n\nNitrites may become positive when certain urinary bacteria convert nitrates into nitrites.\n\nWhen both findings occur in a symptomatic client with dysuria, frequency and suprapubic discomfort, a bacterial UTI is strongly supported.\n\nA negative nitrite test does not completely exclude UTI because not all organisms produce nitrites.',
      correctLetter: 'A',
      correctOptionText: 'Positive leukocyte esterase and nitrites.',
      correctExplanation:
        'Positive leukocyte esterase indicates pyuria, and positive nitrites suggest the presence of nitrate-reducing bacteria. Together with the client\'s symptoms of dysuria, frequency, and suprapubic discomfort, these findings strongly support a urinary tract infection.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Negative leukocyte esterase and negative nitrites.',
          explanation:
            'Negative leukocyte esterase and negative nitrites do not support UTI; they argue against active bacterial infection in the urine.',
        },
        {
          letter: 'C',
          text: 'Increased glucose without leukocytes.',
          explanation:
            'Glucose in urine suggests possible hyperglycemia but does not support UTI without white blood cell findings.',
        },
        {
          letter: 'D',
          text: 'Increased ketones without leukocytes.',
          explanation:
            'Ketones may suggest metabolic stress, diabetic ketosis, or starvation but do not support UTI without leukocyte findings.',
        },
      ],
      closestDistractor:
        'C. Glucose in the urine is a laboratory finding that may require attention in a diabetic client, which could distract from recognizing that leukocyte esterase and nitrites are the key UTI indicators.',
      nclexKeysReasoning:
        'Classic UTI combination:\n\nDysuria + frequency + leukocyte esterase + nitrites',
    }),
  },

  // ── Q108 — Adult Health / Renal – Urine pH (CORRECTED) ────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which urine pH is within the usual physiologic range?',
    options: [
      '2.0.',
      '3.0.',
      '6.0.',
      '10.5.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Urine is normally slightly acidic but can vary considerably depending on diet, metabolic state, medications and disease.\n\nA commonly accepted physiologic range is approximately pH 4.5\u20138.0.\n\nA urine pH of 6.0 is therefore clearly normal.',
      correctLetter: 'C',
      correctOptionText: '6.0.',
      correctExplanation:
        'A urine pH of 6.0 falls within the commonly accepted physiologic range of approximately 4.5\u20138.0. It represents a normal, slightly acidic urine pH.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '2.0.',
          explanation:
            'This is excessively acidic and below the usual physiologic range.',
        },
        {
          letter: 'B',
          text: '3.0.',
          explanation:
            'This is also below the usual physiologic range.',
        },
        {
          letter: 'D',
          text: '10.5.',
          explanation:
            'This is excessively alkaline and outside the usual range.',
        },
      ],
      closestDistractor:
        'B. A pH of 3.0 is closer to the lower boundary of the normal range (4.5) and may appear plausible to a student who does not have the exact range memorized.',
      nclexKeysReasoning:
        'Remember:\n\nUrine pH \u2248 4.5\u20138.0\n\nAnd importantly, pH 7 is neutral.\n\nBelow 7 = acidic.\n\nAbove 7 = alkaline.',
    }),
  },

  // ── Q109 — Adult Health / Endocrine – Random Plasma Glucose ───────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client reports polyuria, polydipsia, and unexplained weight loss. Which random plasma glucose value meets a diagnostic criterion for diabetes when accompanied by classic symptoms of hyperglycemia?',
    options: [
      '92 mg/dL.',
      '118 mg/dL.',
      '156 mg/dL.',
      '224 mg/dL.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'A random plasma glucose \u2265200 mg/dL in a client with classic symptoms of hyperglycemia can meet a diagnostic criterion for diabetes.\n\nThis client has classic symptoms: polyuria, polydipsia, and unexplained weight loss.\n\nThe random glucose of 224 mg/dL therefore meets this criterion.',
      correctLetter: 'D',
      correctOptionText: '224 mg/dL.',
      correctExplanation:
        'A random plasma glucose of 224 mg/dL meets the \u2265200 mg/dL diagnostic threshold, and this client also has classic hyperglycemic symptoms of polyuria, polydipsia, and unexplained weight loss.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '92 mg/dL.',
          explanation:
            'Normal glucose value.',
        },
        {
          letter: 'B',
          text: '118 mg/dL.',
          explanation:
            'Does not meet the random glucose diagnostic threshold.',
        },
        {
          letter: 'C',
          text: '156 mg/dL.',
          explanation:
            'Elevated compared with many normal random values but does not meet the \u2265200 mg/dL criterion described.',
        },
      ],
      closestDistractor:
        'C. A glucose of 156 mg/dL is elevated, which might seem like a diabetes diagnostic value. However, the criterion with classic symptoms is \u2265200 mg/dL.',
      nclexKeysReasoning:
        'Classic symptoms + random glucose \u2265200 mg/dL \u2192 think diabetes.',
    }),
  },

  // ── Q110 — Adult Health / Endocrine – Hypoglycemia ────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN checks blood glucose levels for four clients receiving insulin. Which client requires priority intervention?',
    options: [
      'Glucose 118 mg/dL before lunch without symptoms.',
      'Glucose 82 mg/dL before breakfast without symptoms.',
      'Glucose 46 mg/dL with diaphoresis, tremors, and confusion.',
      'Glucose 168 mg/dL 2 hours after eating.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A blood glucose below 70 mg/dL represents hypoglycemia.\n\nA glucose below 54 mg/dL represents clinically significant hypoglycemia requiring immediate action.\n\nThe brain depends heavily on glucose for energy. Severe or prolonged hypoglycemia can progress to seizures, loss of consciousness, neurological injury and death.\n\nIf the client is conscious and able to swallow safely, rapid-acting oral carbohydrate is generally provided according to protocol. If the client cannot safely swallow, IV dextrose or glucagon may be required according to the clinical setting and prescription/protocol.',
      correctLetter: 'C',
      correctOptionText:
        'Glucose 46 mg/dL with diaphoresis, tremors, and confusion.',
      correctExplanation:
        'This client has severe hypoglycemia (46 mg/dL, well below the 54 mg/dL threshold for clinically significant hypoglycemia) with neurological symptoms of diaphoresis, tremors, and confusion. This is a medical emergency requiring immediate intervention.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Glucose 118 mg/dL before lunch without symptoms.',
          explanation:
            'This is within normal to mildly elevated range and the client is asymptomatic.',
        },
        {
          letter: 'B',
          text: 'Glucose 82 mg/dL before breakfast without symptoms.',
          explanation:
            'This is within normal limits and the client is asymptomatic.',
        },
        {
          letter: 'D',
          text: 'Glucose 168 mg/dL 2 hours after eating.',
          explanation:
            'This is elevated but does not represent the same immediate danger as severe symptomatic hypoglycemia.',
        },
      ],
      closestDistractor:
        'A. A glucose of 118 mg/dL is the highest value listed among the wrong options, which could distract a student who focuses on the number rather than the combination of dangerously low glucose plus symptoms.',
      nclexKeysReasoning:
        'Low glucose + neurological symptoms = emergency.\n\nDo not wait for glucose to fall further.',
    }),
  },

  // ── Q111 — Adult Health / Gastrointestinal – AST/ALT ─────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory results for a client receiving a potentially hepatotoxic medication. Which finding requires priority follow-up?',
    options: [
      'AST and ALT within the laboratory reference ranges.',
      'AST and ALT progressively rising to several times the upper reference limits with jaundice and right upper-quadrant discomfort.',
      'Albumin 4.0 g/dL.',
      'Total bilirubin 0.7 mg/dL.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'AST and ALT are enzymes used in evaluating hepatocellular injury.\n\nA progressive increase to several times the upper reference limit is concerning, particularly when accompanied by jaundice, right upper-quadrant discomfort, and exposure to a potentially hepatotoxic medication.\n\nThe combination strongly suggests clinically significant hepatic injury and requires prompt evaluation. The medication may need to be held or discontinued according to the provider\'s assessment and prescription.',
      correctLetter: 'B',
      correctOptionText:
        'AST and ALT progressively rising to several times the upper reference limits with jaundice and right upper-quadrant discomfort.',
      correctExplanation:
        'Progressively rising AST and ALT to several times the upper reference limits, combined with jaundice, right upper-quadrant pain, and exposure to a hepatotoxic medication, strongly suggest clinically significant hepatic injury requiring immediate follow-up.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'AST and ALT within the laboratory reference ranges.',
          explanation:
            'Normal AST/ALT does not suggest current hepatocellular injury.',
        },
        {
          letter: 'C',
          text: 'Albumin 4.0 g/dL.',
          explanation:
            'Albumin 4.0 g/dL is generally normal.',
        },
        {
          letter: 'D',
          text: 'Total bilirubin 0.7 mg/dL.',
          explanation:
            'Bilirubin 0.7 mg/dL is generally within normal limits.',
        },
      ],
      closestDistractor:
        'D. Total bilirubin is a liver-related value that could distract a student. However, 0.7 mg/dL is within normal limits and does not suggest the acute hepatocellular injury that rising transaminases with symptoms indicate.',
      nclexKeysReasoning:
        'Never look only at the enzyme number.\n\nRising liver enzymes + symptoms + hepatotoxic medication = priority.',
    }),
  },

  // ── Q112 — Fundamentals / Gastrointestinal – Albumin/Prealbumin ──
  {
    category: 'Fundamentals',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is reviewing nutritional laboratory studies. Which statement regarding prealbumin is most accurate?',
    options: [
      'It may reflect relatively short-term changes in protein status but is also affected by inflammation and illness.',
      'It is specific for myocardial injury.',
      'It is the primary laboratory test for anticoagulation therapy.',
      'It measures long-term glucose control.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Prealbumin has a shorter half-life than albumin and historically has been used to help evaluate relatively short-term changes associated with nutritional status.\n\nHowever, it is important not to treat prealbumin as a pure nutrition test. Inflammation, acute illness, liver function and other factors can significantly influence the concentration.\n\nTherefore, prealbumin must be interpreted alongside the client\'s clinical condition, dietary intake, weight changes and inflammatory state.',
      correctLetter: 'A',
      correctOptionText:
        'It may reflect relatively short-term changes in protein status but is also affected by inflammation and illness.',
      correctExplanation:
        'Prealbumin has a shorter half-life than albumin and may reflect short-term changes in protein status. However, it is also influenced by inflammation and acute illness, so it cannot be interpreted as a pure nutritional marker.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'It is specific for myocardial injury.',
          explanation:
            'Troponin is used for myocardial injury.',
        },
        {
          letter: 'C',
          text: 'It is the primary laboratory test for anticoagulation therapy.',
          explanation:
            'PT/INR is used for warfarin; aPTT or anti-Xa may be used for unfractionated heparin.',
        },
        {
          letter: 'D',
          text: 'It measures long-term glucose control.',
          explanation:
            'Hemoglobin A1C reflects average glucose control over approximately 2\u20133 months.',
        },
      ],
      closestDistractor:
        'B. Troponin is a laboratory test associated with a specific clinical condition, and the statement sounds authoritative. A student might select this if they confuse prealbumin with cardiac biomarkers.',
      nclexKeysReasoning:
        'Prealbumin can change quickly, but:\n\nInflammation can alter it.\n\nNever diagnose malnutrition from prealbumin alone.',
    }),
  },

  // ── Q113 — Pharmacology / Pharmacology – Lithium ──────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory results for a client receiving lithium.\nLithium: 1.9 mEq/L\nSodium: 128 mEq/L\n\nThe client has coarse tremors, vomiting, and confusion.\n\nWhich interpretation is most appropriate?',
    options: [
      'The findings suggest possible lithium toxicity requiring prompt action.',
      'The lithium concentration indicates an inadequate therapeutic dose.',
      'Hyponatremia reduces the risk of lithium toxicity.',
      'The findings are expected during maintenance therapy.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Lithium has a narrow therapeutic index.\n\nA commonly cited maintenance therapeutic concentration is approximately 0.6\u20131.2 mEq/L, although target ranges vary according to treatment phase, timing of the blood sample and clinical circumstances.\n\nLithium and sodium are closely related in renal handling. When sodium is depleted, the kidneys may increase sodium reabsorption and inadvertently increase lithium reabsorption as well.',
      correctLetter: 'A',
      correctOptionText:
        'The findings suggest possible lithium toxicity requiring prompt action.',
      correctExplanation:
        'A lithium concentration of 1.9 mEq/L is above the usual therapeutic range. The client also has classic toxicity manifestations: coarse tremor, vomiting, and confusion. The sodium is 128 mEq/L, indicating hyponatremia. Sodium depletion can increase lithium retention and worsen toxicity. This client requires prompt action and further assessment.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'The lithium concentration indicates an inadequate therapeutic dose.',
          explanation:
            '1.9 mEq/L is not an inadequate concentration; it is concerningly elevated.',
        },
        {
          letter: 'C',
          text: 'Hyponatremia reduces the risk of lithium toxicity.',
          explanation:
            'Hyponatremia can increase rather than reduce lithium toxicity risk.',
        },
        {
          letter: 'D',
          text: 'The findings are expected during maintenance therapy.',
          explanation:
            'Coarse tremor, vomiting and confusion are not routine therapeutic effects.',
        },
      ],
      closestDistractor:
        'D. A fine hand tremor can occur during lithium therapy, but a coarse tremor plus GI and neurological abnormalities should raise concern for toxicity rather than being dismissed as expected.',
      nclexKeysReasoning:
        'Lithium + dehydration/sodium depletion = danger.\n\nRemember:\n\nLow sodium \u2192 kidneys retain lithium \u2192 lithium level rises.',
    }),
  },

  // ── Q114 — Pharmacology / Pharmacology – Digoxin ──────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'A client receiving digoxin has nausea, anorexia, bradycardia, and visual disturbances. Which laboratory combination increases concern for digoxin toxicity?',
    options: [
      'Elevated digoxin concentration with potassium 2.9 mEq/L.',
      'Therapeutic digoxin concentration with potassium 4.2 mEq/L and no symptoms.',
      'Sodium 140 mEq/L with magnesium 2.0 mg/dL.',
      'Glucose 98 mg/dL with calcium 9.4 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        "The client's symptoms already strongly suggest digoxin toxicity: nausea, anorexia, bradycardia, and visual disturbances.\n\nAn elevated digoxin concentration adds further concern.\n\nAdditionally, hypokalemia increases susceptibility to digoxin toxicity because potassium and digoxin interact at the sodium-potassium ATPase receptor.\n\nA potassium of 2.9 mEq/L therefore substantially increases the concern. This is particularly important in clients taking potassium-wasting diuretics.",
      correctLetter: 'A',
      correctOptionText:
        'Elevated digoxin concentration with potassium 2.9 mEq/L.',
      correctExplanation:
        'The client has classic digoxin toxicity symptoms and an elevated digoxin level. Hypokalemia (2.9 mEq/L) further increases susceptibility to digoxin toxicity because potassium and digoxin compete at the sodium-potassium ATPase receptor.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Therapeutic digoxin concentration with potassium 4.2 mEq/L and no symptoms.',
          explanation:
            'Therapeutic concentration, normal potassium and absence of symptoms are reassuring.',
        },
        {
          letter: 'C',
          text: 'Sodium 140 mEq/L with magnesium 2.0 mg/dL.',
          explanation:
            'These values are generally within expected ranges.',
        },
        {
          letter: 'D',
          text: 'Glucose 98 mg/dL with calcium 9.4 mg/dL.',
          explanation:
            'These values do not explain the classic toxicity manifestations.',
        },
      ],
      closestDistractor:
        'B. This option mentions digoxin and potassium, which are both relevant to digoxin therapy. A student might think the combination of therapeutic digoxin with normal potassium is the concern, when it is actually reassuring.',
      nclexKeysReasoning:
        'Digoxin toxicity:\n\nNausea + anorexia + bradycardia + visual changes\n\nAnd remember:\n\nLow K\u207a increases digoxin toxicity risk.',
    }),
  },

  // ── Q115 — Pharmacology / Pharmacology – Acetaminophen Toxicity ──
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'A client is admitted after a suspected acute acetaminophen overdose. Which information is most important when interpreting the serum acetaminophen concentration?',
    options: [
      'The time between ingestion and blood specimen collection.',
      "The client's HDL level.",
      "The client's blood type.",
      "The client's fasting glucose.",
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'In a single acute acetaminophen ingestion, the serum acetaminophen concentration must be interpreted in relation to the time since ingestion.\n\nA concentration without knowing when the medication was taken may be difficult or impossible to interpret correctly.\n\nFor appropriate acute single-ingestion cases, clinicians use the acetaminophen concentration and elapsed time to estimate hepatotoxicity risk and guide treatment.\n\nThe antidote is N-acetylcysteine (NAC). Treatment should not be unnecessarily delayed when significant toxicity is suspected.',
      correctLetter: 'A',
      correctOptionText:
        'The time between ingestion and blood specimen collection.',
      correctExplanation:
        'The Rumack-Matthew nomogram used for acute acetaminophen overdose requires plotting the serum concentration against the time since ingestion. Without knowing the timing, the level cannot be accurately interpreted to assess hepatotoxicity risk.',
      incorrectOptions: [
        {
          letter: 'B',
          text: "The client's HDL level.",
          explanation:
            'HDL does not determine the significance of an acetaminophen concentration.',
        },
        {
          letter: 'C',
          text: "The client's blood type.",
          explanation:
            'Blood type does not determine the significance of an acetaminophen concentration.',
        },
        {
          letter: 'D',
          text: "The client's fasting glucose.",
          explanation:
            'Fasting glucose does not determine the significance of an acetaminophen concentration.',
        },
      ],
      closestDistractor:
        'D. Fasting glucose is a laboratory value, and a student might think any laboratory value could be relevant when interpreting another laboratory concentration.',
      nclexKeysReasoning:
        'Acetaminophen overdose:\n\nThink:\n\nDose + TIME + acetaminophen level + liver function\n\nAntidote:\n\nN-acetylcysteine.',
    }),
  },

  // ── Q116 — Maternal & Newborn Health / Maternity – Glucose Screening
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'A pregnant client has an abnormal glucose challenge screening result. Which explanation by the LPN/LVN is most appropriate?',
    options: [
      '"This screening result alone always confirms gestational diabetes."',
      '"An abnormal screening result may require additional diagnostic glucose testing."',
      '"This result means insulin therapy must begin immediately."',
      '"Glucose testing is unrelated to pregnancy complications."',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'A screening test identifies clients who may have an increased probability of disease. It does not necessarily establish the final diagnosis.\n\nAn abnormal glucose challenge screening result may therefore require additional diagnostic testing according to the testing strategy being used.',
      correctLetter: 'B',
      correctOptionText:
        '"An abnormal screening result may require additional diagnostic glucose testing."',
      correctExplanation:
        'A glucose challenge test is a screening tool, not a diagnostic test. An abnormal result means the client needs further diagnostic evaluation, such as a glucose tolerance test, to determine whether gestational diabetes is present.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '"This screening result alone always confirms gestational diabetes."',
          explanation:
            'Screening and diagnostic testing are not synonymous.',
        },
        {
          letter: 'C',
          text: '"This result means insulin therapy must begin immediately."',
          explanation:
            'An abnormal screening result does not automatically mean insulin is necessary.',
        },
        {
          letter: 'D',
          text: '"Glucose testing is unrelated to pregnancy complications."',
          explanation:
            'Gestational diabetes is associated with important maternal and fetal complications, so glucose testing is highly relevant.',
        },
      ],
      closestDistractor:
        'A. This option confuses screening with diagnosis, which is a common conceptual error. A student might select this if they do not understand that screening tests identify who needs further evaluation rather than confirming disease.',
      nclexKeysReasoning:
        'Remember the distinction:\n\nScreening = who needs further evaluation?\n\nDiagnostic test = does the condition meet diagnostic criteria?',
    }),
  },

  // ── Q117 — Maternal & Newborn Health / Maternity – Platelets/Preeclampsia
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory trends for a client with severe preeclampsia. Which change requires priority reporting?',
    options: [
      'Platelets decrease from 210,000/mm\u00b3 to 82,000/mm\u00b3 while AST and ALT rise.',
      'Platelets remain at 225,000/mm\u00b3.',
      'Hemoglobin remains at 12.0 g/dL.',
      'Sodium remains at 137 mEq/L.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Severe preeclampsia can progress to HELLP syndrome.\n\nHELLP stands for:\nH \u2013 Hemolysis\nEL \u2013 Elevated Liver enzymes\nLP \u2013 Low Platelets',
      correctLetter: 'A',
      correctOptionText:
        'Platelets decrease from 210,000/mm\u00b3 to 82,000/mm\u00b3 while AST and ALT rise.',
      correctExplanation:
        'The platelet count has fallen dramatically from 210,000 to 82,000/mm\u00b3. At the same time, AST and ALT are increasing. This combination strongly raises concern for HELLP syndrome.\n\nLow platelets increase bleeding risk, while elevated liver enzymes indicate hepatic involvement. Severe hepatic injury can produce right upper-quadrant or epigastric pain and, in extreme cases, serious hepatic complications. This trend requires immediate reporting.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Platelets remain at 225,000/mm\u00b3.',
          explanation:
            'Normal, stable platelet count.',
        },
        {
          letter: 'C',
          text: 'Hemoglobin remains at 12.0 g/dL.',
          explanation:
            'Stable hemoglobin alone does not indicate acute deterioration.',
        },
        {
          letter: 'D',
          text: 'Sodium remains at 137 mEq/L.',
          explanation:
            'Sodium 137 mEq/L is within the normal range.',
        },
      ],
      closestDistractor:
        'B. This option mentions platelets, which is the key lab value in the question. However, a stable normal platelet count does not indicate the acute deterioration seen in the correct answer.',
      nclexKeysReasoning:
        'Preeclampsia +:\n\nPlatelets \u2193\n\nAST/ALT \u2191\n\n= Think HELLP immediately.',
    }),
  },

  // ── Q118 — Pediatrics / Pediatrics – Hemoglobin/Hematocrit ────────
  {
    category: 'Pediatrics',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A child with sickle cell disease is admitted for severe pain. Which change is most concerning for possible splenic sequestration?',
    options: [
      'Hemoglobin falls rapidly from the child\'s baseline while the spleen enlarges and the child becomes tachycardic and pale.',
      'Hemoglobin remains at the child\'s established baseline.',
      'WBC count increases mildly during a painful episode.',
      'Reticulocyte count remains mildly elevated.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Splenic sequestration occurs when a large volume of blood suddenly becomes trapped within the spleen.\n\nThis can cause rapid splenic enlargement, sudden fall in hemoglobin, pallor, tachycardia, weakness, hypotension, and hypovolemic shock.\n\nIt is a life-threatening complication.',
      correctLetter: 'A',
      correctOptionText:
        'Hemoglobin falls rapidly from the child\'s baseline while the spleen enlarges and the child becomes tachycardic and pale.',
      correctExplanation:
        'The combination of rapidly falling hemoglobin plus enlarging spleen plus tachycardia plus pallor is classic for splenic sequestration. The spleen is trapping circulating blood, and the child can rapidly lose effective circulating volume and progress to cardiovascular collapse.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Hemoglobin remains at the child\'s established baseline.',
          explanation:
            "A hemoglobin at the child's usual baseline does not suggest acute sequestration.",
        },
        {
          letter: 'C',
          text: 'WBC count increases mildly during a painful episode.',
          explanation:
            'Mild leukocytosis may occur during stress or painful episodes and is much less specific.',
        },
        {
          letter: 'D',
          text: 'Reticulocyte count remains mildly elevated.',
          explanation:
            'Sickle cell disease commonly produces increased reticulocyte production because the marrow attempts to compensate for chronic hemolysis.',
        },
      ],
      closestDistractor:
        'C. A mildly increased WBC count during a painful episode could distract a student who associates abnormal lab values with complications. However, mild leukocytosis is much less specific than the combination of falling hemoglobin and splenomegaly.',
      nclexKeysReasoning:
        'Sickle cell + sudden huge spleen + sudden anemia =\n\nSPLENIC SEQUESTRATION\n\nThink:\n\nBlood is disappearing into the spleen.',
    }),
  },

  // ── Q119 — Pediatrics / Pediatrics – Reticulocyte Count ───────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A child with sickle cell disease becomes profoundly fatigued and pale after a recent viral illness. The hemoglobin is markedly below baseline and the reticulocyte count is very low. Which complication should the LPN/LVN suspect?',
    options: [
      'Aplastic crisis.',
      'Vaso-occlusive crisis.',
      'Iron overload.',
      'Acute hyperglycemia.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Children with sickle cell disease normally have increased red-cell destruction. The bone marrow compensates by producing more RBCs, so the reticulocyte count is often elevated.\n\nIf red-cell production suddenly stops, the reticulocyte count falls dramatically. This is the major clue to aplastic crisis.',
      correctLetter: 'A',
      correctOptionText: 'Aplastic crisis.',
      correctExplanation:
        'The child has severe anemia, pallor, fatigue, recent viral illness, and a very low reticulocyte count. Parvovirus B19 is a classic precipitating cause of transient aplastic crisis in sickle cell disease. The virus temporarily suppresses erythropoiesis. Because sickled RBCs already have a shortened lifespan, even a temporary interruption in RBC production can cause profound anemia.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Vaso-occlusive crisis.',
          explanation:
            'A vaso-occlusive crisis is characterized primarily by ischemic pain from microvascular obstruction. It does not characteristically produce a profoundly low reticulocyte count.',
        },
        {
          letter: 'C',
          text: 'Iron overload.',
          explanation:
            'Iron overload occurs after repeated transfusions and does not explain the acute low reticulocyte count.',
        },
        {
          letter: 'D',
          text: 'Acute hyperglycemia.',
          explanation:
            'Hyperglycemia does not explain severe anemia with reticulocytopenia.',
        },
      ],
      closestDistractor:
        'B. Vaso-occlusive crisis is the most common sickle cell complication, so a student might default to it. However, it does not explain the markedly low reticulocyte count, which is the key finding pointing to aplastic crisis.',
      nclexKeysReasoning:
        'The reticulocyte count tells you what the bone marrow is doing.\n\nSickle cell + severe anemia:\n\nReticulocytes HIGH \u2192 marrow is responding.\n\nReticulocytes LOW \u2192 marrow has stopped responding \u2192 think aplastic crisis.',
    }),
  },

  // ── Q120 — Fundamentals / Fundamentals – Body Temperature ────────
  {
    category: 'Fundamentals',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives vital-sign reports for four clients. Which client requires priority assessment?',
    options: [
      'Temperature 37.8\u00b0C (100.0\u00b0F) after ambulating in the hallway.',
      'Temperature 38.1\u00b0C (100.6\u00b0F) in a client with an uncomplicated urinary infection who has started prescribed antibiotics.',
      'Temperature 35.8\u00b0C (96.4\u00b0F) in an older adult who reports feeling cold but is alert.',
      'Temperature 39.5\u00b0C (103.1\u00b0F) in a client with severe neutropenia who is increasingly confused and hypotensive.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'A severely neutropenic client has a greatly reduced ability to defend against infection.\n\nFever in a neutropenic client must be treated as a potential medical emergency because infection can progress rapidly to sepsis and septic shock.',
      correctLetter: 'D',
      correctOptionText:
        'Temperature 39.5\u00b0C (103.1\u00b0F) in a client with severe neutropenia who is increasingly confused and hypotensive.',
      correctExplanation:
        'This client has several major red flags simultaneously: severe neutropenia, temperature 39.5\u00b0C, increasing confusion, and hypotension. This is not merely fever. The client has signs of systemic deterioration and impaired perfusion, strongly concerning for sepsis/septic shock. Confusion indicates possible cerebral hypoperfusion or systemic illness. Hypotension indicates circulatory compromise. Immediate escalation is required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Temperature 37.8\u00b0C (100.0\u00b0F) after ambulating in the hallway.',
          explanation:
            'This mild elevation may occur after physical activity and does not represent the same immediate danger.',
        },
        {
          letter: 'B',
          text: 'Temperature 38.1\u00b0C (100.6\u00b0F) in a client with an uncomplicated urinary infection who has started prescribed antibiotics.',
          explanation:
            'The fever requires continued monitoring, but the client has already started treatment and no instability is described.',
        },
        {
          letter: 'C',
          text: 'Temperature 35.8\u00b0C (96.4\u00b0F) in an older adult who reports feeling cold but is alert.',
          explanation:
            'This deserves assessment because older adults are vulnerable to hypothermia and may show atypical manifestations of illness. However, the client is alert and no circulatory instability is described.',
        },
      ],
      closestDistractor:
        'C is the strongest distractor because hypothermia in an older adult should not be ignored. However, option D contains an unmistakable emergency: infection risk + high fever + altered mental status + hypotension.',
      nclexKeysReasoning:
        'Priority questions are rarely about finding the largest abnormal number.\n\nAsk:\n\nWho is deteriorating?\n\nClient D has abnormalities involving:\n\nTemperature + immunity + brain + circulation.\n\nThat client is first.',
    }),
  },
];

// ── Super admin attribution ────────────────────────────────────────────
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2011@gmail.com';

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log('\u2550'.repeat(70));
  log('Insert NCLEX-PN Values & Laboratory Master Bank \u2014 BATCH 6 (Q101\u2013Q120)');
  log(`Mode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);
  log(`Questions to insert: ${questions.length}`);
  log('NOTE: Source commentary line and "BATCH 6 HIGH-YIELD LAB VALUES" / "Nursing Exam Keys MASTER TAKEAWAYS" summary sections EXCLUDED.');
  log('NOTE: Q108 revised per source (B changed from 4.5 to 3.0 so C=6.0 is the single unambiguous answer).');
  log('NOTE: This batch uses different source section headers (Major Concept, Why X Is Correct, etc.); OUTPUT rationale format is unchanged.');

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

  log('\u2500'.repeat(60));
  log(`Done. ${APPLY ? 'Inserted' : 'Would insert'}: ${inserted}, skipped: ${skipped}`);

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
