/**
 * checkBatch11Collisions.js
 * ─────────────────────────────
 * Checks the 20 NEW Batch 11 questions (from latest upload) against existing
 * PN questionTexts in the DB. Reports which ones collide.
 *
 * Also reports the 3 Batch 9 conflicts (Q173, Q175, Q180) for resolution.
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[check-collisions]`, ...args);

// ── 20 NEW questions from latest upload (Pasted Content_1786735126858.txt) ──
const newBatch = [
  'The LPN/LVN receives report on four clients. Which client should the nurse assess first?',
  'The LPN/LVN reviews the medication records of four clients scheduled for diagnostic procedures. Which situation requires priority clarification?',
  'The LPN/LVN receives report on four children with gastrointestinal illness. Which child requires priority assessment?',
  'The LPN/LVN is reinforcing home-care instructions with four clients who have multiple sclerosis. Which statement requires priority correction?',
  'The LPN/LVN is assisting the RN during four deliveries. Which situation requires immediate action?',
  'The LPN/LVN is caring for four older adult clients. Which client requires priority assessment?',
  'The LPN/LVN observes care being provided to four immunocompromised clients. Which situation requires immediate correction?',
  'The LPN/LVN is caring for four clients with endocrine disorders. Which finding requires priority follow-up?',
  'The LPN/LVN assesses four peripheral IV sites. Which finding requires the most immediate action?',
  'The LPN/LVN is caring for four pediatric clients with neurological conditions. Which finding requires immediate reporting?',
  'The LPN/LVN is reinforcing medication teaching with four clients. Which statement requires priority follow-up?',
  'The LPN/LVN is monitoring four postoperative clients. Which client requires priority assessment?',
  'The LPN/LVN is caring for four newborns. Which finding requires priority reporting?',
  'The LPN/LVN is caring for four clients receiving cancer treatment. Which client should be assessed first?',
  'The LPN/LVN observes four situations on a psychiatric unit. Which situation requires immediate intervention?',
  'The LPN/LVN is assisting four clients with meal selection. Which meal choice requires priority correction?',
  'The LPN/LVN is participating in health screening for four adolescents. Which finding requires the most immediate follow-up?',
  'The LPN/LVN reviews laboratory findings for four clients. Which client requires priority assessment?',
  'An experienced LPN/LVN is supervising an experienced UAP. Which task is most appropriate to delegate?',
  'Four clients arrive at an urgent care center simultaneously. Which client requires the most immediate escalation for emergency treatment?',
];

// ── 3 Batch 9 conflicts (already in DB) ──
const batch9Conflicts = [
  'The LPN/LVN is caring for four postpartum clients. Which client should be assessed first?',         // Q173
  'The LPN/LVN is caring for four pediatric clients. Which child should the nurse assess first?',      // Q175
  'An experienced LPN/LVN is supervising an experienced UAP. Which report from the UAP requires the LPN/LVN to assess the client first?', // Q180
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  log('═══════════════════════════════════════════════════════════════');
  log('CHECK 1: NEW BATCH (20 questions) — collisions against existing DB');
  log('═══════════════════════════════════════════════════════════════');
  let newCollisions = 0;
  for (let i = 0; i < newBatch.length; i++) {
    const qt = newBatch[i];
    const existing = await Question.findOne({ questionText: qt });
    if (existing) {
      newCollisions++;
      log(`  Q${181 + i} COLLISION with _id ${existing._id}`);
      log(`     category=${existing.category}, clientNeed=${existing.clientNeed}, diff=${existing.difficulty}, correctAnswer=${existing.correctAnswer}`);
      log(`     text: ${qt.substring(0, 80)}...`);
    } else {
      log(`  Q${181 + i} OK (no collision)`);
    }
  }
  log(`\nNEW batch collisions: ${newCollisions}/20`);

  log('\n═══════════════════════════════════════════════════════════════');
  log('CHECK 2: BATCH 9 CONFLICTS (Q173, Q175, Q180) — already in DB');
  log('═══════════════════════════════════════════════════════════════');
  let b9Collisions = 0;
  const labels = ['Q173', 'Q175', 'Q180'];
  for (let i = 0; i < batch9Conflicts.length; i++) {
    const qt = batch9Conflicts[i];
    const existing = await Question.findOne({ questionText: qt });
    if (existing) {
      b9Collisions++;
      log(`  ${labels[i]} EXISTS as _id ${existing._id}`);
      log(`     category=${existing.category}, clientNeed=${existing.clientNeed}, diff=${existing.difficulty}, correctAnswer=${existing.correctAnswer}`);
      log(`     rationale starts with: ${(existing.rationale || '').substring(0, 80)}...`);
    } else {
      log(`  ${labels[i]} NOT FOUND (would insert cleanly)`);
    }
  }
  log(`\nBatch 9 conflicts in DB: ${b9Collisions}/3`);

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`\nTotal NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
