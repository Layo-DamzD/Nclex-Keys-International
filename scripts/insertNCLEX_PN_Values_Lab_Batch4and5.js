/**
 * insertNCLEX_PN_Values_Lab_Batch4and5.js
 * ─────────────────────────────────────────────────────
 * Inserts 40 NCLEX-PN Values & Laboratory Master Bank questions
 * (Q61–Q80 from Batch 4 + Q81–Q100 from Batch 5) into the qbank.
 *
 * Sources:
 *   Pasted Content_1787347803678.txt  — Batch 4: Q61–Q80 (20 questions)
 *   Pasted Content_1787347853104.txt  — Batch 5: Q81–Q100 (20 questions)
 *
 * NOTE: Both source files have ChatGPT commentary sections at the end
 * ("📌 HIGH-YIELD VALUES INTRODUCED/REINFORCED IN BATCH X" and
 *  "🔑 NCLEX KEY:" commentary). These are INTENTIONALLY EXCLUDED —
 * only the 40 actual NCLEX-PN questions are inserted.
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
 *   **NCLEX KEYS REASONING**
 *
 * NOTE (2026-08-18): User clarified — INCORRECT options KEEP the bullet,
 * CORRECT option does NOT have a bullet.
 *
 * Q91 REVISION NOTE:
 *   The original source item had two correct answers (both 276 and 292
 *   mOsm/kg fall within the 275–295 range). Per the source's own ITEM
 *   QUALITY NOTE, it has been revised here to the corrected version:
 *   B changed to 268, C to 288, correct answer = C.
 *
 * Idempotent: skips insertion if a question with the same questionText already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch4and5.js              # dry-run
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch4and5.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-values-lab-batch4and5]`, ...args);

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
  lines.push('**NCLEX KEYS REASONING**');
  lines.push('');
  nclexKeysReasoning.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── The 40 questions (Q61–Q100) ──────────────────────────────────────
const questions = [
  // ═══════════════════════════════════════════════════════════════════
  // BATCH 4: Q61–Q80
  // ═══════════════════════════════════════════════════════════════════

  // ── Q61 — Adult Health / Cardiovascular — Reinfarction CK-MB ──────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A client had a myocardial infarction 3 days ago and develops recurrent chest pressure. Which laboratory finding is most concerning for possible reinfarction?',
    options: [
      'CK-MB that had returned toward baseline and is now rising again.',
      'LDL cholesterol of 146 mg/dL.',
      'BNP of 86 pg/mL.',
      'Triglycerides of 174 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Creatine kinase-MB is an enzyme historically used as a marker of myocardial injury.\n\nAlthough cardiac troponin is generally the preferred biomarker for acute myocardial injury, CK-MB can be useful when evaluating possible reinfarction because CK-MB typically rises and then returns toward baseline sooner than troponin.\n\nIf CK-MB had been falling after an initial myocardial infarction and begins rising again in a client with recurrent ischemic symptoms, additional myocardial injury should be suspected.',
      correctLetter: 'A',
      correctOptionText: 'CK-MB that had returned toward baseline and is now rising again.',
      correctExplanation:
        'The important feature is not simply that CK-MB is elevated. The significant clue is the new upward trend after the level had been declining.\n\nThe client has already sustained myocardial injury. Three days later, recurrent chest pressure accompanied by renewed biomarker elevation raises concern for additional myocardial damage.\n\nThe LPN/LVN should recognize this as an unexpected change, immediately assess the client\'s chest discomfort, vital signs, oxygenation, and cardiac status, and promptly report the finding to the RN/provider.\n\nSerial cardiac biomarkers and ECG evaluation may be required.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'LDL cholesterol of 146 mg/dL.',
          explanation:
            'This is elevated and contributes to long-term atherosclerotic cardiovascular risk.\n\nHowever, LDL does not indicate whether acute myocardial injury is occurring at this moment.\n\nIt is important for secondary prevention after myocardial infarction but does not explain recurrent acute chest pressure.',
        },
        {
          letter: 'C',
          text: 'BNP of 86 pg/mL.',
          explanation:
            'BNP reflects ventricular wall stretch and is primarily used as part of the evaluation for heart failure.\n\nA BNP value must be interpreted according to the specific assay and clinical context, but this finding does not support recurrent myocardial necrosis.',
        },
        {
          letter: 'D',
          text: 'Triglycerides of 174 mg/dL.',
          explanation:
            'This is mildly elevated by commonly used standards.\n\nTriglycerides contribute to long-term cardiovascular risk but do not diagnose an acute reinfarction.',
        },
      ],
      closestDistractor:
        'B. LDL is highly relevant to a client who has had an MI, but it represents future cardiovascular risk, whereas the question asks about possible recurrent acute myocardial injury.',
      nclexKeysReasoning:
        'Always distinguish:\n\nRisk marker from injury marker.\n\nLDL and triglycerides = cardiovascular risk.\n\nCK-MB/troponin trends = myocardial injury.\n\nA marker that falls and then rises again with recurrent chest pain deserves immediate attention.',
    }),
  },

  // ── Q62 — Health Promotion & Maintenance / Lipids — HDL ───────────
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN reviews a lipid profile with a client. Which HDL cholesterol value is generally considered protective against cardiovascular disease?',
    options: [
      '28 mg/dL.',
      '38 mg/dL.',
      '48 mg/dL.',
      '65 mg/dL.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'High-density lipoprotein cholesterol participates in reverse cholesterol transport, carrying cholesterol away from peripheral tissues toward the liver.\n\nHigher HDL values are generally associated with lower cardiovascular risk.\n\nAn HDL of approximately 60 mg/dL or higher has traditionally been considered a favorable cardiovascular finding.',
      correctLetter: 'D',
      correctOptionText: 'HDL 65 mg/dL.',
      correctExplanation:
        'This value is above 60 mg/dL and is generally considered favorable.\n\nHowever, the nurse should remember that cardiovascular risk is never determined by HDL alone. LDL, blood pressure, diabetes, smoking, age, kidney disease, family history, and other risk factors also contribute.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'HDL 28 mg/dL.',
          explanation: 'This is low and is associated with increased cardiovascular risk.',
        },
        {
          letter: 'B',
          text: 'HDL 38 mg/dL.',
          explanation: 'This remains relatively low and would not be considered strongly protective.',
        },
        {
          letter: 'C',
          text: 'HDL 48 mg/dL.',
          explanation:
            'This is better than the lower values but does not meet the commonly taught threshold of 60 mg/dL or higher for a particularly favorable HDL level.',
        },
      ],
      closestDistractor:
        'C. HDL 48 mg/dL is not dramatically low, but 65 mg/dL is clearly the more favorable value.',
      nclexKeysReasoning:
        'For basic NCLEX lipid recognition:\n\nLDL → lower is better.\n\nHDL → higher is generally better.\n\nHDL ≥60 mg/dL = favorable.',
    }),
  },

  // ── Q63 — Adult Health / Hematology — RBC Mass ────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which laboratory result should the LPN/LVN associate most closely with a reduced red blood cell mass when considered with a low hemoglobin and hematocrit?',
    options: [
      'RBC count 2.8 million/mm³.',
      'WBC count 8,000/mm³.',
      'Platelet count 240,000/mm³.',
      'INR 1.0.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'The complete blood count provides several measurements related to red blood cells.\n\nThe RBC count reflects the number of circulating erythrocytes.\n\nWhen the RBC count, hemoglobin, and hematocrit are all decreased, anemia or reduced red-cell mass is strongly supported.',
      correctLetter: 'A',
      correctOptionText: 'RBC count 2.8 million/mm³.',
      correctExplanation:
        'This value is substantially below the usual adult reference range.\n\nWhen paired with low hemoglobin and hematocrit, it supports decreased circulating red-cell mass.\n\nThe nurse should then consider the clinical cause, such as blood loss, nutritional deficiency, chronic kidney disease, marrow suppression, or increased RBC destruction.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'WBC 8,000/mm³.',
          explanation:
            'This is within a commonly accepted normal adult range and reflects white blood cells, not red-cell mass.',
        },
        {
          letter: 'C',
          text: 'Platelets 240,000/mm³.',
          explanation: 'This is a normal platelet count and primarily relates to hemostasis.',
        },
        {
          letter: 'D',
          text: 'INR 1.0.',
          explanation:
            'This is approximately normal in a client not receiving warfarin and reflects clotting function, not RBC quantity.',
        },
      ],
      closestDistractor:
        'None. Only the RBC count directly measures the number of circulating erythrocytes.',
      nclexKeysReasoning:
        'CBC components answer different questions:\n\nRBC/Hgb/Hct → oxygen-carrying red cells.\n\nWBC → infection/immune response.\n\nPlatelets → clotting.',
    }),
  },

  // ── Q64 — Adult Health / Hematology — MCV Microcytic ──────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'A client has hemoglobin of 8.9 g/dL and an MCV of 68 fL. How should the LPN/LVN interpret the MCV?',
    options: [
      'The red blood cells are microcytic.',
      'The red blood cells are normocytic.',
      'The red blood cells are macrocytic.',
      'The client has polycythemia.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Mean corpuscular volume measures the average size of circulating red blood cells.\n\nA commonly used reference range is approximately 80–100 fL.\n\nMCV below about 80 fL indicates microcytosis.\n\nMCV above about 100 fL indicates macrocytosis.',
      correctLetter: 'A',
      correctOptionText: 'The red blood cells are microcytic.',
      correctExplanation:
        'An MCV of 68 fL means the RBCs are smaller than normal.\n\nMicrocytic anemia is classically associated with iron deficiency, although other causes include thalassemia and certain chronic disease patterns.\n\nThe hemoglobin of 8.9 g/dL confirms that anemia is present.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Normocytic.',
          explanation: 'Normocytic red cells have an MCV approximately between 80 and 100 fL.',
        },
        {
          letter: 'C',
          text: 'Macrocytic.',
          explanation: 'Macrocytic cells generally have an MCV above 100 fL.',
        },
        {
          letter: 'D',
          text: 'Polycythemia.',
          explanation:
            'Polycythemia refers to increased red-cell mass, usually accompanied by increased hemoglobin and hematocrit. This client is anemic.',
        },
      ],
      closestDistractor:
        'B. A client can have anemia with normal-sized cells, but an MCV of 68 clearly establishes microcytosis.',
      nclexKeysReasoning:
        'MCV shortcut:\n\n<80 = microcytic.\n\n80–100 = normocytic.\n\n>100 = macrocytic.',
    }),
  },

  // ── Q65 — Adult Health / Hematology — B12 Deficiency ──────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client has fatigue, glossitis, paresthesia of the feet, and an MCV of 112 fL. Which laboratory abnormality should the LPN/LVN anticipate?',
    options: [
      'Decreased vitamin B12 level.',
      'Increased serum potassium.',
      'Decreased troponin.',
      'Increased BNP.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Vitamin B12 deficiency produces a macrocytic, often megaloblastic anemia because impaired DNA synthesis interferes with normal RBC maturation.\n\nUnlike uncomplicated folate deficiency, vitamin B12 deficiency can cause neurological manifestations.',
      correctLetter: 'A',
      correctOptionText: 'Decreased vitamin B12 level.',
      correctExplanation:
        'The MCV of 112 fL demonstrates macrocytosis.\n\nFatigue is consistent with anemia.\n\nGlossitis can occur with megaloblastic anemia.\n\nThe paresthesias are especially important because neurological symptoms such as numbness, tingling, gait disturbance, impaired vibration sensation, and cognitive changes may occur with vitamin B12 deficiency.\n\nUntreated neurological injury may become irreversible.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Increased potassium.',
          explanation: 'Hyperkalemia does not explain macrocytic anemia with glossitis and neuropathy.',
        },
        {
          letter: 'C',
          text: 'Decreased troponin.',
          explanation: 'Troponin is a cardiac injury marker and is unrelated to the client\'s presentation.',
        },
        {
          letter: 'D',
          text: 'Increased BNP.',
          explanation: 'BNP reflects ventricular wall stretch and does not explain macrocytic anemia.',
        },
      ],
      closestDistractor:
        'None. Macrocytosis plus neurological symptoms strongly points toward vitamin B12 deficiency.',
      nclexKeysReasoning:
        'Macrocytic anemia + neurological symptoms = think B12.\n\nMacrocytic anemia without neurological findings may also make you consider folate deficiency.',
    }),
  },

  // ── Q66 — Adult Health / Infection — Procalcitonin ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for a client with suspected systemic bacterial infection. Which interpretation of an elevated procalcitonin level is appropriate?',
    options: [
      'It can support the presence of significant bacterial infection when interpreted with the clinical findings.',
      'It confirms myocardial infarction.',
      'It is specific for viral infection.',
      'It directly measures renal filtration.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Procalcitonin is a biomarker that may rise during systemic bacterial infection.\n\nIt can be useful as one component of evaluating suspected bacterial sepsis and may also help guide antibiotic decisions in selected clinical situations.\n\nIt should never be interpreted in isolation.',
      correctLetter: 'A',
      correctOptionText: 'It can support significant bacterial infection when interpreted with clinical findings.',
      correctExplanation:
        'An elevated procalcitonin can strengthen concern for systemic bacterial infection, especially when the client also has fever, hypotension, altered mental status, tachypnea, or other sepsis findings.\n\nHowever, the nurse should not treat procalcitonin as a stand-alone diagnostic test.\n\nClinical assessment, cultures, imaging, CBC results, lactate, organ-function tests, and other data remain important.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'It confirms myocardial infarction.',
          explanation: 'Troponin is the preferred biomarker for myocardial injury.',
        },
        {
          letter: 'C',
          text: 'It is specific for viral infection.',
          explanation: 'Procalcitonin is more commonly associated with bacterial infection than uncomplicated viral illness.',
        },
        {
          letter: 'D',
          text: 'It directly measures renal filtration.',
          explanation: 'Creatinine and estimated GFR are used to evaluate renal filtration.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Biomarkers support diagnoses; they usually do not replace clinical judgment.\n\nProcalcitonin + bacterial clinical picture = stronger suspicion of bacterial infection.',
    }),
  },

  // ── Q67 — Safety and Infection Control / Specimen Collection ───────
  {
    category: 'Safety and Infection Control',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'medium',
    questionText:
      'A client with suspected sepsis has prescriptions for blood cultures and IV antibiotics. Which action should the LPN/LVN recognize as appropriate when it does not delay urgent treatment?',
    options: [
      'Obtain the prescribed blood cultures before the first antibiotic dose.',
      'Wait until several antibiotic doses have been administered before obtaining cultures.',
      'Obtain cultures only if the WBC count exceeds 20,000/mm³.',
      'Refrigerate the blood culture specimens for 24 hours before sending them to the laboratory.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Blood cultures are most useful when obtained before antimicrobial therapy because antibiotics can reduce the number of circulating organisms and decrease culture yield.\n\nHowever, obtaining cultures must not cause a harmful delay in urgently needed antibiotics.',
      correctLetter: 'A',
      correctOptionText: 'Obtain blood cultures before the first antibiotic dose when doing so does not delay treatment.',
      correctExplanation:
        'This improves the likelihood of identifying the causative organism.\n\nIdentifying the pathogen allows antimicrobial therapy to be narrowed or adjusted once susceptibility information becomes available.\n\nCorrect specimen technique is essential because contamination can create misleading results.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Wait until several antibiotic doses have been given.',
          explanation: 'This may reduce culture sensitivity and make identification of the organism more difficult.',
        },
        {
          letter: 'C',
          text: 'Obtain cultures only when WBC exceeds 20,000/mm³.',
          explanation:
            'Sepsis can occur with a normal, elevated, or low WBC count.\n\nA WBC threshold is not required before obtaining prescribed cultures.',
        },
        {
          letter: 'D',
          text: 'Refrigerate specimens for 24 hours.',
          explanation: 'Blood cultures should be transported and processed according to laboratory protocol rather than deliberately delayed.',
        },
      ],
      closestDistractor:
        'B. Antibiotics are essential and should not be delayed unnecessarily, but when cultures can be obtained promptly, obtaining them first improves diagnostic yield.',
      nclexKeysReasoning:
        'Sequence:\n\nCultures first if immediately obtainable → antibiotics promptly.\n\nDo not delay life-saving antimicrobial treatment simply to chase specimens.',
    }),
  },

  // ── Q68 — Adult Health / Renal — Urine Specific Gravity ─────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which urine specific gravity is within the commonly accepted normal range?',
    options: [
      '1.001.',
      '1.015.',
      '1.040.',
      '1.055.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Urine specific gravity estimates urine concentration compared with water.\n\nA commonly used reference range is approximately 1.005–1.030.\n\nLow values suggest dilute urine.\n\nHigh values indicate concentrated urine.',
      correctLetter: 'B',
      correctOptionText: '1.015.',
      correctExplanation:
        'This falls comfortably within the commonly accepted range.\n\nIt represents urine that is neither excessively dilute nor highly concentrated.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '1.001.',
          explanation:
            'This is very dilute and may occur with excessive water intake, diabetes insipidus, or impaired renal concentrating ability.',
        },
        {
          letter: 'C',
          text: '1.040.',
          explanation:
            'This is more concentrated than the usual reference range.\n\nPossible causes include dehydration or increased solutes in the urine.',
        },
        {
          letter: 'D',
          text: '1.055.',
          explanation: 'This is markedly concentrated and would require further evaluation.',
        },
      ],
      closestDistractor:
        'A. Values close to 1.000 may seem plausible because water has a specific gravity near 1.000, but normal urine is usually more concentrated.',
      nclexKeysReasoning:
        'Remember:\n\n1.005–1.030 is a useful general range.\n\nLow = dilute.\n\nHigh = concentrated.',
    }),
  },

  // ── Q69 — Adult Health / Endocrine — Diabetes Insipidus ─────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'A client with diabetes insipidus produces large amounts of urine. Which laboratory pattern should the LPN/LVN expect?',
    options: [
      'Urine specific gravity 1.002 with increasing serum sodium.',
      'Urine specific gravity 1.030 with decreasing serum sodium.',
      'Concentrated urine with hyponatremia.',
      'High urine osmolality with fluid overload.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Diabetes insipidus results from deficient ADH action or reduced renal responsiveness to ADH.\n\nThe kidneys cannot conserve free water effectively.\n\nTherefore, the client excretes large volumes of extremely dilute urine.\n\nAs free water is lost, serum sodium and serum osmolality may rise.',
      correctLetter: 'A',
      correctOptionText: 'Urine specific gravity 1.002 with increasing serum sodium.',
      correctExplanation:
        'The very low urine specific gravity indicates dilute urine.\n\nAt the same time, increasing serum sodium demonstrates that the body is losing more water than sodium.\n\nIf losses continue, the client can develop severe dehydration, tachycardia, hypotension, neurological changes, and hypovolemic shock.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Concentrated urine with falling sodium.',
          explanation: 'This pattern more closely resembles SIADH, in which excess ADH causes water retention.',
        },
        {
          letter: 'C',
          text: 'Concentrated urine with hyponatremia.',
          explanation: 'Again, this is characteristic of SIADH rather than diabetes insipidus.',
        },
        {
          letter: 'D',
          text: 'High urine osmolality with fluid overload.',
          explanation: 'DI causes very dilute urine and volume depletion, not fluid overload.',
        },
      ],
      closestDistractor:
        'B. SIADH and DI are frequently paired because they demonstrate opposite patterns.',
      nclexKeysReasoning:
        'DI:\n\nUrine dilute.\n\nUrine volume high.\n\nSerum sodium may rise.\n\nThink: water is leaving the body.',
    }),
  },

  // ── Q70 — Adult Health / Endocrine — SIADH ─────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'Which laboratory pattern is most consistent with SIADH?',
    options: [
      'Serum sodium 119 mEq/L with concentrated urine.',
      'Serum sodium 152 mEq/L with very dilute urine.',
      'Serum sodium 140 mEq/L with glucose 96 mg/dL.',
      'Serum potassium 2.8 mEq/L with dilute urine.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'SIADH causes excessive ADH effect.\n\nThe kidneys retain free water, diluting serum sodium and decreasing serum osmolality.\n\nDespite the diluted blood, the urine remains inappropriately concentrated because water continues to be reabsorbed.',
      correctLetter: 'A',
      correctOptionText: 'Sodium 119 mEq/L with concentrated urine.',
      correctExplanation:
        'The severe hyponatremia strongly supports dilution from excessive water retention.\n\nThe concentrated urine further supports inappropriate ADH activity.\n\nA sodium of 119 mEq/L also creates risk for cerebral edema, confusion, seizures, decreased consciousness, and other neurological complications.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 152 with very dilute urine.',
          explanation: 'This is the classic opposite pattern and points toward diabetes insipidus.',
        },
        {
          letter: 'C',
          text: 'Sodium 140 and glucose 96.',
          explanation: 'These are normal values and do not support SIADH.',
        },
        {
          letter: 'D',
          text: 'Potassium 2.8 with dilute urine.',
          explanation: 'This represents hypokalemia but does not identify SIADH.',
        },
      ],
      closestDistractor:
        'B. Both SIADH and DI involve ADH regulation, but their findings are reversed.',
      nclexKeysReasoning:
        'SIADH = water retained.\n\nTherefore:\n\nSerum gets diluted → sodium falls.\n\nUrine stays concentrated.',
    }),
  },

  // ── Q71 — Adult Health / GI — Pancreatitis Amylase ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client reports severe epigastric pain radiating to the back. Which laboratory finding can support suspected acute pancreatitis when interpreted with lipase and the clinical presentation?',
    options: [
      'Elevated serum amylase.',
      'Decreased INR.',
      'Elevated TSH.',
      'Decreased BNP.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Amylase and lipase are pancreatic enzymes that may rise during acute pancreatic inflammation.\n\nLipase is generally more pancreas-specific and remains elevated longer, but amylase can still support the diagnosis when interpreted alongside the clinical presentation.',
      correctLetter: 'A',
      correctOptionText: 'Elevated serum amylase.',
      correctExplanation:
        'Acute pancreatitis commonly presents with severe epigastric pain that may radiate to the back, nausea, vomiting, and abdominal tenderness.\n\nAn elevated amylase can support pancreatic inflammation.\n\nHowever, amylase is not completely pancreas-specific because salivary and other conditions may also increase it.\n\nTherefore, lipase and clinical findings provide important additional information.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Decreased INR.',
          explanation: 'INR evaluates clotting and does not support acute pancreatitis.',
        },
        {
          letter: 'C',
          text: 'Elevated TSH.',
          explanation: 'This relates to thyroid function.',
        },
        {
          letter: 'D',
          text: 'Decreased BNP.',
          explanation: 'BNP relates to ventricular wall stretch and heart failure.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Pancreatitis:\n\nLipase = more specific.\n\nAmylase = can also rise.\n\nAlways correlate enzymes with the clinical picture.',
    }),
  },

  // ── Q72 — Adult Health / Liver — Biliary Obstruction ───────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client has jaundice and suspected biliary obstruction. Which laboratory value may be significantly elevated?',
    options: [
      'Alkaline phosphatase.',
      'Troponin.',
      'TSH.',
      'Hemoglobin A1C.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Alkaline phosphatase is found in several tissues, including the liver and bone.\n\nA marked elevation may occur when bile flow is obstructed.\n\nWhen interpreted together with bilirubin and other hepatic studies, alkaline phosphatase can support a cholestatic or obstructive process.',
      correctLetter: 'A',
      correctOptionText: 'Alkaline phosphatase.',
      correctExplanation:
        'Biliary obstruction interferes with normal bile drainage.\n\nThis commonly causes a cholestatic laboratory pattern that may include elevated alkaline phosphatase and bilirubin.\n\nThe nurse should correlate laboratory findings with manifestations such as jaundice, dark urine, pale stools, pruritus, and right-upper-quadrant discomfort.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Troponin.',
          explanation: 'Troponin reflects myocardial injury.',
        },
        {
          letter: 'C',
          text: 'TSH.',
          explanation: 'TSH assesses thyroid regulation.',
        },
        {
          letter: 'D',
          text: 'Hemoglobin A1C.',
          explanation: 'A1C estimates longer-term glucose control.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Think biliary obstruction:\n\nBile cannot flow → alkaline phosphatase and bilirubin may rise.',
    }),
  },

  // ── Q73 — Adult Health / Liver — PT/INR ────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A client with advanced liver disease develops bruising and bleeding from the gums. Which laboratory finding is most concerning?',
    options: [
      'Prolonged PT/INR.',
      'HDL 62 mg/dL.',
      'Sodium 140 mEq/L.',
      'Glucose 92 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'The liver synthesizes many proteins required for coagulation.\n\nAs hepatic synthetic function worsens, clotting-factor production decreases.\n\nThis can prolong PT/INR and increase the risk for clinically significant bleeding.',
      correctLetter: 'A',
      correctOptionText: 'Prolonged PT/INR.',
      correctExplanation:
        'This directly supports impaired coagulation in a client with advanced liver disease.\n\nThe presence of bruising and gum bleeding demonstrates that the laboratory abnormality is already clinically significant.\n\nThe nurse should assess for additional bleeding, including gastrointestinal bleeding, hematuria, petechiae, neurologic changes, and signs of hemodynamic compromise.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'HDL 62 mg/dL.',
          explanation: 'This is a favorable lipid value and is unrelated to the bleeding.',
        },
        {
          letter: 'C',
          text: 'Sodium 140 mEq/L.',
          explanation: 'This is within the normal range.',
        },
        {
          letter: 'D',
          text: 'Glucose 92 mg/dL.',
          explanation: 'This is within a normal fasting range.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Advanced liver disease affects more than AST and ALT.\n\nWhen asking about function, remember:\n\nAlbumin and PT/INR.\n\nBleeding + prolonged INR = impaired hepatic clotting-factor synthesis.',
    }),
  },

  // ── Q74 — Pharmacology / Medication Toxicity — Acetaminophen ───────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'A client is admitted after taking a large amount of acetaminophen. Which laboratory studies are particularly important to monitor?',
    options: [
      'Serum acetaminophen concentration and liver function tests.',
      'Troponin and BNP only.',
      'TSH and free T4.',
      'Calcium and magnesium only.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Acetaminophen overdose can produce severe hepatic injury because toxic metabolites accumulate when normal metabolic pathways become overwhelmed.\n\nThe serum acetaminophen concentration, timing of ingestion, and hepatic laboratory studies are crucial in evaluating toxicity.',
      correctLetter: 'A',
      correctOptionText: 'Serum acetaminophen concentration and liver function tests.',
      correctExplanation:
        'The acetaminophen concentration helps determine toxicity risk when interpreted with the time since ingestion.\n\nLiver tests such as AST and ALT are monitored because hepatocellular injury can develop.\n\nPT/INR, bilirubin, glucose, renal function, and other studies may also become important in severe toxicity because acute liver failure can impair coagulation, glucose regulation, and multiorgan function.\n\nN-acetylcysteine may be administered as the antidote according to the clinical situation.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Troponin and BNP only.',
          explanation: 'These evaluate cardiac injury and heart failure and do not adequately assess acetaminophen toxicity.',
        },
        {
          letter: 'C',
          text: 'TSH and free T4.',
          explanation: 'These evaluate thyroid function.',
        },
        {
          letter: 'D',
          text: 'Calcium and magnesium only.',
          explanation:
            'These electrolytes may be useful in selected clinical situations but do not assess the principal toxicity from acetaminophen overdose.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Acetaminophen overdose = think liver.\n\nMonitor:\n\nDrug level.\n\nAST/ALT.\n\nCoagulation.\n\nOverall hepatic function.',
    }),
  },

  // ── Q75 — Pharmacology / Cardiovascular Meds — Digoxin ─────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory values before administering digoxin. Which result creates the greatest concern for increased digoxin toxicity risk?',
    options: [
      'Potassium 2.8 mEq/L.',
      'Sodium 139 mEq/L.',
      'Calcium 9.2 mg/dL.',
      'Glucose 102 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Hypokalemia increases sensitivity to digoxin.\n\nPotassium and digoxin interact at the sodium-potassium ATPase pump.\n\nWhen potassium is depleted, digoxin binding increases, making toxicity more likely even when the digoxin concentration is not dramatically elevated.',
      correctLetter: 'A',
      correctOptionText: 'Potassium 2.8 mEq/L.',
      correctExplanation:
        'This is significant hypokalemia.\n\nThe client is at increased risk for digoxin-associated dysrhythmias and other toxicity manifestations.\n\nBefore administering digoxin, the LPN/LVN should also assess the apical pulse and monitor for nausea, vomiting, anorexia, visual disturbances, confusion, and bradycardia.\n\nRenal function is also important because digoxin is substantially eliminated by the kidneys.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 139 mEq/L.',
          explanation: 'This is normal.',
        },
        {
          letter: 'C',
          text: 'Calcium 9.2 mg/dL.',
          explanation: 'This is within the commonly accepted range.',
        },
        {
          letter: 'D',
          text: 'Glucose 102 mg/dL.',
          explanation: 'This does not increase digoxin toxicity risk.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Digoxin + low potassium = danger.\n\nEspecially watch clients receiving loop or thiazide diuretics because they may lose potassium.',
    }),
  },

  // ── Q76 — Maternal & Newborn Health / Postpartum — RhIG ───────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews postpartum laboratory information for four clients. Which situation requires follow-up regarding Rho(D) immune globulin?',
    options: [
      'An unsensitized Rh-negative mother who delivered an Rh-positive newborn.',
      'An Rh-positive mother who delivered an Rh-positive newborn.',
      'An Rh-positive mother who delivered an Rh-negative newborn.',
      'An Rh-negative mother who is already sensitized to Rh(D).',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Rho(D) immune globulin prevents Rh-negative clients who have not already been sensitized from forming antibodies against Rh-positive red blood cells.\n\nThis protects future Rh-positive pregnancies from hemolytic disease caused by maternal anti-D antibodies.',
      correctLetter: 'A',
      correctOptionText: 'An unsensitized Rh-negative mother who delivered an Rh-positive newborn.',
      correctExplanation:
        'This is the classic postpartum indication.\n\nFetal Rh-positive blood may enter maternal circulation during delivery.\n\nRho(D) immune globulin helps prevent the maternal immune system from becoming sensitized.\n\nPostpartum administration is generally performed within the recommended time window after birth.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Rh-positive mother with Rh-positive newborn.',
          explanation: 'The mother is Rh positive and does not need prophylaxis against Rh(D) sensitization.',
        },
        {
          letter: 'C',
          text: 'Rh-positive mother with Rh-negative newborn.',
          explanation: 'Again, an Rh-positive mother does not require RhIG for Rh incompatibility prevention.',
        },
        {
          letter: 'D',
          text: 'Rh-negative mother already sensitized.',
          explanation:
            'Rho(D) immune globulin prevents sensitization; it does not remove antibodies after sensitization has already occurred.',
        },
      ],
      closestDistractor:
        'D. The mother is Rh negative, but the crucial word is already sensitized.',
      nclexKeysReasoning:
        'RhIG works for prevention, not reversal.\n\nThink:\n\nMother Rh-negative + unsensitized + fetal Rh-positive exposure = administer RhIG as indicated.',
    }),
  },

  // ── Q77 — Maternal & Newborn Health / Newborn — Jaundice ───────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'Which newborn finding requires the most immediate follow-up?',
    options: [
      'Total bilirubin increasing during the first 12 hours of life with visible jaundice.',
      'Mild jaundice beginning after the first 24 hours in an otherwise well newborn.',
      'Yellow-brown stools in a breastfed newborn.',
      'A newborn feeding every 2–3 hours.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Jaundice appearing within the first 24 hours after birth is considered abnormal and requires evaluation.\n\nEarly bilirubin elevation may indicate significant hemolysis, blood-group incompatibility, infection, or another pathological process.\n\nSevere unconjugated hyperbilirubinemia can cross the blood-brain barrier and produce acute bilirubin encephalopathy or kernicterus.',
      correctLetter: 'A',
      correctOptionText: 'Increasing bilirubin with visible jaundice at 12 hours.',
      correctExplanation:
        'The timing makes this finding concerning.\n\nPhysiological jaundice generally appears after the first 24 hours of life.\n\nEarly-onset jaundice requires prompt bilirubin measurement and investigation of the cause.\n\nTreatment such as phototherapy may be required based on gestational age, postnatal age in hours, bilirubin concentration, and risk factors.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Mild jaundice beginning after 24 hours.',
          explanation:
            'This may represent physiological jaundice in an otherwise healthy newborn, although bilirubin still requires appropriate monitoring.',
        },
        {
          letter: 'C',
          text: 'Yellow-brown stools.',
          explanation:
            'This is generally an expected transitional stool pattern and can indicate bilirubin is being excreted.',
        },
        {
          letter: 'D',
          text: 'Feeding every 2–3 hours.',
          explanation:
            'Frequent feeding is desirable because it supports hydration and stooling, which helps bilirubin elimination.',
        },
      ],
      closestDistractor:
        'B. Both involve jaundice, but timing changes the priority.\n\nBefore 24 hours = pathologic until evaluated.',
      nclexKeysReasoning:
        'Newborn jaundice question?\n\nLook at the baby\'s age in hours.\n\nJaundice during the first 24 hours = report promptly.',
    }),
  },

  // ── Q78 — Pediatrics / Environmental Health — Lead ─────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'A child\'s venous blood lead level is reported as 6 mcg/dL. Which interpretation by the LPN/LVN is appropriate?',
    options: [
      'No follow-up is needed because the value is below 10 mcg/dL.',
      'The value is above the current blood lead reference value supplied in the question and requires appropriate follow-up.',
      'The result confirms severe acute lead poisoning.',
      'The value is considered an optimal childhood level.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'There is no known safe level of lead exposure in children.\n\nThe blood lead reference value is used to identify children whose blood lead concentrations are higher than those of most children and who may benefit from environmental investigation, education, repeat testing, and other follow-up.',
      correctLetter: 'B',
      correctOptionText: 'The level requires appropriate follow-up.',
      correctExplanation:
        'A venous lead concentration of 6 mcg/dL is above the 3.5 mcg/dL reference value provided for this bank.\n\nThis does not mean the child has severe acute poisoning, but it does indicate meaningful lead exposure.\n\nFollow-up may include identifying exposure sources, nutritional counseling, developmental surveillance, repeat testing, and public-health interventions according to local guidance.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'No follow-up because it is below 10.',
          explanation:
            'The historical 10 mcg/dL threshold should not be used to dismiss lower exposures.\n\nLead can affect neurodevelopment at lower concentrations.',
        },
        {
          letter: 'C',
          text: 'Severe acute lead poisoning.',
          explanation:
            'A level of 6 mcg/dL indicates exposure but is far below levels usually associated with severe acute toxicity.',
        },
        {
          letter: 'D',
          text: 'Optimal level.',
          explanation: 'No detectable lead exposure is considered desirable.',
        },
      ],
      closestDistractor:
        'A. Older educational materials may still mention 10 mcg/dL, making this a realistic distractor.',
      nclexKeysReasoning:
        'For lead questions:\n\nDo not memorize outdated \"safe\" cutoffs.\n\nUse the reference value supplied by the question or current guidance.\n\nAnd remember: no lead exposure is considered beneficial or truly safe.',
    }),
  },

  // ── Q79 — Fundamentals / Intake & Output — Urine Output ────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews hourly urine output for four adult clients. Which finding requires priority assessment?',
    options: [
      '65 mL/hr.',
      '50 mL/hr.',
      '40 mL/hr.',
      '15 mL/hr for the past 2 hours in a client whose blood pressure is falling.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'Urine output is an important indicator of kidney perfusion and overall circulation.\n\nA commonly used adult clinical benchmark is at least approximately 30 mL/hr, although weight-based assessment of at least about 0.5 mL/kg/hr is often more precise.\n\nPersistent oliguria accompanied by hypotension raises concern for inadequate renal perfusion and possible shock.',
      correctLetter: 'D',
      correctOptionText: '15 mL/hr for 2 hours with falling blood pressure.',
      correctExplanation:
        'The combination is much more concerning than the urine volume alone.\n\nThe kidneys require adequate perfusion pressure to produce urine.\n\nDeclining blood pressure plus oliguria suggests that circulating volume or cardiac output may be inadequate.\n\nThe LPN/LVN should assess vital signs, mental status, skin perfusion, intake and output, bladder status, and other evidence of shock and promptly report the findings.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '65 mL/hr.',
          explanation: 'This is adequate output for most adults.',
        },
        {
          letter: 'B',
          text: '50 mL/hr.',
          explanation: 'This is also an acceptable hourly output.',
        },
        {
          letter: 'C',
          text: '40 mL/hr.',
          explanation: 'This remains above the commonly used minimum clinical benchmark.',
        },
      ],
      closestDistractor:
        'C. Forty milliliters per hour may appear relatively low compared with the higher choices, but it remains adequate for many adults.',
      nclexKeysReasoning:
        'Urine output is not just a kidney number.\n\nIt is also a perfusion sign.\n\nLow urine output + falling BP = worry about circulation.',
    }),
  },

  // ── Q80 — Critical Care / Hemodynamic Monitoring — CVP ─────────────
  {
    category: 'Critical Care',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for a client whose hemodynamic values are being monitored by the RN. Which interpretation of an increasing central venous pressure is most appropriate?',
    options: [
      'It may indicate increasing right-sided filling pressure or fluid volume and must be interpreted with the client\'s overall condition.',
      'It confirms acute myocardial infarction.',
      'It directly measures left ventricular ejection fraction.',
      'It is used primarily to diagnose hypoglycemia.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Central venous pressure reflects pressure in the thoracic vena cava near the right atrium and provides information about right-sided cardiac filling pressure.\n\nCVP is influenced by circulating volume, right ventricular function, venous tone, intrathoracic pressure, and mechanical ventilation.\n\nTherefore, the number should never be interpreted in isolation.',
      correctLetter: 'A',
      correctOptionText: 'Increasing CVP may indicate increased right-sided filling pressure or fluid volume and requires clinical correlation.',
      correctExplanation:
        'An increasing CVP may occur with fluid overload, right-sided heart failure, impaired right ventricular function, pulmonary hypertension, cardiac tamponade, or increased intrathoracic pressure.\n\nThe nurse should correlate CVP changes with blood pressure, heart rate, lung sounds, edema, jugular venous distention, urine output, oxygenation, and the client\'s overall hemodynamic condition.\n\nFor example, a rising CVP with crackles and edema may support volume overload, while a rising CVP with hypotension and jugular venous distention may raise concern for obstructive or right-sided cardiac dysfunction.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'It confirms acute myocardial infarction.',
          explanation:
            'Myocardial infarction is diagnosed using the clinical presentation, ECG findings, and cardiac biomarkers such as troponin.\n\nCVP alone does not diagnose MI.',
        },
        {
          letter: 'C',
          text: 'It directly measures left ventricular ejection fraction.',
          explanation:
            'Ejection fraction is generally determined by cardiac imaging such as echocardiography.\n\nCVP reflects right-sided filling pressure, not left ventricular ejection fraction.',
        },
        {
          letter: 'D',
          text: 'It diagnoses hypoglycemia.',
          explanation:
            'Blood glucose measurements are used to diagnose hypoglycemia.\n\nCVP has no direct role in glucose assessment.',
        },
      ],
      closestDistractor:
        'B. Cardiac conditions can alter CVP, but CVP is a hemodynamic measurement rather than a specific diagnostic test for myocardial infarction.',
      nclexKeysReasoning:
        'Do not treat CVP like a stand-alone diagnosis.\n\nThink:\n\nCVP = right-sided filling pressure clue.\n\nThen combine it with the whole patient:\n\nVolume status.\n\nBlood pressure.\n\nJVD.\n\nEdema.\n\nLung findings.\n\nPerfusion.',
    }),
  },

  // ═══════════════════════════════════════════════════════════════════
  // BATCH 5: Q81–Q100
  // ═══════════════════════════════════════════════════════════════════

  // ── Q81 — Adult Health / Cardiovascular — Lipid Risk ───────────────
  {
    category: 'Adult Health',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews laboratory results for four clients. Which lipid profile reflects the greatest cardiovascular risk?',
    options: [
      'LDL 82 mg/dL, HDL 68 mg/dL, triglycerides 110 mg/dL.',
      'LDL 96 mg/dL, HDL 62 mg/dL, triglycerides 124 mg/dL.',
      'LDL 188 mg/dL, HDL 31 mg/dL, triglycerides 246 mg/dL.',
      'LDL 105 mg/dL, HDL 58 mg/dL, triglycerides 138 mg/dL.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A lipid profile evaluates several factors associated with atherosclerotic cardiovascular disease.\n\nFor NCLEX purposes:\n\nHigher LDL generally increases atherosclerotic risk.\n\nLower HDL is generally unfavorable.\n\nElevated triglycerides add additional cardiovascular and metabolic risk.\n\nThe combination of multiple unfavorable lipid values is more concerning than one mildly abnormal value.',
      correctLetter: 'C',
      correctOptionText: 'LDL 188 mg/dL, HDL 31 mg/dL, triglycerides 246 mg/dL.',
      correctExplanation:
        'This client has an unfavorable pattern across all three major components.\n\nThe LDL is markedly elevated and promotes deposition of cholesterol within arterial walls. Over time, this contributes to plaque formation, narrowing of arteries, and increased risk for myocardial infarction, stroke, and peripheral arterial disease.\n\nThe HDL is low. HDL participates in reverse cholesterol transport, so a low HDL provides less of the favorable association seen with higher HDL levels.\n\nThe triglyceride level is also elevated. Although triglycerides are interpreted in the context of the entire cardiovascular and metabolic picture, this additional abnormality further worsens the overall profile.\n\nThis client therefore has substantially greater cardiovascular risk than the other clients listed.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'LDL 82 mg/dL, HDL 68 mg/dL, triglycerides 110 mg/dL.',
          explanation:
            'This is a favorable lipid pattern.\n\nThe LDL is below 100 mg/dL, the HDL is above 60 mg/dL, and triglycerides are below 150 mg/dL.',
        },
        {
          letter: 'B',
          text: 'LDL 96 mg/dL, HDL 62 mg/dL, triglycerides 124 mg/dL.',
          explanation:
            'These are also generally favorable values.\n\nThere is no major lipid abnormality requiring priority risk counseling based on these values alone.',
        },
        {
          letter: 'D',
          text: 'LDL 105 mg/dL, HDL 58 mg/dL, triglycerides 138 mg/dL.',
          explanation:
            'The LDL is slightly above the generally desirable value of less than 100 mg/dL, but the overall profile is much less concerning than option C.',
        },
      ],
      closestDistractor:
        'D. The LDL is not optimal, but it represents only a mild abnormality. Option C has severe LDL elevation plus low HDL plus hypertriglyceridemia.',
      nclexKeysReasoning:
        'When several lipid values are shown, assess the whole pattern.\n\nHigh LDL + low HDL + high triglycerides = highest cardiovascular risk.',
    }),
  },

  // ── Q82 — Critical Care / Perfusion — Lactate Trend ────────────────
  {
    category: 'Critical Care',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews serial lactate values for a client being treated for shock. Which trend requires the most immediate follow-up?',
    options: [
      'Lactate decreases from 4.8 to 2.1 mmol/L while blood pressure improves.',
      'Lactate remains at 1.4 mmol/L and urine output is adequate.',
      'Lactate increases from 2.8 to 5.6 mmol/L while the client becomes increasingly confused and hypotensive.',
      'Lactate decreases from 3.0 to 1.9 mmol/L after treatment.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Lactate may increase when tissues are inadequately perfused and cannot receive sufficient oxygen for normal aerobic metabolism.\n\nIn shock, serial lactate measurements can help evaluate whether tissue perfusion is improving or deteriorating.\n\nA rising lactate accompanied by worsening hypotension and neurological changes suggests inadequate resuscitation and progressive tissue hypoperfusion.',
      correctLetter: 'C',
      correctOptionText: 'Lactate increases from 2.8 to 5.6 mmol/L while the client becomes increasingly confused and hypotensive.',
      correctExplanation:
        'The trend is moving in the wrong direction.\n\nThe lactate has nearly doubled rather than decreasing with treatment. At the same time, the client\'s blood pressure is falling and neurological status is worsening.\n\nConfusion can indicate impaired cerebral perfusion, while hypotension indicates that systemic circulation is inadequate.\n\nTogether, these findings suggest worsening shock and possible progression toward organ dysfunction.\n\nThe LPN/LVN should immediately assess the client\'s vital signs, oxygenation, mental status, urine output, peripheral perfusion, and promptly report the deterioration to the RN/provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Lactate decreases from 4.8 to 2.1 mmol/L while blood pressure improves.',
          explanation:
            'This is a favorable treatment response.\n\nThe declining lactate suggests improving tissue perfusion, and the improved blood pressure supports that interpretation.',
        },
        {
          letter: 'B',
          text: 'Lactate 1.4 mmol/L with adequate urine output.',
          explanation:
            'This value is within many laboratories\' normal reference ranges and is accompanied by evidence of adequate renal perfusion.',
        },
        {
          letter: 'D',
          text: 'Lactate decreases from 3.0 to 1.9 mmol/L.',
          explanation:
            'This also suggests improvement.\n\nThe treatment appears to be restoring tissue perfusion.',
        },
      ],
      closestDistractor:
        'A. The original lactate was higher than in option C, but the trend is improving.\n\nNCLEX often tests whether the student focuses only on the highest number rather than recognizing the direction of change.',
      nclexKeysReasoning:
        'For shock:\n\nLactate falling = generally improving perfusion.\n\nLactate rising + hypotension + confusion = worsening shock.\n\nTrend beats isolated number.',
    }),
  },

  // ── Q83 — Adult Health / Hematology — Polycythemia Vera ────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which laboratory pattern should the LPN/LVN expect in a client with polycythemia vera?',
    options: [
      'Decreased hemoglobin and decreased hematocrit.',
      'Increased hemoglobin and increased hematocrit.',
      'Decreased platelet count with decreased hematocrit.',
      'Decreased RBC count with increased MCV.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Polycythemia vera is a myeloproliferative disorder characterized by excessive production of red blood cells.\n\nThe increased red-cell mass causes elevations in hemoglobin and hematocrit and can substantially increase blood viscosity.\n\nThe resulting hyperviscosity raises the risk for thrombosis.',
      correctLetter: 'B',
      correctOptionText: 'Increased hemoglobin and increased hematocrit.',
      correctExplanation:
        'This is the expected laboratory pattern.\n\nBecause the bone marrow produces excessive red blood cells, both hemoglobin concentration and hematocrit rise.\n\nThe blood becomes more viscous, which can impair blood flow and increase the risk for complications such as deep vein thrombosis, stroke, myocardial infarction, and other thrombotic events.\n\nClients may also experience headache, dizziness, visual disturbances, pruritus, or a ruddy complexion.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Decreased hemoglobin and hematocrit.',
          explanation: 'This pattern indicates anemia rather than polycythemia.',
        },
        {
          letter: 'C',
          text: 'Decreased platelet count with decreased hematocrit.',
          explanation: 'This does not represent the characteristic increase in red-cell mass.',
        },
        {
          letter: 'D',
          text: 'Decreased RBC count with increased MCV.',
          explanation:
            'A reduced RBC count suggests anemia, while elevated MCV suggests macrocytosis.\n\nNeither is characteristic of polycythemia vera.',
        },
      ],
      closestDistractor:
        'None. Increased red-cell mass is the defining laboratory feature.',
      nclexKeysReasoning:
        'Polycythemia = too many red blood cells.\n\nTherefore:\n\nRBC ↑\nHemoglobin ↑\nHematocrit ↑\nViscosity ↑\nThrombosis risk ↑',
    }),
  },

  // ── Q84 — Adult Health / Hematology — B12 Deficiency Anemia ────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client reports fatigue, glossitis, numbness of the feet, and difficulty maintaining balance. Which laboratory pattern is most consistent with vitamin B12 deficiency anemia?',
    options: [
      'Hemoglobin decreased, MCV increased, vitamin B12 decreased.',
      'Hemoglobin increased, MCV decreased, ferritin increased.',
      'Hemoglobin decreased, MCV decreased, vitamin B12 increased.',
      'Hemoglobin normal, MCV normal, platelet count decreased.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Vitamin B12 deficiency causes impaired DNA synthesis and produces a macrocytic, often megaloblastic anemia.\n\nNeurological manifestations distinguish B12 deficiency from many other common nutritional anemias.',
      correctLetter: 'A',
      correctOptionText: 'Hemoglobin decreased, MCV increased, vitamin B12 decreased.',
      correctExplanation:
        'The low hemoglobin confirms anemia.\n\nAn elevated MCV indicates that the red blood cells are abnormally large, which is characteristic of B12 deficiency.\n\nThe low vitamin B12 level supports the cause.\n\nThe neurological findings are particularly important. Numbness, paresthesias, balance impairment, gait abnormalities, and impaired vibration sensation can occur because B12 deficiency affects the nervous system.\n\nThis is clinically important because prolonged neurological injury may become irreversible even after the anemia is corrected.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Increased hemoglobin with decreased MCV.',
          explanation: 'This does not indicate anemia and the low MCV would point toward microcytosis rather than B12 deficiency.',
        },
        {
          letter: 'C',
          text: 'Low hemoglobin with low MCV.',
          explanation: 'This describes a microcytic anemia, more commonly associated with iron deficiency.',
        },
        {
          letter: 'D',
          text: 'Normal hemoglobin and MCV with thrombocytopenia.',
          explanation: 'This does not fit the client\'s macrocytic anemia and neurological symptoms.',
        },
      ],
      closestDistractor:
        'C. Both involve low hemoglobin, but MCV separates the likely causes.',
      nclexKeysReasoning:
        'Macrocytic anemia + neurological findings = strongly think vitamin B12 deficiency.',
    }),
  },

  // ── Q85 — Adult Health / Hematology — Iron Deficiency ──────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'Which laboratory pattern is most consistent with iron-deficiency anemia?',
    options: [
      'Ferritin decreased, serum iron decreased, total iron-binding capacity increased.',
      'Ferritin increased, serum iron increased, total iron-binding capacity decreased.',
      'Ferritin normal, serum iron increased, MCV increased.',
      'Ferritin increased, serum iron normal, hemoglobin increased.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Iron-deficiency anemia occurs when iron stores become depleted.\n\nSeveral iron studies work together to demonstrate this process:\n\nFerritin reflects stored iron.\n\nSerum iron reflects circulating iron.\n\nTotal iron-binding capacity indirectly reflects the amount of transferrin available to bind iron.\n\nIn iron deficiency, the body produces more transferrin in an attempt to capture available iron.',
      correctLetter: 'A',
      correctOptionText: 'Ferritin decreased, serum iron decreased, TIBC increased.',
      correctExplanation:
        'This is the classic iron-deficiency pattern.\n\nFerritin falls because stored iron is depleted.\n\nSerum iron falls because less iron is available in circulation.\n\nTIBC increases because the body increases production of transferrin-binding capacity in an attempt to capture more available iron.\n\nMCV commonly falls as iron deficiency progresses, resulting in microcytic red blood cells.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Ferritin increased and serum iron increased.',
          explanation: 'This indicates abundant rather than depleted iron stores and does not fit iron deficiency.',
        },
        {
          letter: 'C',
          text: 'Increased serum iron and increased MCV.',
          explanation: 'Macrocytosis suggests B12 or folate deficiency rather than iron deficiency.',
        },
        {
          letter: 'D',
          text: 'Increased ferritin and increased hemoglobin.',
          explanation: 'These findings do not support iron-deficiency anemia.',
        },
      ],
      closestDistractor: 'None. Option A provides the classic triad.',
      nclexKeysReasoning:
        'Iron deficiency:\n\nFerritin ↓\n\nSerum iron ↓\n\nTIBC ↑\n\nUsually:\n\nMCV ↓',
    }),
  },

  // ── Q86 — Adult Health / Coagulation — D-dimer ─────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A postoperative client develops unilateral calf swelling and tenderness. Which statement about an elevated D-dimer is most accurate?',
    options: [
      'It confirms deep vein thrombosis without additional testing.',
      'It indicates fibrin breakdown but is not specific for deep vein thrombosis.',
      'It confirms internal hemorrhage.',
      'It determines whether warfarin is therapeutic.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'D-dimer is produced when cross-linked fibrin is broken down.\n\nAn elevated level indicates that clot formation and fibrinolysis have occurred somewhere in the body.\n\nHowever, D-dimer is not specific for DVT or pulmonary embolism.\n\nIt may also rise after surgery, trauma, infection, pregnancy, inflammation, malignancy, and other conditions.',
      correctLetter: 'B',
      correctOptionText: 'It indicates fibrin breakdown but is not specific for DVT.',
      correctExplanation:
        'The client\'s unilateral calf swelling and tenderness raise concern for a deep vein thrombosis.\n\nAn elevated D-dimer may strengthen suspicion, but the result cannot independently prove that a DVT exists.\n\nA positive result generally requires interpretation with clinical probability and appropriate diagnostic imaging, such as venous ultrasonography.\n\nThe postoperative state itself can elevate D-dimer, further reducing its specificity in this client.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'It confirms DVT.',
          explanation:
            'This is incorrect because many conditions can increase D-dimer.\n\nIt is not a definitive diagnostic test for thrombosis.',
        },
        {
          letter: 'C',
          text: 'It confirms internal hemorrhage.',
          explanation: 'D-dimer reflects fibrin breakdown rather than directly diagnosing bleeding.',
        },
        {
          letter: 'D',
          text: 'It determines whether warfarin is therapeutic.',
          explanation: 'Warfarin is monitored primarily with PT/INR.',
        },
      ],
      closestDistractor:
        'A. This is a common NCLEX trap because D-dimer is strongly associated with DVT and PE questions.\n\nIt helps evaluate thrombosis but does not independently diagnose it.',
      nclexKeysReasoning:
        'D-dimer:\n\nNegative in a low-risk client can help rule out clot.\n\nPositive does not automatically prove clot.',
    }),
  },

  // ── Q87 — Adult Health / Infection — Neutrophils ───────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN reviews the differential white blood cell count for a client with fever and productive cough. Which finding is most consistent with an acute bacterial infection?',
    options: [
      'Increased neutrophils.',
      'Increased eosinophils.',
      'Decreased platelets.',
      'Increased hematocrit.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Neutrophils are major components of the body\'s response to many acute bacterial infections.\n\nNeutrophilia, especially when accompanied by increased immature neutrophils or bands, commonly supports bacterial infection.',
      correctLetter: 'A',
      correctOptionText: 'Increased neutrophils.',
      correctExplanation:
        'This is the expected white-cell differential pattern.\n\nDuring bacterial infection, bone marrow production and release of neutrophils increase.\n\nIf demand is especially high, immature neutrophils called bands may also appear in greater numbers, producing a \"left shift.\"',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Increased eosinophils.',
          explanation: 'Eosinophilia is more commonly associated with allergies, asthma, medication hypersensitivity, and certain parasitic infections.',
        },
        {
          letter: 'C',
          text: 'Decreased platelets.',
          explanation: 'Platelets are involved in hemostasis rather than directly identifying bacterial infection.',
        },
        {
          letter: 'D',
          text: 'Increased hematocrit.',
          explanation:
            'Elevated hematocrit may indicate hemoconcentration or increased RBC mass.\n\nIt is not a characteristic marker of bacterial infection.',
        },
      ],
      closestDistractor:
        'B. Eosinophils are white blood cells, but their typical associations differ significantly from neutrophils.',
      nclexKeysReasoning:
        'Classic differential associations:\n\nNeutrophils → bacteria\n\nLymphocytes → many viral infections\n\nEosinophils → allergies/parasites',
    }),
  },

  // ── Q88 — Adult Health / Hematology — Eosinophils ──────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which clinical condition is most commonly associated with an increased eosinophil count?',
    options: [
      'Allergic reaction or parasitic infection.',
      'Acute hemorrhage.',
      'Myocardial infarction.',
      'Hypothyroidism.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Eosinophils are granulocytes involved particularly in allergic inflammatory responses and defense against certain parasites.\n\nAn elevated eosinophil count is therefore commonly associated with allergic disorders and parasitic infections.',
      correctLetter: 'A',
      correctOptionText: 'Allergic reaction or parasitic infection.',
      correctExplanation:
        'This is the classic association.\n\nEosinophils participate in hypersensitivity responses and can become elevated in conditions such as allergic disease, asthma, certain medication reactions, and helminth infections.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Acute hemorrhage.',
          explanation:
            'Blood loss affects hemoglobin and hematocrit and may eventually stimulate reticulocyte production.\n\nEosinophilia is not the characteristic response.',
        },
        {
          letter: 'C',
          text: 'Myocardial infarction.',
          explanation: 'Troponin is the key laboratory marker for myocardial injury.',
        },
        {
          letter: 'D',
          text: 'Hypothyroidism.',
          explanation:
            'TSH and free T4 are used to evaluate thyroid function.\n\nEosinophilia is not a defining laboratory feature.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Remember the easy association:\n\nEosinophils = allergies and parasites.',
    }),
  },

  // ── Q89 — Adult Health / Renal — Hyperkalemia AKI ──────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client with acute kidney injury has the following findings:\n\nPotassium 6.7 mEq/L\nCreatinine 4.1 mg/dL\nUrine output 15 mL/hr\nECG shows widening of the QRS complex.\n\nWhich finding creates the greatest immediate threat?',
    options: [
      'Elevated creatinine.',
      'Reduced urine output.',
      'Hyperkalemia with ECG changes.',
      'Reduced renal filtration.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Acute kidney injury reduces the kidneys\' ability to excrete potassium.\n\nAs potassium accumulates, cardiac cell membrane conduction is altered.\n\nSevere hyperkalemia can progress from peaked T waves to PR prolongation, QRS widening, sine-wave patterns, ventricular fibrillation, or asystole.',
      correctLetter: 'C',
      correctOptionText: 'Hyperkalemia with ECG changes.',
      correctExplanation:
        'Although all of this client\'s findings are serious, the potassium abnormality creates the most immediate threat to life.\n\nA potassium of 6.7 mEq/L is severe.\n\nThe widened QRS complex demonstrates that the electrolyte abnormality is already affecting cardiac conduction.\n\nThe client is therefore at risk for a fatal dysrhythmia or cardiac arrest.\n\nThe LPN/LVN should immediately assess the client, maintain cardiac monitoring, and rapidly notify the RN/provider.\n\nTreatment may include IV calcium to stabilize the cardiac membrane, insulin with glucose to shift potassium intracellularly, and interventions that remove potassium from the body.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Creatinine 4.1 mg/dL.',
          explanation: 'This confirms significant renal impairment, but the creatinine itself does not cause immediate cardiac arrest.',
        },
        {
          letter: 'B',
          text: 'Urine output 15 mL/hr.',
          explanation:
            'This represents significant oliguria and indicates poor renal function or perfusion.\n\nIt is serious but does not outrank active cardiac conduction abnormalities.',
        },
        {
          letter: 'D',
          text: 'Reduced renal filtration.',
          explanation: 'This explains why the potassium is accumulating but is not the immediate lethal manifestation.',
        },
      ],
      closestDistractor:
        'B. Oliguria is a major warning sign and contributes to ongoing potassium accumulation, but the ECG change shows that hyperkalemia is already affecting the heart.',
      nclexKeysReasoning:
        'Prioritize the complication that can kill the client now.\n\nAKI + K⁺ 6.7 + wide QRS = cardiac emergency.',
    }),
  },

  // ── Q90 — Adult Health / Renal — Prerenal Azotemia ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client has BUN 42 mg/dL and creatinine 1.1 mg/dL after several days of vomiting and poor fluid intake. Which interpretation is most appropriate?',
    options: [
      'The disproportionate BUN elevation may occur with volume depletion.',
      'The values confirm end-stage kidney disease.',
      'The results indicate severe hypoglycemia.',
      'The results are characteristic of SIADH.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'BUN and creatinine are both used in evaluating kidney function, but BUN is influenced by more nonrenal factors.\n\nDuring volume depletion, renal perfusion falls and the kidneys increase water and sodium reabsorption.\n\nUrea is reabsorbed along with water, causing BUN to rise disproportionately compared with creatinine.',
      correctLetter: 'A',
      correctOptionText: 'The disproportionate BUN elevation may occur with volume depletion.',
      correctExplanation:
        'The clinical history strongly supports dehydration.\n\nThe client has experienced several days of vomiting and poor fluid intake.\n\nBUN is substantially elevated while creatinine remains approximately normal.\n\nThis pattern can occur in prerenal azotemia caused by reduced circulating volume.\n\nThe nurse should assess mucous membranes, blood pressure, orthostatic symptoms, heart rate, urine output, intake and output, and other evidence of dehydration.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'End-stage kidney disease.',
          explanation:
            'Advanced kidney failure typically produces significant impairment of creatinine and eGFR rather than an isolated BUN elevation with normal creatinine.',
        },
        {
          letter: 'C',
          text: 'Severe hypoglycemia.',
          explanation: 'Blood glucose must be measured to identify hypoglycemia.\n\nBUN and creatinine do not diagnose it.',
        },
        {
          letter: 'D',
          text: 'SIADH.',
          explanation: 'SIADH is characterized primarily by dilutional hyponatremia, low serum osmolality, and inappropriately concentrated urine.',
        },
      ],
      closestDistractor:
        'B. BUN is a renal-related value, but the normal creatinine and dehydration history make prerenal volume depletion much more likely.',
      nclexKeysReasoning:
        'BUN much higher than expected compared with creatinine?\n\nThink dehydration/prerenal cause.',
    }),
  },

  // ── Q91 — Adult Health / Fluid & Electrolytes — Serum Osmolality ───
  // NOTE: Original source item was defective (both 276 and 292 mOsm/kg
  // fell within the 275–295 range). Revised per source's own ITEM QUALITY NOTE
  // to: B=268, C=288, correct=C.
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'easy',
    questionText:
      'Which serum osmolality value falls within the commonly accepted adult reference range?',
    options: [
      '248 mOsm/kg.',
      '268 mOsm/kg.',
      '288 mOsm/kg.',
      '328 mOsm/kg.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Serum osmolality reflects the concentration of dissolved particles in the blood.\n\nA commonly taught reference range is approximately 275–295 mOsm/kg.',
      correctLetter: 'C',
      correctOptionText: '288 mOsm/kg.',
      correctExplanation:
        'This value falls within the commonly accepted adult reference range of approximately 275–295 mOsm/kg and is the only option that does so.\n\nIt represents normal serum solute concentration.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '248 mOsm/kg.',
          explanation:
            'This is below the commonly accepted normal range and suggests dilute serum, which may occur with conditions such as SIADH, excessive free water intake, or overhydration.',
        },
        {
          letter: 'B',
          text: '268 mOsm/kg.',
          explanation:
            'This is below the commonly accepted normal range. Although it is closer to the lower limit than option A, it still represents reduced serum osmolality.',
        },
        {
          letter: 'D',
          text: '328 mOsm/kg.',
          explanation:
            'This is above the commonly accepted normal range and indicates concentrated serum, which may occur with dehydration, diabetes insipidus, or hyperglycemia.',
        },
      ],
      closestDistractor:
        'B. 268 mOsm/kg is close to the lower boundary of the normal range but remains below it, making it an incorrect answer.',
      nclexKeysReasoning:
        'A strong NCLEX item must have one clearly best answer.\n\nFor serum osmolality, remember:\n\n275–295 mOsm/kg ≈ normal.\n\nBelow = relatively dilute serum.\n\nAbove = relatively concentrated serum.',
    }),
  },

  // ── Q92 — Adult Health / Endocrine — SIADH Extended ────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'Which laboratory pattern is most consistent with SIADH?',
    options: [
      'Serum sodium 118 mEq/L, serum osmolality 260 mOsm/kg, concentrated urine.',
      'Serum sodium 153 mEq/L, serum osmolality 312 mOsm/kg, very dilute urine.',
      'Serum sodium 140 mEq/L, serum osmolality 288 mOsm/kg, normal urine concentration.',
      'Serum sodium 147 mEq/L, serum osmolality 306 mOsm/kg, dilute urine.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'SIADH causes inappropriate retention of free water.\n\nWater retention dilutes sodium and other serum solutes, resulting in hyponatremia and low serum osmolality.\n\nDespite the diluted blood, continued ADH activity causes the kidneys to conserve water, producing inappropriately concentrated urine.',
      correctLetter: 'A',
      correctOptionText: 'Sodium 118, osmolality 260, concentrated urine.',
      correctExplanation:
        'This is the classic SIADH pattern.\n\nThe sodium is severely decreased because excess retained water dilutes circulating sodium.\n\nSerum osmolality is low because the blood is diluted.\n\nUrine remains concentrated because ADH continues to promote renal water reabsorption.\n\nA sodium of 118 mEq/L also creates significant neurological risk, including headache, confusion, seizures, decreased consciousness, and cerebral edema.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Hypernatremia, high serum osmolality, dilute urine.',
          explanation: 'This is much more consistent with diabetes insipidus.',
        },
        {
          letter: 'C',
          text: 'Normal sodium, normal serum osmolality, normal urine concentration.',
          explanation: 'These are essentially normal values.',
        },
        {
          letter: 'D',
          text: 'Hypernatremia with increased serum osmolality and dilute urine.',
          explanation: 'Again, this points toward excessive free-water loss, such as diabetes insipidus.',
        },
      ],
      closestDistractor:
        'B. SIADH and DI are intentionally tested as opposites.',
      nclexKeysReasoning:
        'SIADH:\n\nWater retained → sodium ↓ → serum osmolality ↓ → urine concentrated.',
    }),
  },

  // ── Q93 — Adult Health / Endocrine — Diabetes Insipidus Extended ────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'Which laboratory pattern should the LPN/LVN associate with untreated diabetes insipidus?',
    options: [
      'Low serum osmolality, hyponatremia, and concentrated urine.',
      'Increased serum osmolality, hypernatremia, and very dilute urine.',
      'Normal serum osmolality, hyperkalemia, and concentrated urine.',
      'Low serum osmolality, hypercalcemia, and decreased urine output.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Diabetes insipidus results from inadequate ADH action.\n\nWithout effective ADH, the kidneys cannot conserve free water.\n\nLarge volumes of dilute urine are excreted, causing the blood to become increasingly concentrated.',
      correctLetter: 'B',
      correctOptionText: 'Increased serum osmolality, hypernatremia, and very dilute urine.',
      correctExplanation:
        'This is the expected pattern.\n\nBecause the kidneys lose excessive free water, serum sodium rises.\n\nSerum osmolality also rises because the circulating blood becomes more concentrated.\n\nMeanwhile, the urine remains very dilute because water cannot be adequately reabsorbed.\n\nIf untreated, the client may develop profound dehydration, tachycardia, hypotension, neurological changes, and shock.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Low osmolality with hyponatremia and concentrated urine.',
          explanation: 'This represents SIADH.',
        },
        {
          letter: 'C',
          text: 'Normal serum osmolality with hyperkalemia.',
          explanation: 'Hyperkalemia is not the defining electrolyte disturbance in DI.',
        },
        {
          letter: 'D',
          text: 'Low osmolality and decreased urine output.',
          explanation: 'DI causes excessive urine output rather than oliguria.',
        },
      ],
      closestDistractor:
        'A. Both disorders involve ADH, but the patterns are opposite.',
      nclexKeysReasoning:
        'DI:\n\nWater leaves → blood concentrates → sodium/osmolality rise.\n\nUrine becomes very dilute.',
    }),
  },

  // ── Q94 — Adult Health / Endocrine — Hyperthyroidism ───────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client with untreated hyperthyroidism develops a temperature of 40.2°C (104.4°F), heart rate of 148/min, severe agitation, and vomiting. Which thyroid laboratory pattern would the LPN/LVN expect in primary hyperthyroidism?',
    options: [
      'TSH elevated and free T4 decreased.',
      'TSH suppressed and free T4 elevated.',
      'TSH elevated and free T4 normal.',
      'TSH normal and free T4 decreased.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'In primary hyperthyroidism, the thyroid gland produces excessive thyroid hormone.\n\nHigh circulating thyroid hormone suppresses pituitary TSH production through negative feedback.\n\nA client with severe hyperthyroidism who develops extreme fever, marked tachycardia, gastrointestinal symptoms, and severe neurological agitation may be experiencing thyroid storm.',
      correctLetter: 'B',
      correctOptionText: 'TSH suppressed and free T4 elevated.',
      correctExplanation:
        'This is the expected laboratory relationship.\n\nThe thyroid gland is producing excessive hormone, so free T4 rises.\n\nThe pituitary senses the high circulating thyroid hormone and suppresses TSH secretion.\n\nThe client\'s clinical manifestations indicate extreme hypermetabolism and possible thyroid storm, which is a life-threatening emergency.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Elevated TSH with decreased free T4.',
          explanation: 'This pattern is characteristic of primary hypothyroidism.',
        },
        {
          letter: 'C',
          text: 'Elevated TSH with normal free T4.',
          explanation: 'This may occur in subclinical hypothyroidism rather than overt primary hyperthyroidism.',
        },
        {
          letter: 'D',
          text: 'Normal TSH with decreased T4.',
          explanation: 'This does not fit primary hyperthyroidism.',
        },
      ],
      closestDistractor:
        'A. It represents the exact opposite primary thyroid disorder.',
      nclexKeysReasoning:
        'Primary hyperthyroidism:\n\nT4 ↑ → TSH ↓\n\nPrimary hypothyroidism:\n\nT4 ↓ → TSH ↑',
    }),
  },

  // ── Q95 — Adult Health / Nutrition — Albumin ───────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'medium',
    questionText:
      'A client with severe protein-calorie malnutrition has generalized edema and poor wound healing. Which laboratory result is most consistent with the clinical picture?',
    options: [
      'Albumin 2.0 g/dL.',
      'Albumin 4.1 g/dL.',
      'Sodium 140 mEq/L.',
      'Potassium 4.2 mEq/L.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Albumin is a major circulating plasma protein that contributes substantially to oncotic pressure.\n\nSevere hypoalbuminemia can reduce the ability of blood vessels to retain fluid, contributing to peripheral edema and third spacing.\n\nProtein deficiency can also interfere with tissue repair and wound healing.',
      correctLetter: 'A',
      correctOptionText: 'Albumin 2.0 g/dL.',
      correctExplanation:
        'This is markedly below the commonly used adult reference range of approximately 3.5–5.0 g/dL.\n\nLow albumin reduces plasma oncotic pressure, allowing fluid to shift from the intravascular space into interstitial tissues.\n\nThis helps explain generalized edema.\n\nProtein deficiency also compromises collagen formation, immune function, and tissue repair, contributing to poor wound healing.\n\nHowever, albumin should not be interpreted as a perfect stand-alone nutritional marker because inflammation, liver disease, renal loss, and acute illness can also decrease it.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Albumin 4.1 g/dL.',
          explanation: 'This is within the expected reference range and would not support severe hypoalbuminemia.',
        },
        {
          letter: 'C',
          text: 'Sodium 140 mEq/L.',
          explanation: 'This is normal and does not explain the edema.',
        },
        {
          letter: 'D',
          text: 'Potassium 4.2 mEq/L.',
          explanation: 'This is normal and does not directly explain poor protein status.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Albumin low → oncotic pressure low → fluid leaves blood vessels → edema.\n\nBut always remember: low albumin may reflect nutrition, liver function, kidney loss, or inflammation.',
    }),
  },

  // ── Q96 — Pharmacology / Antibiotics — Gentamicin ──────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for a client receiving gentamicin. Which laboratory values are especially important to monitor for medication toxicity?',
    options: [
      'BUN and serum creatinine.',
      'TSH and free T4.',
      'PT and INR.',
      'BNP and troponin.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Gentamicin is an aminoglycoside antibiotic with significant nephrotoxic and ototoxic potential.\n\nBecause gentamicin is primarily eliminated by the kidneys, declining kidney function can reduce drug clearance and further increase serum exposure.',
      correctLetter: 'A',
      correctOptionText: 'BUN and serum creatinine.',
      correctExplanation:
        'These values help evaluate renal function.\n\nA rising creatinine during aminoglycoside therapy can indicate nephrotoxicity and may also mean gentamicin is accumulating because the kidneys cannot eliminate it effectively.\n\nThe nurse should also monitor for ototoxicity manifestations such as tinnitus, hearing changes, dizziness, and balance disturbances.\n\nDrug-level monitoring may be used according to the medication regimen and institutional protocol.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'TSH and free T4.',
          explanation: 'These assess thyroid function.',
        },
        {
          letter: 'C',
          text: 'PT and INR.',
          explanation: 'These evaluate coagulation and warfarin effect.',
        },
        {
          letter: 'D',
          text: 'BNP and troponin.',
          explanation: 'BNP helps assess heart failure, while troponin indicates myocardial injury.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Gentamicin = remember two organs:\n\nKidneys → nephrotoxicity.\n\nEars → ototoxicity.',
    }),
  },

  // ── Q97 — Pharmacology / Antibiotics — Vancomycin ──────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'A client receiving IV vancomycin has worsening renal function. Which finding requires priority follow-up?',
    options: [
      'Serum creatinine rises from 0.9 mg/dL to 2.0 mg/dL.',
      'Sodium remains at 139 mEq/L.',
      'Hemoglobin remains at 13.2 g/dL.',
      'Platelet count remains at 210,000/mm³.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Vancomycin is primarily eliminated through the kidneys and can contribute to nephrotoxicity.\n\nRenal-function trends are particularly important because declining filtration can lead to further accumulation of the medication.',
      correctLetter: 'A',
      correctOptionText: 'Creatinine rises from 0.9 to 2.0 mg/dL.',
      correctExplanation:
        'The creatinine has more than doubled from baseline.\n\nThe trend is far more significant than simply looking at whether the final number falls outside the reference range.\n\nThis change indicates substantial deterioration in renal filtration and may represent acute kidney injury.\n\nContinued vancomycin exposure without adjustment could worsen renal injury and increase drug accumulation.\n\nThe LPN/LVN should promptly report the trend and anticipate evaluation of vancomycin exposure and dosing.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 139 mEq/L.',
          explanation: 'This remains within the expected range.',
        },
        {
          letter: 'C',
          text: 'Hemoglobin 13.2 g/dL.',
          explanation: 'This is stable and does not indicate nephrotoxicity.',
        },
        {
          letter: 'D',
          text: 'Platelets 210,000/mm³.',
          explanation: 'This is also stable and within a normal reference range.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Medication safety often depends on trends.\n\nCreatinine 0.9 → 2.0 is much more important than a stable normal value.',
    }),
  },

  // ── Q98 — Maternal & Newborn Health / Antepartum — Preeclampsia ─────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A pregnant client at 34 weeks has blood pressure of 164/108 mmHg and severe headache. Which urine finding supports the presence of significant proteinuria associated with preeclampsia?',
    options: [
      '24-hour urine protein of 40 mg.',
      '24-hour urine protein of 120 mg.',
      '24-hour urine protein of 320 mg.',
      '24-hour urine protein of 180 mg.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Proteinuria may support the diagnosis of preeclampsia.\n\nA commonly used diagnostic criterion is 300 mg or more of protein in a 24-hour urine collection, although modern diagnostic criteria also allow alternative quantitative methods and preeclampsia can be diagnosed without proteinuria when specific end-organ findings are present.',
      correctLetter: 'C',
      correctOptionText: '320 mg/24 hours.',
      correctExplanation:
        'This exceeds the 300 mg/24-hour threshold.\n\nThe client\'s blood pressure is also severely elevated, and the severe headache raises concern for cerebral involvement and severe disease.\n\nThe LPN/LVN should recognize that the overall clinical presentation is more important than the protein measurement alone.\n\nSevere hypertension and neurological symptoms require immediate reporting because the client is at risk for seizure, stroke, placental complications, and other maternal-fetal complications.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '40 mg/24 hours.',
          explanation: 'This is well below the criterion for significant proteinuria.',
        },
        {
          letter: 'B',
          text: '120 mg/24 hours.',
          explanation: 'This remains below 300 mg/day.',
        },
        {
          letter: 'D',
          text: '180 mg/24 hours.',
          explanation:
            'This is above some normal laboratory ranges but does not meet the traditional ≥300 mg/24-hour preeclampsia criterion.',
        },
      ],
      closestDistractor:
        'D. The value is elevated compared with a typical normal daily protein excretion but does not meet the preeclampsia threshold given.',
      nclexKeysReasoning:
        'Preeclampsia:\n\nProteinuria criterion commonly taught = ≥300 mg/24 hr.\n\nBut never ignore severe features simply because protein is absent or modest.',
    }),
  },

  // ── Q99 — Pediatrics / Fluid & Electrolytes — Dehydration ───────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A 10-kg toddler with gastroenteritis has produced 3 mL of urine during the past hour and is lethargic with delayed capillary refill. Which interpretation is most appropriate?',
    options: [
      'The urine output is adequate for the child\'s weight.',
      'The urine output is decreased and supports significant dehydration or impaired perfusion.',
      'The urine output indicates diabetes insipidus.',
      'The urine output is expected after diarrhea.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Urine output in infants and young children is commonly evaluated according to body weight.\n\nA frequently used clinical expectation is approximately 1 mL/kg/hr or greater for infants and young children.\n\nA 10-kg toddler would therefore generally be expected to produce approximately 10 mL/hr or more.',
      correctLetter: 'B',
      correctOptionText: 'The urine output is decreased and supports significant dehydration or impaired perfusion.',
      correctExplanation:
        'This child produced only 3 mL in one hour.\n\nCalculation:\n\n3 mL ÷ 10 kg = 0.3 mL/kg/hr.\n\nThis is substantially below the commonly expected pediatric output.\n\nMore importantly, the low urine output is accompanied by lethargy and delayed capillary refill.\n\nThese findings indicate that the problem extends beyond simple fluid loss and may be compromising circulation and organ perfusion.\n\nThe child requires prompt assessment of heart rate, blood pressure, capillary refill, pulses, mucous membranes, weight, mental status, and fluid balance.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Output is adequate.',
          explanation: 'For a 10-kg toddler, 3 mL/hr is inadequate.',
        },
        {
          letter: 'C',
          text: 'Diabetes insipidus.',
          explanation: 'DI causes excessive amounts of very dilute urine, not oliguria.',
        },
        {
          letter: 'D',
          text: 'Expected after diarrhea.',
          explanation:
            'Although diarrhea causes fluid loss, significant reduction in urine output is a warning sign of dehydration rather than an expected finding to ignore.',
        },
      ],
      closestDistractor:
        'D. Students may assume low urine output is simply expected after diarrhea, but it actually helps identify the severity of dehydration.',
      nclexKeysReasoning:
        'Pediatric urine output is weight based.\n\n10 kg × 1 mL/kg/hr ≈ 10 mL/hr expected.\n\nActual = 3 mL/hr.\n\nAdd lethargy + delayed refill = impaired perfusion.',
    }),
  },

  // ── Q100 — Fundamentals / Vital Signs — Orthostatic BP ─────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN obtains orthostatic vital signs for a client who reports dizziness.\n\nSupine:\nBP 128/76 mmHg\nHR 78/min\n\nStanding:\nBP 104/62 mmHg\nHR 102/min\n\nWhich interpretation is most appropriate?',
    options: [
      'The findings suggest an orthostatic blood pressure drop and require correlation with the client\'s symptoms and clinical status.',
      'The findings demonstrate severe hypertension.',
      'The findings are an expected response requiring no further assessment.',
      'The findings indicate increased intracranial pressure.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Orthostatic hypotension is characterized by a significant decrease in blood pressure following a change to an upright position.\n\nA commonly used definition is a fall in systolic blood pressure of at least 20 mmHg or diastolic blood pressure of at least 10 mmHg within several minutes of standing.\n\nSymptoms such as dizziness, weakness, blurred vision, or syncope increase clinical significance.',
      correctLetter: 'A',
      correctOptionText: 'The findings suggest an orthostatic blood pressure drop.',
      correctExplanation:
        'Compare the values:\n\nSystolic BP: 128 → 104 mmHg, Decrease = 24 mmHg.\n\nDiastolic BP: 76 → 62 mmHg, Decrease = 14 mmHg.\n\nBoth exceed commonly used orthostatic thresholds.\n\nThe heart rate also rises from 78 to 102/min, suggesting a compensatory response to reduced effective circulating volume or impaired vascular compensation.\n\nBecause the client reports dizziness, the findings are clinically significant.\n\nPotential causes include dehydration, blood loss, autonomic dysfunction, prolonged bed rest, and medications such as antihypertensives or diuretics.\n\nThe nurse should implement fall precautions and assess the underlying cause.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Severe hypertension.',
          explanation: 'The blood pressure decreases rather than increases.',
        },
        {
          letter: 'C',
          text: 'Expected response requiring no assessment.',
          explanation:
            'A small physiological adjustment can occur when standing, but this degree of blood-pressure reduction plus symptoms requires evaluation.',
        },
        {
          letter: 'D',
          text: 'Increased intracranial pressure.',
          explanation:
            'Increased ICP may produce findings such as altered consciousness, abnormal pupillary responses, and a Cushing response characterized by hypertension with bradycardia and altered respirations.\n\nThat pattern is not present here.',
        },
      ],
      closestDistractor:
        'C. Blood pressure can shift somewhat during position changes, but the magnitude of the drop and accompanying dizziness make this abnormal.',
      nclexKeysReasoning:
        'Orthostatic shortcut:\n\nSBP drops ≥20\n\nor\n\nDBP drops ≥10\n\n+ symptoms = clinically important.\n\nThis client drops 24/14 mmHg and becomes dizzy.\n\nThink fall risk + perfusion problem.',
    }),
  },
];

// ── Super admin attribution ────────────────────────────────────────────
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2011@gmail.com';

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log('═'.repeat(70));
  log('Insert NCLEX-PN Values & Laboratory Master Bank — BATCH 4 & 5 (Q61–Q100)');
  log(`Mode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);
  log(`Questions to insert: ${questions.length}`);
  log('NOTE: ChatGPT summary sections ("VALUES INTRODUCED/REINFORCED IN BATCH 4 & 5") EXCLUDED.');
  log('NOTE: Q91 revised per source ITEM QUALITY NOTE (B changed to 268, C to 288, correct=C).');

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
