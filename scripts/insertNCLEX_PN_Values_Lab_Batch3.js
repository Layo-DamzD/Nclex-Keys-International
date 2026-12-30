/**
 * insertNCLEX_PN_Values_Lab_Batch3.js
 * ──────────────────────────────────────────
 * Inserts 20 NCLEX-PN Values & Laboratory Master Bank Batch 3 questions
 * (Q41–Q60) into the qbank.
 *
 * Source: Pasted Content_1786897978928.txt
 *
 * NOTE: The source file has a "📌 VALUES INTRODUCED OR REINFORCED IN BATCH 3"
 * summary section + "🔑 NCLEX KEY:" commentary at the end (after Q60). That is
 * ChatGPT commentary, NOT question content, and is INTENTIONALLY EXCLUDED —
 * only the 20 actual NCLEX-PN questions (Q41–Q60) are inserted.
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
 * CORRECT option does NOT have a bullet.
 *
 * Q60 STEM DISAMBIGUATION:
 *   The existing DB row _id 6a81cd6f8d7f591cb490fc56 has stem ending
 *   "...Which client should the nurse assess first?" with potassium-only options
 *   (from Values Lab Batch 1). The Batch 3 Q60 source stem ends "...Which client
 *   should be assessed first?" with mixed electrolyte options. To avoid confusion
 *   and partial-match collisions, the Batch 3 Q60 stem is disambiguated to:
 *   "The LPN/LVN reviews morning laboratory results for four clients with possible
 *    electrolyte disturbances. Which client should be assessed first?"
 *
 * Idempotent: skips insertion if a question with the same questionText already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch3.js              # dry-run
 *   node scripts/insertNCLEX_PN_Values_Lab_Batch3.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-values-lab-batch3]`, ...args);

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

// ── The 20 questions (Q41–Q60) ────────────────────────────────────────
const questions = [
  // ── Q41 — Adult Health / Renal — Hyperkalemia + AKI ────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews renal laboratory results for four clients. Which client should be assessed first?',
    options: [
      'BUN 28 mg/dL and creatinine 1.4 mg/dL in a client with mild dehydration.',
      'Creatinine 1.6 mg/dL in a client with long-standing hypertension who denies symptoms.',
      'Creatinine 3.9 mg/dL, potassium 6.0 mEq/L, and urine output of 15 mL/hr.',
      'BUN 22 mg/dL in a client who has been NPO since midnight.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'When evaluating renal function, the nurse should not interpret creatinine alone.\n\nA rising creatinine suggests impaired filtration, but the urgency increases significantly when it is accompanied by oliguria and hyperkalemia.\n\nSevere hyperkalemia is particularly dangerous because impaired kidneys may no longer be able to excrete potassium effectively. As potassium accumulates, cardiac conduction can become unstable.',
      correctLetter: 'C',
      correctOptionText: 'Creatinine 3.9 mg/dL, potassium 6.0 mEq/L, and urine output of 15 mL/hr.',
      correctExplanation:
        'This client has three concerning findings pointing toward significant renal dysfunction:\n\nA markedly elevated creatinine.\n\nSeverely reduced urine output.\n\nClinically important hyperkalemia.\n\nThe most immediate threat is the potassium elevation because hyperkalemia can cause peaked T waves, conduction delays, ventricular dysrhythmias, and cardiac arrest.\n\nThe very low urine output suggests that potassium may continue to rise if renal function does not improve.\n\nThe LPN/LVN should promptly assess cardiac rhythm, vital signs, muscle strength, intake and output, and immediately report the findings to the RN/provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'BUN 28 mg/dL and creatinine 1.4 mg/dL with mild dehydration.',
          explanation:
            'Mild dehydration can cause a modest rise in BUN because urea reabsorption increases when renal perfusion is reduced.\n\nThe creatinine is only mildly elevated. This client needs hydration assessment and monitoring, but there is no evidence of severe electrolyte instability.',
        },
        {
          letter: 'B',
          text: 'Creatinine 1.6 mg/dL in a stable hypertensive client.',
          explanation:
            'This may reflect chronic renal impairment, particularly in a client with long-standing hypertension.\n\nIt deserves follow-up, but the client is stable and has no dangerous accompanying findings.',
        },
        {
          letter: 'D',
          text: 'BUN 22 mg/dL in a client who has been NPO.',
          explanation:
            'A mild BUN elevation can occur with dehydration or reduced fluid intake.\n\nThis is not nearly as concerning as renal failure with hyperkalemia and oliguria.',
        },
      ],
      closestDistractor:
        'A. The BUN and creatinine are both abnormal, but the abnormalities are mild and can be explained by dehydration.\n\nOption C reflects loss of renal filtration plus impaired potassium excretion.',
      nclexKeysReasoning:
        'Renal priority questions are strongest when you combine:\n\nCreatinine + urine output + potassium.\n\nIf all three are worsening, the client may be moving toward a life-threatening renal emergency.',
    }),
  },

  // ── Q42 — Adult Health / Renal — Prerenal Azotemia ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which laboratory pattern is most consistent with prerenal azotemia caused by dehydration?',
    options: [
      'BUN disproportionately elevated compared with creatinine.',
      'Creatinine markedly elevated with normal BUN.',
      'Sodium 118 mEq/L with concentrated urine.',
      'Potassium 2.8 mEq/L with metabolic alkalosis.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Prerenal azotemia occurs when kidney perfusion decreases without primary structural damage to the kidneys.\n\nDuring dehydration, the kidneys conserve water. Urea is reabsorbed along with water, causing the BUN to rise more than creatinine.\n\nThis often produces an increased BUN-to-creatinine ratio.',
      correctLetter: 'A',
      correctOptionText: 'BUN disproportionately elevated compared with creatinine.',
      correctExplanation:
        'This is characteristic of reduced renal perfusion from dehydration.\n\nThe kidneys are structurally capable of filtering, but reduced blood flow causes them to conserve volume.\n\nBecause urea is reabsorbed while creatinine is not reabsorbed to the same degree, BUN rises disproportionately.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Creatinine markedly elevated with normal BUN.',
          explanation:
            'This is not the typical prerenal pattern and would require evaluation for other causes.',
        },
        {
          letter: 'C',
          text: 'Sodium 118 mEq/L with concentrated urine.',
          explanation: 'This is more suggestive of SIADH.',
        },
        {
          letter: 'D',
          text: 'Potassium 2.8 mEq/L with metabolic alkalosis.',
          explanation:
            'This pattern can occur with vomiting, diuretic use, or other causes of potassium and hydrogen ion loss.',
        },
      ],
      closestDistractor:
        'B. Both BUN and creatinine reflect renal function, but prerenal states usually raise BUN more prominently than creatinine.',
      nclexKeysReasoning:
        'Dehydration reduces kidney perfusion.\n\nThink:\n\nBUN rises more than creatinine.',
    }),
  },

  // ── Q43 — Adult Health / Fluid & Electrolytes — Vomiting ABG ──────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews laboratory results for a client with persistent vomiting:\n\nSodium 138 mEq/L\nPotassium 2.9 mEq/L\nChloride 88 mEq/L\nHCO₃⁻ 34 mEq/L\n\nWhich interpretation is most appropriate?',
    options: [
      'Hypokalemic, hypochloremic metabolic alkalosis.',
      'Hyperkalemic metabolic acidosis.',
      'Hypernatremic respiratory alkalosis.',
      'Hypocalcemic respiratory acidosis.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Prolonged vomiting causes loss of gastric hydrochloric acid.\n\nLoss of hydrogen ions contributes to metabolic alkalosis.\n\nLoss of chloride contributes to hypochloremia, and volume depletion activates hormonal mechanisms that can promote renal potassium loss, causing hypokalemia.',
      correctLetter: 'A',
      correctOptionText: 'Hypokalemic, hypochloremic metabolic alkalosis.',
      correctExplanation:
        'The laboratory pattern fits prolonged vomiting:\n\nPotassium is low at 2.9 mEq/L.\n\nChloride is low at 88 mEq/L.\n\nBicarbonate is elevated at 34 mEq/L.\n\nThe elevated bicarbonate indicates metabolic alkalosis.\n\nThe low potassium is clinically important because it increases the risk for muscle weakness, ileus, and cardiac dysrhythmias.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Hyperkalemic metabolic acidosis.',
          explanation: 'The potassium is low, not high, and bicarbonate is elevated rather than decreased.',
        },
        {
          letter: 'C',
          text: 'Hypernatremic respiratory alkalosis.',
          explanation: 'Sodium is normal, and the abnormality is metabolic rather than respiratory.',
        },
        {
          letter: 'D',
          text: 'Hypocalcemic respiratory acidosis.',
          explanation: 'Calcium was not provided, and bicarbonate elevation does not support respiratory acidosis.',
        },
      ],
      closestDistractor:
        'None. The pattern strongly supports vomiting-related metabolic alkalosis.',
      nclexKeysReasoning:
        'Vomiting causes loss of stomach acid.\n\nThink:\n\nH⁺ lost → alkalosis.\n\nCl⁻ lost → hypochloremia.\n\nK⁺ often falls too.',
    }),
  },

  // ── Q44 — Adult Health / Fluid & Electrolytes — Diarrhea ABG ──────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A client with severe diarrhea has the following results:\n\npH 7.30\nPaCO₂ 34 mmHg\nHCO₃⁻ 17 mEq/L\nPotassium 3.1 mEq/L\n\nWhich interpretation is most appropriate?',
    options: [
      'Metabolic acidosis with beginning respiratory compensation.',
      'Respiratory acidosis without compensation.',
      'Metabolic alkalosis with respiratory compensation.',
      'Respiratory alkalosis with metabolic compensation.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Severe diarrhea can cause substantial bicarbonate loss from the gastrointestinal tract.\n\nLoss of bicarbonate produces metabolic acidosis.\n\nThe lungs compensate by increasing ventilation and lowering PaCO₂.',
      correctLetter: 'A',
      correctOptionText: 'Metabolic acidosis with beginning respiratory compensation.',
      correctExplanation:
        'The pH is low, indicating acidemia.\n\nThe bicarbonate is low, identifying the primary metabolic cause.\n\nThe PaCO₂ is slightly reduced, showing the lungs are beginning to compensate by blowing off carbon dioxide.\n\nThe potassium is also low, which can occur with gastrointestinal losses.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Respiratory acidosis.',
          explanation: 'Respiratory acidosis requires elevated PaCO₂, which is not present.',
        },
        {
          letter: 'C',
          text: 'Metabolic alkalosis.',
          explanation: 'Bicarbonate would be elevated rather than decreased.',
        },
        {
          letter: 'D',
          text: 'Respiratory alkalosis.',
          explanation: 'The pH would be elevated if respiratory alkalosis were primary.',
        },
      ],
      closestDistractor:
        'D. The PaCO₂ is low, but in this case it is compensatory rather than the primary cause.',
      nclexKeysReasoning:
        'Diarrhea = bicarbonate loss.\n\nSo think:\n\nMetabolic acidosis.\n\nThen ask whether the lungs are trying to compensate by lowering CO₂.',
    }),
  },

  // ── Q45 — Adult Health / Cardiovascular — LDL Hypercholesterolemia ─
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews lipid results for a client with multiple cardiovascular risk factors. Which result requires the most intensive follow-up?',
    options: [
      'LDL 202 mg/dL.',
      'HDL 62 mg/dL.',
      'Triglycerides 138 mg/dL.',
      'Total cholesterol 178 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Low-density lipoprotein cholesterol contributes directly to atherosclerotic plaque formation.\n\nVery high LDL levels substantially increase lifetime risk for coronary artery disease, stroke, and peripheral vascular disease.',
      correctLetter: 'A',
      correctOptionText: 'LDL 202 mg/dL.',
      correctExplanation:
        'This is markedly elevated.\n\nAn LDL of 190 mg/dL or higher is generally considered severe hypercholesterolemia and warrants further clinical evaluation and aggressive risk-reduction planning.\n\nThe client may need assessment for familial hypercholesterolemia, diet and lifestyle modification, and pharmacologic lipid-lowering therapy based on provider recommendations.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'HDL 62 mg/dL.',
          explanation: 'Higher HDL levels are generally considered favorable.',
        },
        {
          letter: 'C',
          text: 'Triglycerides 138 mg/dL.',
          explanation: 'This is within a commonly accepted normal range.',
        },
        {
          letter: 'D',
          text: 'Total cholesterol 178 mg/dL.',
          explanation: 'This is generally considered desirable.',
        },
      ],
      closestDistractor:
        'None. LDL 202 mg/dL is clearly the most concerning cardiovascular risk value.',
      nclexKeysReasoning:
        'When lipid values are presented together, the very high LDL usually carries the greatest long-term atherosclerotic concern.',
    }),
  },

  // ── Q46 — Adult Health / Cardiovascular — Troponin + CK-MB ────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client with chest pain has the following laboratory results:\n\nTroponin elevated and rising\nCK-MB elevated\nBNP normal\n\nWhich interpretation is most appropriate?',
    options: [
      'Acute myocardial injury is strongly suspected.',
      'Heart failure is the primary problem.',
      'The client has no cardiac injury because BNP is normal.',
      'The findings are most consistent with chronic stable angina without myocardial damage.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Troponin is the preferred biomarker for detecting myocardial injury.\n\nCK-MB may also rise with myocardial damage but is less specific than troponin.\n\nBNP reflects ventricular wall stretch rather than myocardial necrosis.',
      correctLetter: 'A',
      correctOptionText: 'Acute myocardial injury is strongly suspected.',
      correctExplanation:
        'The most important finding is the rising troponin.\n\nA rise in serial troponin values in a client with ischemic symptoms strongly supports acute myocardial injury.\n\nThe elevated CK-MB adds supportive evidence.\n\nA normal BNP does not rule out myocardial infarction because BNP and troponin measure different cardiac processes.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Heart failure is the primary problem.',
          explanation:
            'A normal BNP makes significant ventricular stretch less likely, and the rising troponin better supports myocardial injury.',
        },
        {
          letter: 'C',
          text: 'No cardiac injury because BNP is normal.',
          explanation:
            'This is incorrect because BNP is not the biomarker used to rule out myocardial necrosis.',
        },
        {
          letter: 'D',
          text: 'Chronic stable angina without damage.',
          explanation:
            'Stable angina typically does not produce a rising troponin because no myocardial necrosis occurs.',
        },
      ],
      closestDistractor:
        'B. Both BNP and troponin are cardiac markers, but they assess different pathophysiological processes.',
      nclexKeysReasoning:
        'Remember the pairing:\n\nTroponin = injury.\n\nBNP = stretch/heart failure.',
    }),
  },

  // ── Q47 — Adult Health / Hematology — B12 Macrocytic Anemia ───────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'A client has:\n\nHemoglobin 9.0 g/dL\nMCV 112 fL\nVitamin B12 markedly decreased\n\nWhich condition is most consistent with these findings?',
    options: [
      'Macrocytic anemia related to vitamin B12 deficiency.',
      'Microcytic iron-deficiency anemia.',
      'Polycythemia.',
      'Acute blood loss with normal red-cell size.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'MCV measures average red blood cell size.\n\nAn MCV greater than approximately 100 fL indicates macrocytosis.\n\nVitamin B12 deficiency interferes with DNA synthesis and produces large abnormal red blood cells.',
      correctLetter: 'A',
      correctOptionText: 'Macrocytic anemia related to vitamin B12 deficiency.',
      correctExplanation:
        'The hemoglobin confirms anemia.\n\nThe MCV of 112 fL shows macrocytosis.\n\nThe markedly decreased B12 level identifies a likely cause.\n\nVitamin B12 deficiency may also cause neurological manifestations such as paresthesias, impaired vibration sense, gait problems, and cognitive changes.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Iron-deficiency anemia.',
          explanation: 'Iron deficiency usually causes microcytosis with a low MCV.',
        },
        {
          letter: 'C',
          text: 'Polycythemia.',
          explanation: 'Polycythemia causes increased hemoglobin and hematocrit, not anemia.',
        },
        {
          letter: 'D',
          text: 'Acute blood loss.',
          explanation: 'Early acute blood loss is usually normocytic, meaning MCV is generally normal.',
        },
      ],
      closestDistractor:
        'D. Both conditions can cause low hemoglobin, but the high MCV strongly points toward a macrocytic process.',
      nclexKeysReasoning:
        'MCV shortcut:\n\nLow MCV = microcytic.\n\nNormal MCV = normocytic.\n\nHigh MCV = macrocytic.\n\nThen match the cause.',
    }),
  },

  // ── Q48 — Adult Health / Hematology — Hemolysis Pattern ───────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText: 'Which laboratory pattern most strongly supports hemolysis?',
    options: [
      'Increased indirect bilirubin, increased LDH, and decreased haptoglobin.',
      'Low ferritin, low MCV, and low serum iron.',
      'Increased INR and prolonged PT.',
      'Elevated creatinine with decreased eGFR.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Hemolysis is destruction of red blood cells.\n\nWhen red cells rupture, intracellular components are released, increasing LDH and bilirubin.\n\nFree hemoglobin binds to haptoglobin, causing serum haptoglobin levels to fall.',
      correctLetter: 'A',
      correctOptionText: 'Increased indirect bilirubin, increased LDH, and decreased haptoglobin.',
      correctExplanation:
        'This is a classic laboratory pattern of hemolysis.\n\nThe breakdown of hemoglobin increases unconjugated bilirubin.\n\nLDH rises because it is released from damaged red cells.\n\nHaptoglobin decreases because it binds circulating free hemoglobin.\n\nA reticulocyte count may also increase as the bone marrow attempts to replace destroyed RBCs.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Low ferritin, low MCV, low iron.',
          explanation: 'This supports iron-deficiency anemia.',
        },
        {
          letter: 'C',
          text: 'Prolonged PT/INR.',
          explanation:
            'This indicates a coagulation abnormality or anticoagulant effect rather than red-cell destruction.',
        },
        {
          letter: 'D',
          text: 'High creatinine and low eGFR.',
          explanation: 'This indicates impaired renal filtration.',
        },
      ],
      closestDistractor:
        'B. Both can produce anemia, but their laboratory mechanisms are very different.',
      nclexKeysReasoning:
        'Hemolysis means RBCs are being destroyed.\n\nThink:\n\nBilirubin up.\n\nLDH up.\n\nHaptoglobin down.',
    }),
  },

  // ── Q49 — Adult Health / Hematology — Sickle Cell Reticulocytes ───
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client with sickle cell disease has severe pain and suspected hemolysis. Which laboratory finding would the LPN/LVN expect?',
    options: [
      'Increased reticulocyte count.',
      'Decreased reticulocyte count in uncomplicated hemolysis.',
      'Markedly increased platelet count as the primary finding.',
      'Decreased bilirubin.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Reticulocytes are immature red blood cells released by the bone marrow.\n\nWhen red blood cells are destroyed prematurely, the marrow normally responds by increasing red-cell production, leading to reticulocytosis.',
      correctLetter: 'A',
      correctOptionText: 'Increased reticulocyte count.',
      correctExplanation:
        'In sickle cell disease, chronic hemolysis shortens red-cell survival.\n\nThe bone marrow responds by producing and releasing more immature red cells.\n\nAn increased reticulocyte count therefore indicates an appropriate marrow response to hemolysis.\n\nA sudden low reticulocyte count in a client with sickle cell disease can instead suggest aplastic crisis and would be concerning.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Decreased reticulocyte count in uncomplicated hemolysis.',
          explanation:
            'This would be unexpected because the marrow should increase production in response to red-cell destruction.',
        },
        {
          letter: 'C',
          text: 'Markedly increased platelets as the primary finding.',
          explanation: 'Platelets are not the main marker of hemolytic compensation.',
        },
        {
          letter: 'D',
          text: 'Decreased bilirubin.',
          explanation: 'Hemolysis generally increases indirect bilirubin because hemoglobin is broken down.',
        },
      ],
      closestDistractor:
        'B. A low reticulocyte count can occur in aplastic crisis, but not as the expected response to uncomplicated hemolysis.',
      nclexKeysReasoning:
        'Hemolysis happening?\n\nThe marrow should respond.\n\nReticulocytes go up.\n\nIf they do not, think marrow suppression or aplastic crisis.',
    }),
  },

  // ── Q50 — Adult Health / Coagulation — DIC ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A client with sepsis develops:\n\nPlatelets 42,000/mm³\nFibrinogen decreased\nD-dimer markedly elevated\nPT and aPTT prolonged\n\nWhich complication is most likely?',
    options: [
      'Disseminated intravascular coagulation.',
      'Iron-deficiency anemia.',
      'Polycythemia vera.',
      'Uncomplicated thrombocytopenia.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'DIC causes widespread activation of coagulation.\n\nClotting factors and platelets are consumed, while fibrinolysis increases.\n\nThis produces the paradoxical combination of microvascular thrombosis and bleeding.',
      correctLetter: 'A',
      correctOptionText: 'Disseminated intravascular coagulation.',
      correctExplanation:
        'The laboratory pattern is classic:\n\nPlatelets are low because they are being consumed.\n\nFibrinogen is low because clotting factors are being used up.\n\nD-dimer is high because fibrin clots are being broken down.\n\nPT and aPTT are prolonged because clotting factors are depleted.\n\nIn a septic client, this combination should raise immediate concern for DIC.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Iron-deficiency anemia.',
          explanation:
            'This causes low hemoglobin, low ferritin, and microcytosis rather than widespread coagulation abnormalities.',
        },
        {
          letter: 'C',
          text: 'Polycythemia vera.',
          explanation: 'This involves excess blood cell production and generally causes elevated hematocrit.',
        },
        {
          letter: 'D',
          text: 'Uncomplicated thrombocytopenia.',
          explanation:
            'Low platelets alone would not explain low fibrinogen, high D-dimer, and prolonged PT/aPTT.',
        },
      ],
      closestDistractor:
        'D. Thrombocytopenia is present, but DIC involves much more than a low platelet count.',
      nclexKeysReasoning:
        'DIC pattern:\n\nPlatelets down.\n\nFibrinogen down.\n\nD-dimer up.\n\nPT/aPTT prolonged.',
    }),
  },

  // ── Q51 — Adult Health / Endocrine — Hyperparathyroidism ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText: 'Which laboratory result is most consistent with hyperparathyroidism?',
    options: [
      'Calcium 11.8 mg/dL and phosphate 2.1 mg/dL.',
      'Calcium 7.2 mg/dL and phosphate 5.8 mg/dL.',
      'Sodium 128 mEq/L and potassium 5.8 mEq/L.',
      'Magnesium 1.0 mg/dL and calcium 7.8 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Parathyroid hormone raises serum calcium and lowers serum phosphate.\n\nIt increases calcium release from bone, increases renal calcium reabsorption, promotes vitamin D activation, and increases phosphate excretion by the kidneys.',
      correctLetter: 'A',
      correctOptionText: 'High calcium and low phosphate.',
      correctExplanation:
        'This is the expected laboratory pattern in primary hyperparathyroidism.\n\nExcess PTH raises serum calcium while increasing urinary phosphate loss.\n\nClinical manifestations may include kidney stones, bone pain, constipation, weakness, neuropsychiatric changes, and dysrhythmias when calcium becomes severely elevated.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Low calcium and high phosphate.',
          explanation: 'This pattern is more consistent with hypoparathyroidism.',
        },
        {
          letter: 'C',
          text: 'Hyponatremia and hyperkalemia.',
          explanation: 'This pattern is more characteristic of adrenal insufficiency.',
        },
        {
          letter: 'D',
          text: 'Low magnesium and low calcium.',
          explanation:
            'Severe magnesium deficiency can contribute to hypocalcemia, but this is not the classic hyperparathyroid pattern.',
        },
      ],
      closestDistractor:
        'B. It is the mirror image of the correct pattern and therefore a common NCLEX trap.',
      nclexKeysReasoning:
        'PTH raises calcium.\n\nSo:\n\nHyperparathyroid = Ca up, phosphate down.\n\nHypoparathyroid = Ca down, phosphate up.',
    }),
  },

  // ── Q52 — Adult Health / Endocrine — Post-Thyroidectomy Hypoca ────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client 8 hours after thyroidectomy develops perioral tingling and muscle spasms. Laboratory results show:\n\nCalcium 6.9 mg/dL\nPhosphate 5.6 mg/dL\n\nWhich complication is most likely?',
    options: [
      'Acute hypoparathyroidism.',
      'Hyperparathyroidism.',
      'Thyroid storm.',
      'Diabetes insipidus.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'The parathyroid glands may be accidentally injured, removed, or devascularized during thyroid surgery.\n\nLoss of PTH causes calcium to fall and phosphate to rise.\n\nHypocalcemia increases neuromuscular excitability and can produce tingling, tetany, carpopedal spasm, seizures, and laryngospasm.',
      correctLetter: 'A',
      correctOptionText: 'Acute hypoparathyroidism.',
      correctExplanation:
        'The timing after thyroidectomy and the laboratory pattern strongly support parathyroid dysfunction.\n\nCalcium is markedly decreased.\n\nPhosphate is elevated because PTH is no longer promoting phosphate excretion.\n\nThe symptoms of perioral tingling and muscle spasms are classic manifestations of symptomatic hypocalcemia.\n\nThis client must be assessed for airway compromise because laryngospasm can occur.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Hyperparathyroidism.',
          explanation: 'This would produce high calcium and low phosphate.',
        },
        {
          letter: 'C',
          text: 'Thyroid storm.',
          explanation:
            'Thyroid storm causes severe hypermetabolism, high fever, marked tachycardia, agitation, and cardiovascular instability, not this calcium-phosphate pattern.',
        },
        {
          letter: 'D',
          text: 'Diabetes insipidus.',
          explanation: 'DI causes excessive dilute urine and hypernatremia.',
        },
      ],
      closestDistractor:
        'B. Both involve parathyroid function, but the direction of calcium and phosphate is opposite.',
      nclexKeysReasoning:
        'After thyroidectomy, new tingling or spasms should immediately make you think:\n\nParathyroid injury → calcium down → tetany.',
    }),
  },

  // ── Q53 — Adult Health / Endocrine — HHS ──────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client has:\n\nGlucose 620 mg/dL\nSerum osmolality 330 mOsm/kg\nMinimal serum ketones\npH 7.38\n\nWhich condition is most consistent with these findings?',
    options: [
      'Hyperosmolar hyperglycemic state.',
      'Diabetic ketoacidosis.',
      'SIADH.',
      'Addisonian crisis.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Hyperosmolar hyperglycemic state is characterized by profound hyperglycemia and hyperosmolality with minimal or absent significant ketoacidosis.\n\nIt commonly causes severe dehydration and neurological changes.',
      correctLetter: 'A',
      correctOptionText: 'Hyperosmolar hyperglycemic state.',
      correctExplanation:
        'The glucose is extremely elevated.\n\nThe serum osmolality is high.\n\nKetones are minimal.\n\nThe pH is near normal, indicating the absence of major ketoacidosis.\n\nThis is the classic laboratory picture of HHS.\n\nThe client is at risk for profound dehydration, electrolyte disturbances, neurological deterioration, seizures, shock, and thrombotic complications.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Diabetic ketoacidosis.',
          explanation:
            'DKA typically includes metabolic acidosis, positive ketones, and a reduced bicarbonate level.',
        },
        {
          letter: 'C',
          text: 'SIADH.',
          explanation: 'SIADH causes dilutional hyponatremia and low serum osmolality.',
        },
        {
          letter: 'D',
          text: 'Addisonian crisis.',
          explanation:
            'Adrenal crisis is associated with hypotension, hyponatremia, hyperkalemia, and often hypoglycemia.',
        },
      ],
      closestDistractor:
        'B. Both are diabetic emergencies, but the absence of major ketosis and acidosis favors HHS.',
      nclexKeysReasoning:
        'HHS:\n\nVery high glucose.\n\nVery high osmolality.\n\nMinimal ketones.\n\nNo major acidosis.',
    }),
  },

  // ── Q54 — Adult Health / Endocrine — DKA ──────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'A client with type 1 diabetes has:\n\nGlucose 410 mg/dL\npH 7.22\nHCO₃⁻ 14 mEq/L\nPositive serum ketones\n\nWhich condition is most consistent with these findings?',
    options: [
      'Diabetic ketoacidosis.',
      'Hyperosmolar hyperglycemic state.',
      'Metabolic alkalosis.',
      'Diabetes insipidus.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'DKA results from severe insulin deficiency.\n\nWithout adequate insulin, the body breaks down fat, producing acidic ketone bodies.\n\nThis leads to metabolic acidosis.',
      correctLetter: 'A',
      correctOptionText: 'Diabetic ketoacidosis.',
      correctExplanation:
        'The findings are classic:\n\nGlucose is elevated.\n\nKetones are present.\n\npH is low.\n\nBicarbonate is low.\n\nThese findings confirm a high-anion-gap metabolic acidosis caused by ketone accumulation.\n\nThe client may also have dehydration, potassium shifts, Kussmaul respirations, abdominal pain, and altered mental status.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'HHS.',
          explanation:
            'HHS usually produces much higher glucose and osmolality with little or no significant ketoacidosis.',
        },
        {
          letter: 'C',
          text: 'Metabolic alkalosis.',
          explanation: 'The pH and bicarbonate are both low, not high.',
        },
        {
          letter: 'D',
          text: 'Diabetes insipidus.',
          explanation: 'DI affects water balance rather than glucose and ketone metabolism.',
        },
      ],
      closestDistractor:
        'B. Both are hyperglycemic emergencies, but DKA has ketones plus metabolic acidosis.',
      nclexKeysReasoning:
        'DKA = three major pieces:\n\nHyperglycemia.\n\nKetones.\n\nMetabolic acidosis.',
    }),
  },

  // ── Q55 — Adult Health / Cardiovascular — Digoxin + Hypokalemia ───
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText: 'Which electrolyte abnormality is especially concerning in a client taking digoxin?',
    options: [
      'Potassium 2.8 mEq/L.',
      'Sodium 138 mEq/L.',
      'Calcium 9.2 mg/dL.',
      'Chloride 102 mEq/L.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Hypokalemia increases susceptibility to digoxin toxicity.\n\nPotassium and digoxin interact at the sodium-potassium ATPase pump.\n\nWhen potassium is low, digoxin can bind more strongly, increasing toxic effects.',
      correctLetter: 'A',
      correctOptionText: 'Potassium 2.8 mEq/L.',
      correctExplanation:
        'This is significant hypokalemia.\n\nA client taking digoxin with a potassium this low is at increased risk for bradycardia, AV block, ventricular dysrhythmias, nausea, vomiting, confusion, and visual disturbances.\n\nThe nurse should report the potassium abnormality and review digoxin administration before giving the medication.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 138 mEq/L.',
          explanation: 'This is normal.',
        },
        {
          letter: 'C',
          text: 'Calcium 9.2 mg/dL.',
          explanation: 'This is within the expected range.',
        },
        {
          letter: 'D',
          text: 'Chloride 102 mEq/L.',
          explanation: 'This is within the normal range.',
        },
      ],
      closestDistractor:
        'None. Hypokalemia is the key electrolyte interaction with digoxin toxicity.',
      nclexKeysReasoning:
        'Digoxin + low potassium = danger.\n\nAlways pair digoxin questions with:\n\nPulse.\n\nPotassium.\n\nRenal function.\n\nToxicity symptoms.',
    }),
  },

  // ── Q56 — Pharmacology / Therapeutic Drug Monitoring — Vancomycin ─
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'A client receiving vancomycin has worsening renal function. Which laboratory trend is most important for the LPN/LVN to report?',
    options: [
      'Creatinine increasing from 0.9 to 2.1 mg/dL.',
      'Sodium increasing from 137 to 139 mEq/L.',
      'Hemoglobin decreasing from 13.5 to 13.2 g/dL.',
      'Platelets increasing from 210,000 to 230,000/mm³.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Vancomycin can contribute to nephrotoxicity, especially when serum exposure is excessive or when other nephrotoxic medications are present.\n\nA significant rise in creatinine may indicate acute kidney injury and can also reduce drug clearance, further increasing vancomycin exposure.',
      correctLetter: 'A',
      correctOptionText: 'Creatinine increasing from 0.9 to 2.1 mg/dL.',
      correctExplanation:
        'This represents a substantial decline in renal function.\n\nThe trend is more important than a single isolated value.\n\nBecause vancomycin is primarily eliminated through the kidneys, impaired renal function may require dosing adjustment and additional drug-level monitoring.\n\nThe LPN/LVN should report this change promptly before further doses are given if required by facility protocol.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Sodium 137 to 139 mEq/L.',
          explanation: 'Both values are within the normal range.',
        },
        {
          letter: 'C',
          text: 'Hemoglobin 13.5 to 13.2 g/dL.',
          explanation: 'This is a small change and is not clinically significant by itself.',
        },
        {
          letter: 'D',
          text: 'Platelets 210,000 to 230,000/mm³.',
          explanation: 'Both are normal values.',
        },
      ],
      closestDistractor:
        'None. The creatinine trend clearly signals possible medication-related renal injury.',
      nclexKeysReasoning:
        'For nephrotoxic medications, look for trend, not just “abnormal or normal.”\n\nA doubling of creatinine is much more important than a small fluctuation in another normal lab.',
    }),
  },

  // ── Q57 — Pharmacology / Therapeutic Drug Monitoring — Gentamicin ─
  {
    category: 'Pharmacology',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'A client receiving gentamicin reports tinnitus and dizziness. Which laboratory result would increase concern for medication toxicity?',
    options: [
      'Creatinine 2.3 mg/dL.',
      'Hemoglobin 12.8 g/dL.',
      'Sodium 140 mEq/L.',
      'Platelets 250,000/mm³.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Gentamicin is an aminoglycoside with important nephrotoxic and ototoxic effects.\n\nRenal impairment decreases aminoglycoside clearance, allowing serum concentrations to rise and increasing toxicity risk.',
      correctLetter: 'A',
      correctOptionText: 'Creatinine 2.3 mg/dL.',
      correctExplanation:
        'This suggests impaired kidney function.\n\nThe client is already reporting tinnitus and dizziness, which are concerning for ototoxicity.\n\nReduced renal clearance increases the likelihood that gentamicin exposure has become excessive.\n\nThe nurse should promptly report both the symptoms and renal-function abnormality.\n\nDrug-level monitoring and dose adjustment may be required.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Hemoglobin 12.8 g/dL.',
          explanation: 'This does not indicate aminoglycoside toxicity.',
        },
        {
          letter: 'C',
          text: 'Sodium 140 mEq/L.',
          explanation: 'This is normal.',
        },
        {
          letter: 'D',
          text: 'Platelets 250,000/mm³.',
          explanation: 'This is normal.',
        },
      ],
      closestDistractor: 'None.',
      nclexKeysReasoning:
        'Gentamicin toxicity questions = ears + kidneys.\n\nTinnitus plus elevated creatinine should immediately raise concern.',
    }),
  },

  // ── Q58 — Adult Health / Infection — Febrile Neutropenia ──────────
  {
    category: 'Adult Health',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'hard',
    questionText:
      'A client receiving chemotherapy has:\n\nWBC 1,200/mm³\nANC 300/mm³\nTemperature 38.4°C (101.1°F)\n\nWhich interpretation is most appropriate?',
    options: [
      'Febrile neutropenia requiring urgent evaluation.',
      'Mild leukopenia that can be managed at the next routine appointment.',
      'Normal chemotherapy-related suppression without immediate concern.',
      'Isolated fever unrelated to immune function.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'An ANC below 500/mm³ indicates severe neutropenia.\n\nWhen fever occurs in this setting, the client may have a serious bacterial or fungal infection even if there are few localizing signs.\n\nThe inflammatory response may be blunted because neutrophils are severely depleted.',
      correctLetter: 'A',
      correctOptionText: 'Febrile neutropenia requiring urgent evaluation.',
      correctExplanation:
        'The ANC of 300/mm³ places the client at very high infection risk.\n\nThe fever of 38.4°C is clinically significant and should not be dismissed as a routine chemotherapy effect.\n\nThe client needs prompt cultures, assessment for infection, and rapid antimicrobial treatment according to protocol.\n\nDelaying treatment can allow infection to progress rapidly to sepsis.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'Mild leukopenia.',
          explanation: 'This is not mild. ANC 300 represents severe neutropenia.',
        },
        {
          letter: 'C',
          text: 'Normal suppression without immediate concern.',
          explanation:
            'Bone marrow suppression may be expected after chemotherapy, but severe neutropenia with fever is an emergency.',
        },
        {
          letter: 'D',
          text: 'Isolated fever unrelated to immune function.',
          explanation: 'The immune suppression makes the fever particularly significant.',
        },
      ],
      closestDistractor:
        'C. Chemotherapy can cause expected bone marrow suppression, but the combination of ANC below 500 plus fever changes the situation into an urgent clinical problem.',
      nclexKeysReasoning:
        'ANC <500 = severe neutropenia.\n\nAdd fever = emergency.',
    }),
  },

  // ── Q59 — Adult Health / Liver Disorders — Albumin Synthetic Fn ───
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'Which laboratory result most strongly suggests impaired hepatic protein synthesis in a client with chronic liver disease?',
    options: [
      'Albumin 2.4 g/dL.',
      'ALT 82 units/L.',
      'AST 74 units/L.',
      'Bilirubin 1.4 mg/dL.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'The liver synthesizes albumin.\n\nWhen chronic liver disease significantly impairs synthetic function, serum albumin decreases.\n\nBecause albumin has a relatively long half-life, a low level often reflects chronic rather than abrupt dysfunction.',
      correctLetter: 'A',
      correctOptionText: 'Albumin 2.4 g/dL.',
      correctExplanation:
        'This is substantially reduced.\n\nLow albumin indicates impaired protein synthesis and contributes to edema and ascites by lowering plasma oncotic pressure.\n\nIt may also reflect malnutrition, so the value should always be interpreted in clinical context.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'ALT 82 units/L.',
          explanation: 'ALT elevation reflects hepatocellular injury more than synthetic function.',
        },
        {
          letter: 'C',
          text: 'AST 74 units/L.',
          explanation: 'AST also reflects cellular injury and is not specific for protein-synthesis capability.',
        },
        {
          letter: 'D',
          text: 'Bilirubin 1.4 mg/dL.',
          explanation:
            'A mild bilirubin elevation may reflect impaired bilirubin processing or excretion but does not directly measure protein synthesis.',
        },
      ],
      closestDistractor:
        'D. Bilirubin is a liver-related laboratory value, but albumin more directly reflects the liver\'s ability to synthesize protein.',
      nclexKeysReasoning:
        'Liver tests answer different questions:\n\nAST/ALT = injury.\n\nAlbumin/INR = synthetic function.\n\nBilirubin = processing/excretion.',
    }),
  },

  // ── Q60 — Adult Health / Laboratory Interpretation — Mixed Electrolytes
  // NOTE: stem disambiguated to avoid partial-match collision with
  // existing DB row _id 6a81cd6f8d7f591cb490fc56 (Batch 1 Q1 potassium-only).
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN reviews morning laboratory results for four clients with possible electrolyte disturbances. Which client should be assessed first?',
    options: [
      'Sodium 132 mEq/L in a client taking hydrochlorothiazide who reports mild nausea.',
      'Calcium 7.8 mg/dL in a client who reports tingling in the fingertips.',
      'Potassium 6.3 mEq/L in a client with chronic kidney disease who has a widened QRS complex.',
      'Magnesium 1.6 mg/dL in a client who reports mild leg cramps.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Laboratory prioritization requires combining the severity of the value with the client\'s clinical manifestations.\n\nA widened QRS complex in a hyperkalemic client indicates significant cardiac conduction disturbance.\n\nSevere hyperkalemia can rapidly progress to sine-wave ECG changes, ventricular fibrillation, or asystole.',
      correctLetter: 'C',
      correctOptionText: 'Potassium 6.3 mEq/L with widened QRS complex.',
      correctExplanation:
        'This is a potentially life-threatening cardiac emergency.\n\nThe potassium is severely elevated, and the ECG already demonstrates advanced conduction effects.\n\nThe client with chronic kidney disease is particularly vulnerable because potassium excretion is impaired.\n\nThe LPN/LVN should immediately assess the client, place or maintain the client on cardiac monitoring, and promptly notify the RN/provider.\n\nEmergency treatment may include interventions that stabilize the myocardium, shift potassium intracellularly, and remove potassium from the body.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Sodium 132 mEq/L with mild nausea.',
          explanation: 'This is mild hyponatremia without neurological compromise.',
        },
        {
          letter: 'B',
          text: 'Calcium 7.8 mg/dL with fingertip tingling.',
          explanation:
            'This indicates symptomatic hypocalcemia and requires timely follow-up.\n\nHowever, no airway compromise, seizure activity, or dangerous cardiac manifestation is described.',
        },
        {
          letter: 'D',
          text: 'Magnesium 1.6 mg/dL with mild cramps.',
          explanation: 'This represents mild hypomagnesemia and is less urgent.',
        },
      ],
      closestDistractor:
        'B. Symptomatic hypocalcemia is important and could progress to tetany or laryngospasm.\n\nHowever, option C already shows severe hyperkalemia affecting cardiac conduction.',
      nclexKeysReasoning:
        'When several labs are abnormal, prioritize the one affecting:\n\nHeart. Brain. Airway. Perfusion.\n\nPotassium 6.3 + widened QRS = immediate cardiac danger.',
    }),
  },
];

// ── Super admin attribution ────────────────────────────────────────────
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2211@gmail.com';

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log('═'.repeat(70));
  log('Insert NCLEX-PN Values & Laboratory Master Bank — BATCH 3 (Q41–Q60)');
  log(`Mode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);
  log(`Questions to insert: ${questions.length}`);
  log('NOTE: ChatGPT summary section ("VALUES INTRODUCED IN BATCH 3") EXCLUDED.');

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
