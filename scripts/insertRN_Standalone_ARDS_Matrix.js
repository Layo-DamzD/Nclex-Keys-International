/**
 * Insert RN Standalone Matrix: ARDS vs Cardiogenic Pulmonary Edema Differentiation
 * 
 * Case Study 10 of 50 — Nursing Exam Keys platform
 * Standalone NGN matrix question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ARDS_Matrix.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_ARDS_Matrix.js --apply       # insert
 */

const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');

  const admin = await User.findOne({
    email: SUPERADMIN_EMAIL,
    role: { $in: ['admin', 'superadmin'] }
  });

  if (!admin) {
    console.error(`Admin not found: ${SUPERADMIN_EMAIL}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`Admin: ${admin.email} (${admin._id})`);

  const questionData = {
    type: 'matrix',
    programType: 'NCLEX-RN',
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,
    reviewedAt: new Date(),
    reviewedBy: admin._id,
    uploadedBy: admin._id,

    questionText: `A 54-year-old client is hospitalized for 2 days with severe pyelonephritis complicated by gram-negative bacteremia. Past medical history includes type 2 diabetes mellitus and hypertension. No history of chronic lung disease or heart failure. Over the previous 24 hours, the client has received IV antimicrobials and fluid resuscitation for sepsis-associated hypotension. At the beginning of the night shift, the client is on O2 at 4L NC with SpO2 93%. Over several hours, the respiratory rate gradually increases and SpO2 falls. The nurse increases O2 per prescription, but oxygenation continues to deteriorate. At 0315, the client states: "I feel like I'm breathing, but the oxygen isn't doing anything."

Assessment findings: Temp 38.5\u00B0C, HR 122/min, RR 34/min, BP 104/64 mmHg, SpO2 84% despite high-concentration supplemental O2. The client appears anxious and restless with rapid, labored respirations. Diffuse fine crackles are auscultated bilaterally. No jugular venous distention is present. No peripheral edema is present. Urine output is 45 mL in the previous hour.

Diagnostics: Chest radiograph reveals new diffuse bilateral pulmonary opacities. ABG: pH 7.46, PaCO2 31 mmHg, PaO2 54 mmHg, HCO3 22 mEq/L. The provider documents bilateral opacities not fully explained by cardiac failure or fluid overload.

For each finding, indicate whether it primarily Supports Acute Respiratory Distress Syndrome, Suggests Cardiogenic Pulmonary Edema Instead, or is Nonspecific and Must Be Interpreted With Other Findings.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Supports ARDS',
      'Suggests Cardiogenic Pulmonary Edema',
      'Nonspecific'
    ],

    matrixRows: [
      {
        rowText: 'Recent severe sepsis',
        correctColumns: [0]
      },
      {
        rowText: 'New diffuse bilateral pulmonary opacities',
        correctColumns: [0]
      },
      {
        rowText: 'SpO2 84% despite high-concentration oxygen',
        correctColumns: [0]
      },
      {
        rowText: 'Absence of jugular venous distention',
        correctColumns: [0]
      },
      {
        rowText: 'Bilateral fine crackles',
        correctColumns: [2]
      },
      {
        rowText: 'Heart rate 122/min',
        correctColumns: [2]
      },
      {
        rowText: 'No peripheral edema',
        correctColumns: [0]
      },
      {
        rowText: 'PaO2 54 mmHg despite substantial oxygen support',
        correctColumns: [0]
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

Distinguishing ARDS From Cardiogenic Pulmonary Edema — Not Just Recognizing Fluid in the Lungs

This question tests whether the nurse can differentiate acute respiratory distress syndrome (ARDS) from cardiogenic pulmonary edema when both present with pulmonary infiltrates and hypoxemia. The critical NCLEX concept is that bilateral crackles and pulmonary opacities are NONSPECIFIC — they occur in both conditions. The nurse must use the clinical context, pathophysiology, and specific discriminating findings to determine WHY fluid is in the lungs.

ARDS is a noncardiogenic form of pulmonary edema caused by increased permeability of the alveolar-capillary membrane. Inflammatory mediators (triggered by sepsis, trauma, pancreatitis, transfusion, aspiration, or other insults) damage the pulmonary capillary endothelium and alveolar epithelium, allowing protein-rich fluid to flood the alveolar spaces. This protein-rich exudate inactivates surfactant, causing alveolar collapse, decreased lung compliance, V/Q mismatch, and intrapulmonary shunting — producing severe, refractory hypoxemia.

Cardiogenic pulmonary edema, by contrast, results from elevated pulmonary capillary hydrostatic pressure due to left ventricular failure. The fluid is relatively protein-poor (transudate), and the alveolar-capillary membrane itself remains structurally intact. The key difference is the mechanism: ARDS is a permeability problem; cardiogenic edema is a hydrostatic pressure problem.

Correct Classifications:

1. Recent severe sepsis → Supports ARDS
Sepsis is the most common trigger for ARDS. The gram-negative bacteremia triggers a systemic inflammatory response that damages the pulmonary capillary endothelium and alveolar epithelium. This is a direct, well-established ARDS risk factor. While sepsis can also cause myocardial depression (septic cardiomyopathy), the client has no prior heart failure history and no clinical signs of volume overload (no JVD, no peripheral edema). The sepsis itself is far more likely to be driving ARDS than cardiogenic edema. On NCLEX, identifying the precipitating insult is essential: sepsis + acute pulmonary deterioration + no cardiac history strongly points toward ARDS.

2. New diffuse bilateral pulmonary opacities → Supports ARDS
Bilateral opacities are a required diagnostic criterion for ARDS per the Berlin Definition. However, bilateral opacities also occur in cardiogenic pulmonary edema, so this finding must be combined with clinical context. In this scenario, the opacities are new, developing acutely over hours in a client with sepsis, severe hypoxemia, and no cardiac failure. The provider’s documentation explicitly states the opacities are not fully explained by cardiac failure or fluid overload. When combined with the sepsis trigger, the acute timeline, and the absence of cardiac findings, bilateral opacities support ARDS. The NCLEX distinction: bilateral opacities alone are nonspecific, but in THIS clinical context they support ARDS.

3. SpO2 84% despite high-concentration oxygen → Supports ARDS
This is refractory hypoxemia — oxygen saturation remains dangerously low despite escalating supplemental oxygen. In ARDS, intrapulmonary shunting (blood passing through non-ventilated, fluid-filled alveoli without gas exchange) creates a physiological pathway where inhaled oxygen never reaches the blood. Increasing FiO2 cannot correct shunt physiology because the problem is not insufficient oxygen delivery to functional alveoli — it is that blood bypasses the alveoli entirely. While severe hypoxemia can also occur in cardiogenic edema, the degree of refractoriness (SpO2 84% on high-concentration O2) is characteristic of the shunting seen in ARDS. The client’s own statement — "I feel like I'm breathing, but the oxygen isn't doing anything" — is a clinical description of shunt physiology.

4. Absence of jugular venous distention → Supports ARDS
JVD reflects elevated central venous pressure, typically from right-sided heart failure, volume overload, or pulmonary hypertension. In cardiogenic pulmonary edema, elevated left-sided filling pressures eventually transmit backward, and JVD is a common finding. The ABSENCE of JVD in this client makes cardiogenic volume overload less convincing. This does not prove ARDS by itself, but it removes a finding that would support cardiogenic edema, thereby strengthening the ARDS diagnosis by exclusion. On NCLEX, the absence of expected cardiogenic findings (JVD, edema, S3/S4) is as important as the presence of ARDS-supporting findings.

5. Bilateral fine crackles → Nonspecific
This is the KEY TRAP of the entire question. Bilateral fine crackles occur in ARDS, cardiogenic pulmonary edema, pneumonia, pulmonary fibrosis, interstitial lung disease, and atelectasis. Crackles simply indicate that fluid, exudate, or inflammatory material is present in the alveoli or small airways — they tell you that fluid IS there but NOT WHY it is there. Many test-takers will be tempted to classify crackles as supporting ARDS because the overall scenario clearly points to ARDS. However, the question asks whether each finding PRIMARILY supports a specific diagnosis. Crackles cannot distinguish between ARDS and cardiogenic edema and must be classified as nonspecific. This is a critical test-taking distinction: do not let the overall clinical picture cause you to misclassify an individual finding that is genuinely ambiguous.

6. Heart rate 122/min → Nonspecific
Tachycardia is a completely nonspecific finding that can result from hypoxemia, fever, sepsis, pain, anxiety, shock, medications (beta-agonists, anticholinergics), hypovolemia, or any physiological stressor. This client has multiple potential causes: sepsis (fever 38.5\u00B0C, bacteremia), hypoxemia (PaO2 54 mmHg), anxiety, and possible relative hypovolemia (BP 104/64 after fluid resuscitation). Tachycardia does not help differentiate ARDS from cardiogenic pulmonary edema and must be classified as nonspecific.

7. No peripheral edema → Supports ARDS
Peripheral edema is a hallmark of fluid overload and heart failure. Its absence, combined with the absence of JVD, no prior heart failure history, and a clear ARDS trigger (sepsis), makes cardiogenic pulmonary edema significantly less likely. In cardiogenic edema, systemic venous congestion typically produces peripheral edema, JVD, and hepatomegaly. The lack of these findings supports the noncardiogenic mechanism of ARDS. This is another instance where the ABSENCE of an expected cardiogenic finding shifts the differential toward ARDS.

8. PaO2 54 mmHg despite substantial oxygen support → Supports ARDS
A PaO2 of 54 mmHg on substantial supplemental oxygen confirms severe gas exchange failure consistent with intrapulmonary shunting. The PaO2/FiO2 (P/F) ratio in this client would be well below 200 (consistent with moderate-to-severe ARDS by Berlin criteria). Shunt physiology — where blood flows through non-ventilated alveoli without participating in gas exchange — is the hallmark mechanism of hypoxemia in ARDS. While cardiogenic edema can also cause significant hypoxemia, the severity and refractoriness (PaO2 54 despite high FiO2) is most characteristic of the permeability injury and shunting in ARDS. The strongest ARDS clue in any scenario is oxygen remaining dangerously low DESPITE substantial supplemental O2.

Closest Distractor Analysis:

The most dangerous distractor is "Bilateral fine crackles." Because the overall clinical picture clearly supports ARDS, many test-takers will classify crackles as supporting ARDS. The NCLEX is specifically testing whether the nurse understands that crackles are a nonspecific finding that cannot distinguish between the two conditions. Classifying them as "Supports ARDS" misses the fundamental point: crackles tell you fluid is in the lungs, but they do NOT tell you WHY. This is the single most likely error on this question.

The second dangerous distractor is "Heart rate 122/min." In a scenario with clear ARDS, test-takers may classify all findings as either supporting ARDS or suggesting cardiogenic edema, feeling compelled to distribute answers across columns. NCLEX matrix questions do NOT require every column to be used. If a finding is genuinely nonspecific, classify it as nonspecific even if one column has many entries and another has none. In this case, NO findings strongly suggest cardiogenic pulmonary edema — and that is a valid and correct pattern.

ARDS Pathophysiology Chain:
Sepsis \u2192 systemic inflammatory response \u2192 release of inflammatory mediators (TNF-alpha, IL-1, IL-6) \u2192 damage to pulmonary capillary endothelium and alveolar type I/II epithelial cells \u2192 increased alveolar-capillary membrane permeability \u2192 protein-rich fluid and inflammatory cells flood alveolar spaces \u2192 surfactant inactivation and dysfunction \u2192 alveolar collapse (atelectasis) \u2192 decreased lung compliance \u2192 V/Q mismatch and intrapulmonary shunting \u2192 severe, refractory hypoxemia.

Compare the Mechanisms:
- ARDS = permeability problem \u2192 protein-rich exudate \u2192 surfactant loss \u2192 alveolar collapse \u2192 shunt \u2192 refractory hypoxemia
- Cardiogenic edema = hydrostatic pressure problem \u2192 protein-poor transudate \u2192 surfactant relatively preserved \u2192 alveoli remain open \u2192 V/Q mismatch (not true shunt) \u2192 hypoxemia more responsive to O2

ARDS is NOT simply "fluid overload in the lungs." Giving diuretics misses the pathophysiology entirely. The treatment target in early ARDS is the underlying cause (antimicrobials for sepsis), supportive oxygenation (often requiring PEEP or mechanical ventilation), and lung-protective strategies — not volume removal. The nurse who recognizes ARDS early can advocate for appropriate escalation before respiratory failure progresses to the point of intubation.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Matrix Columns: ${questionData.matrixColumns.length}`);
  console.log(`Matrix Rows: ${questionData.matrixRows.length}`);
  questionData.matrixRows.forEach((r, i) => {
    console.log(`  Row ${i + 1}: ${r.rowText} \u2192 col [${r.correctColumns}]`);
  });

  // Check duplicate
  const existing = await Question.findOne({
    questionText: questionData.questionText,
    type: questionData.type
  });
  if (existing) {
    console.log('');
    console.log(`ALREADY EXISTS: ${existing._id}`);
    await mongoose.disconnect();
    return;
  }

  if (!APPLY) {
    console.log('');
    console.log('Dry-run complete. Use --apply to insert.');
    await mongoose.disconnect();
    return;
  }

  // Insert
  const saved = await Question.create(questionData);
  console.log('');
  console.log(`INSERTED! Question ID: ${saved._id}`);

  // Update admin question count
  await User.updateOne(
    { _id: admin._id },
    { $inc: { questionsUploaded: 1 } }
  );
  console.log('Admin question count incremented by 1.');

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(err => {
  console.error('FATAL:', err);
  mongoose.disconnect();
  process.exit(1);
});
