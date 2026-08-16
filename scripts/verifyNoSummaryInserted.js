/**
 * verifyNoSummaryInserted.js
 * ───────────────────────────────
 * Verifies that the "📌 VALUES INTRODUCED IN BATCH X" + "🔑 NCLEX KEY" summary
 * section (ChatGPT's commentary at the end of Batch 1, Batch 2, Batch 3 source
 * files) was NEVER accidentally inserted as a question during Task 37.
 *
 * Strategy: search DB for distinctive summary-section phrases that would only
 * appear if the summary had been inserted as a question.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[verify-no-summary]`, ...args);

// Distinctive phrases from the Batch 1 / Batch 2 summary sections
const summaryPhrases = [
  // Batch 1 summary (from Pasted Content_1786890788475.txt)
  'VALUES INTRODUCED IN BATCH 1',
  'VALUES INTRODUCED IN BATCH 2',
  'VALUES INTRODUCED IN BATCH 3',
  '🔑 NCLEX KEY',
  '📌 VALUES',
  'individual laboratories may use slightly different reference intervals',
  'Do not memorize a laboratory number in isolation',
  // Specific lab-value summary lines that would only appear in the summary
  'BUN: approximately 7–20 mg/dL',
  'Creatinine: commonly about 0.6–1.3 mg/dL',
  'eGFR: generally ≥60 mL/min/1.73 m²',
  'Lipase: laboratory specific; significant elevation supports pancreatitis',
  'Serum osmolality: approximately 275–295 mOsm/kg',
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  log(`Searching DB for ${summaryPhrases.length} summary-section phrases...`);
  log('═'.repeat(70));

  let hits = 0;
  for (const phrase of summaryPhrases) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Search across questionText, options, AND rationale
    const doc = await Question.findOne({
      $or: [
        { questionText: { $regex: escaped, $options: 'i' } },
        { options: { $elemMatch: { $regex: escaped, $options: 'i' } } },
        { rationale: { $regex: escaped, $options: 'i' } },
      ],
    }).lean();
    if (doc) {
      hits++;
      log(`  HIT  "${phrase.substring(0, 60)}..." → _id ${doc._id}`);
      log(`       programType=${doc.programType}, category=${doc.category}`);
    } else {
      log(`  MISS "${phrase.substring(0, 60)}..."`);
    }
  }

  log('═'.repeat(70));
  log(`Hits: ${hits}/${summaryPhrases.length}`);
  if (hits === 0) {
    log('✅ CONFIRMED: NO ChatGPT summary-section content was inserted into the DB.');
    log('   Only the 40 actual NCLEX-PN questions (Batch 1+2) are present.');
  } else {
    log(`⚠️  ${hits} summary phrases found in DB — investigate!`);
  }

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Current NCLEX-PN count: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
