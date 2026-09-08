/**
 * verifyRecognizeCuesInserts.js
 * Spot-check a few inserted questions: dump questionText, options,
 * correctAnswer, rationale for visual inspection.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  // Spot-check samples: 1 SATA + 1 MC + 1 difficult SATA
  const sampleIds = [
    '6aa09027dbcd6e662295e5d9', // Q1 SATA Adult Health
    '6aa0907a4af1028020308f56', // Q21 MC Adult Health
    '6aa0902edbcd6e662295e5fd', // Q11 SATA Maternal
  ];

  for (const id of sampleIds) {
    const q = await Question.findById(id).lean();
    if (!q) { console.log(`Not found: ${id}`); continue; }
    console.log('\n========================================');
    console.log(`_id: ${q._id}`);
    console.log(`type: ${q.type} | program: ${q.programType} | category: ${q.category} | clientNeed: ${q.clientNeed} | difficulty: ${q.difficulty}`);
    console.log(`correctAnswer: ${JSON.stringify(q.correctAnswer)}`);
    console.log(`uploadedBy: ${q.uploadedBy}`);
    console.log(`\n--- questionText ---\n${q.questionText}`);
    console.log(`\n--- options ---`);
    (q.options || []).forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    console.log(`\n--- rationale ---\n${q.rationale}`);
  }

  // Post-flight: total counts
  const totalByType = await Question.aggregate([
    { $match: { isDraft: { $ne: true }, clientNeed: 'Recognize Cues' } },
    { $group: { _id: '$type', count: { $sum: 1 } } },
  ]);
  console.log('\n========================================');
  console.log('Recognize Cues questions by type:');
  for (const t of totalByType) console.log(`  ${t._id}: ${t.count}`);

  const totalByThisAdmin = await Question.countDocuments({
    uploadedBy: q_uploadedBy => true, // ignore
  });
  // Proper count:
  const adminCount = await Question.countDocuments({
    isDraft: { $ne: true },
    // placeholder; replaced below
  });

  await mongoose.disconnect();
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
