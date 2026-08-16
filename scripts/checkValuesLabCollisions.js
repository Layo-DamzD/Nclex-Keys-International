/**
 * checkValuesLabCollisions.js
 * ───────────────────────────────
 * Checks the 40 NEW Values & Laboratory Master Bank questions against existing
 * PN questionTexts in the DB.
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[check-values-lab]`, ...args);

// ── 40 NEW questions from "NCLEX-PN Values & Laboratory Master Bank" ──
// (Batch 1: Q1-Q20 from file 1; Batch 2: Q21-Q40 from file 2)
const newBatch = [
  // Batch 1: Q1-Q20
  'The LPN/LVN reviews morning laboratory results for four clients. Which client should the nurse assess first?',
  'Which client with an abnormal serum sodium level requires priority intervention?',
  'The LPN/LVN reviews laboratory results for a client reporting perioral tingling and hand spasms. Which result best explains these findings?',
  'Which finding in a client with a magnesium level of 1.1 mg/dL requires the greatest concern?',
  'A client is scheduled for a diagnostic study requiring iodinated contrast. Which laboratory result should the LPN/LVN report before the procedure?',
  'The LPN/LVN receives laboratory results for a client who reports substernal pressure radiating to the left arm. Which result is most important to report immediately?',
  'A client has progressive dyspnea, orthopnea, bilateral crackles, and dependent edema. Which laboratory result most strongly supports the suspected diagnosis?',
  'The LPN/LVN reviews morning laboratory results. Which client requires priority assessment?',
  'Which platelet count places a client at the greatest risk for spontaneous bleeding?',
  'The LPN/LVN reviews laboratory results for four clients receiving warfarin. Which client requires priority follow-up?',
  'Which laboratory value is commonly used to monitor an IV unfractionated heparin infusion when the facility uses clotting-time monitoring?',
  'Which fasting blood glucose value is within the generally accepted normal range for an adult without diabetes?',
  'The LPN/LVN reinforces teaching about hemoglobin A1C testing. Which statement by the client demonstrates correct understanding?',
  'The LPN/LVN reviews the following arterial blood gas results:\n\npH 7.28\nPaCO₂ 58 mmHg\nHCO₃⁻ 25 mEq/L\n\nWhich interpretation is most appropriate?',
  'Which arterial blood gas value represents a normal arterial pH?',
  'Which WBC value falls within the commonly accepted adult reference range?',
  'The LPN/LVN is caring for a client receiving chemotherapy. Which finding requires priority action?',
  'A client with advanced cirrhosis has generalized edema and ascites. Which laboratory finding contributes to the development of these manifestations?',
  'A client has primary hypothyroidism. Which laboratory pattern should the LPN/LVN expect?',
  'The LPN/LVN prepares to administer digoxin to a client with heart failure. The client reports nausea and seeing yellow-green halos. The apical pulse is 52/min. Which action is most appropriate?',
  // Batch 2: Q21-Q40
  'The LPN/LVN reviews laboratory results for four clients with kidney disorders. Which result requires priority follow-up?',
  'Which laboratory value is most useful for estimating overall kidney filtration when interpreted with the client\'s age, sex, and creatinine?',
  'The LPN/LVN reviews laboratory results for a client with advanced liver disease. Which finding requires the greatest concern?',
  'A client with cirrhosis becomes increasingly confused and develops asterixis. Which laboratory result would most strongly support hepatic encephalopathy?',
  'Which lipid result represents the greatest long-term cardiovascular risk when considered independently?',
  'The LPN/LVN reviews a complete blood count. Which hematocrit result is most concerning when accompanied by hypotension and active gastrointestinal bleeding?',
  'A client has the following laboratory results:\n\nHemoglobin 8.2 g/dL\nMCV 68 fL\nFerritin markedly decreased\n\nWhich condition is most consistent with these findings?',
  'Which laboratory value is most useful for evaluating iron stores in a client suspected of having iron-deficiency anemia?',
  'A client has the following thyroid studies:\n\nTSH 0.01 mIU/L\nFree T4 elevated\n\nWhich interpretation is most consistent with these findings?',
  'A client with suspected adrenal insufficiency has the following findings:\n\nSodium 126 mEq/L\nPotassium 5.9 mEq/L\nGlucose 58 mg/dL\nBlood pressure 84/50 mmHg\n\nWhich condition is most consistent with this pattern?',
  'Which laboratory pattern is most consistent with syndrome of inappropriate antidiuretic hormone secretion?',
  'Which laboratory pattern is most consistent with diabetes insipidus?',
  'The LPN/LVN reviews the following ABG results:\n\npH 7.50\nPaCO₂ 30 mmHg\nHCO₃⁻ 24 mEq/L\n\nWhich interpretation is correct?',
  'The LPN/LVN reviews the following ABG results:\n\npH 7.29\nPaCO₂ 38 mmHg\nHCO₃⁻ 18 mEq/L\n\nWhich interpretation is correct?',
  'The LPN/LVN reviews the following ABG results:\n\npH 7.48\nPaCO₂ 46 mmHg\nHCO₃⁻ 33 mEq/L\n\nWhich interpretation is most appropriate?',
  'A client has severe epigastric pain radiating to the back with nausea and vomiting. Which laboratory result most strongly supports acute pancreatitis?',
  'Which pancreatic enzyme may also increase in acute pancreatitis but is less specific than lipase?',
  'The LPN/LVN reviews laboratory results for four clients with possible infection. Which client requires priority assessment?',
  'The LPN/LVN reviews a complete blood count differential. Which finding most strongly suggests acute bacterial infection?',
  'A client taking lithium has a serum lithium concentration above the therapeutic range and develops coarse tremors, vomiting, slurred speech, and ataxia. Which action is most appropriate?',
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  log(`Checking ${newBatch.length} NEW Values & Lab questions against existing DB`);
  log('═'.repeat(70));

  let collisions = 0;
  for (let i = 0; i < newBatch.length; i++) {
    const qt = newBatch[i];
    // Exact-match check (most reliable for our normalized source content)
    const exact = await Question.findOne({ questionText: qt });
    if (exact) {
      collisions++;
      log(`  Q${i + 1} COLLISION with _id ${exact._id}`);
      log(`     category=${exact.category}, correctAnswer=${exact.correctAnswer}`);
      log(`     text: ${qt.substring(0, 80)}...`);
    } else {
      log(`  Q${i + 1} OK`);
    }
  }

  log('═'.repeat(70));
  log(`Collisions: ${collisions}/${newBatch.length}`);

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
