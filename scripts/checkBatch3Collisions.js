/**
 * checkBatch3Collisions.js
 * ───────────────────────────────
 * Verifies that Batch 3 (Q41-Q60) of the NCLEX-PN Values & Laboratory
 * Master Bank is NOT already in the DB. Only Batch 1+2 (Q1-Q40) should
 * be present from Task 37.
 *
 * Run:  node scripts/checkBatch3Collisions.js
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[check-batch3]`, ...args);

// Load stems extracted from the Batch 3 file
const stems = require('./batch3Stems.json');

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  log(`Checking ${stems.length} Batch 3 question stems (Q41-Q60) against existing DB`);
  log('═'.repeat(70));

  let collisions = 0;
  let pnCountBefore = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Current NCLEX-PN question count in DB: ${pnCountBefore}`);
  log('═'.repeat(70));

  for (const { qnum, stem } of stems) {
    // Try exact match first
    let exact = await Question.findOne({ questionText: stem });
    if (exact) {
      collisions++;
      log(`  Q${qnum} COLLISION (exact) with _id ${exact._id}`);
      log(`     category=${exact.category}, clientNeed=${exact.clientNeed}, correctAnswer=${exact.correctAnswer}`);
      log(`     text: ${stem.substring(0, 100).replace(/\n/g, ' ')}...`);
      continue;
    }
    // Try a partial match (first 80 chars) in case of minor formatting differences
    const head = stem.substring(0, 80).replace(/\n/g, ' ');
    let partial = await Question.findOne({
      questionText: { $regex: head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' },
    });
    if (partial) {
      collisions++;
      log(`  Q${qnum} COLLISION (partial) with _id ${partial._id}`);
      log(`     category=${partial.category}, correctAnswer=${partial.correctAnswer}`);
      log(`     text: ${stem.substring(0, 100).replace(/\n/g, ' ')}...`);
      continue;
    }
    log(`  Q${qnum} OK (not in DB)`);
  }

  log('═'.repeat(70));
  log(`Collisions: ${collisions}/${stems.length}`);
  if (collisions === 0) {
    log('✅ Batch 3 (Q41-Q60) is NOT in the DB. Only Batch 1+2 (Q1-Q40) is present.');
  } else {
    log(`⚠️  ${collisions} Batch 3 questions are ALREADY in the DB — investigate before inserting.`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
