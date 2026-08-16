/**
 * verifyOnlyBatch1and2Inserted.js
 * ───────────────────────────────
 * Double-check: confirm ONLY Batch 1 (Q1-Q20) and Batch 2 (Q21-Q40) of the
 * Values & Laboratory Master Bank are in the DB. Verify NONE of Batch 3
 * (Q41-Q60) content was accidentally inserted during Task 37.
 *
 * Strategy: search DB for known Batch 3 distinctive option strings.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[verify-batch1-2-only]`, ...args);

// Distinctive option strings from Batch 3 (Q41-Q60) — these are unique enough
// that if they appear in any DB row's options array, that row was inserted
// from Batch 3 content.
const batch3DistinctiveOptions = [
  // Q41
  'Creatinine 3.9 mg/dL, potassium 6.0 mEq/L, and urine output of 15 mL/hr.',
  // Q42
  'BUN disproportionately elevated compared with creatinine.',
  // Q43
  'Hypokalemic, hypochloremic metabolic alkalosis.',
  // Q44 — use the FULL correct answer from Batch 3 Q44 to avoid substring false-positive
  // (Batch 1 Q14 has "Uncompensated metabolic acidosis" — substring of "compensated..." would match)
  'Partially compensated metabolic acidosis.',
  // Q45
  'LDL 195 mg/dL with HDL 35 mg/dL and known coronary artery disease.',
  // Q46
  'Troponin elevated and rising, CK-MB elevated, myoglobin elevated.',
  // Q47
  'Macrocytic anemia secondary to vitamin B12 deficiency.',
  // Q48
  'Low hemoglobin, high indirect bilirubin, high LDH, low haptoglobin.',
  // Q50
  'Platelets 42,000/mm³, fibrinogen decreased, D-dimer markedly elevated.',
  // Q53
  'Glucose 620 mg/dL, serum osmolality 330 mOsm/kg, minimal serum ketones, pH 7.30.',
  // Q55
  'Potassium 2.9 mEq/L in a client taking digoxin for atrial fibrillation.',
  // Q58
  'WBC 1,200/mm³, ANC 300/mm³, temperature 38.4°C (101.1°F).',
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  log(`Searching DB for ${batch3DistinctiveOptions.length} distinctive Batch 3 option strings...`);
  log('═'.repeat(70));

  let hits = 0;
  for (const needle of batch3DistinctiveOptions) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const doc = await Question.findOne({
      options: { $elemMatch: { $regex: escaped, $options: 'i' } },
    }).lean();
    if (doc) {
      hits++;
      log(`  HIT  "${needle.substring(0, 60)}..." → _id ${doc._id}`);
    } else {
      log(`  MISS "${needle.substring(0, 60)}..."  (not in DB — correct)`);
    }
  }

  log('═'.repeat(70));
  log(`Hits: ${hits}/${batch3DistinctiveOptions.length}`);
  if (hits === 0) {
    log('✅ CONFIRMED: NO Batch 3 content is in the DB. Only Batch 1+2 was inserted.');
  } else {
    log(`⚠️  ${hits} Batch 3 option strings found in DB — Batch 3 was partially inserted!`);
  }

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Current NCLEX-PN count: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
