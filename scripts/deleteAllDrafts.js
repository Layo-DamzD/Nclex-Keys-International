/**
 * deleteAllDrafts.js
 * Wipes EVERY Question document where isDraft === true from the live DB.
 * This is irreversible — run with intent.
 *
 * Loaded env: server/.env (MONGO_URI / MONGODB_URI).
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error('✖ MONGO_URI not set. Put it in server/.env first.');
    process.exit(1);
  }
  console.log('Connecting to MongoDB…');
  await mongoose.connect(uri);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  // 1) Pre-flight: how many drafts, broken down
  const totalDrafts = await Question.countDocuments({ isDraft: true });
  console.log(`\nDrafts found: ${totalDrafts}`);
  if (totalDrafts === 0) {
    console.log('Nothing to delete. Exiting.');
    await mongoose.disconnect();
    return;
  }

  const byType = await Question.aggregate([
    { $match: { isDraft: true } },
    { $group: { _id: '$type', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  console.log('\nBreakdown by type:');
  for (const t of byType) console.log(`  ${t._id}: ${t.count}`);

  const byProgram = await Question.aggregate([
    { $match: { isDraft: true } },
    { $group: { _id: '$programType', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  console.log('\nBreakdown by programType:');
  for (const p of byProgram) console.log(`  ${p._id}: ${p.count}`);

  // 2) Sample a few drafts so we can sanity-check what we're blowing away
  const sample = await Question.find({ isDraft: true })
    .select('_id type programType category questionText createdAt')
    .limit(5)
    .sort({ createdAt: -1 });
  console.log('\nMost recent 5 drafts (sanity check):');
  for (const q of sample) {
    const preview = String(q.questionText || '').replace(/\s+/g, ' ').slice(0, 80);
    console.log(`  ${q._id} | ${q.type} | ${q.programType} | ${q.category} | "${preview}…"`);
  }

  // 3) Nuke them
  console.log('\nDeleting ALL drafts…');
  const result = await Question.deleteMany({ isDraft: true });
  console.log(`✔ Deleted ${result.deletedCount} draft questions.`);

  // 4) Post-flight counts
  const remainingDrafts = await Question.countDocuments({ isDraft: true });
  const remainingPublished = await Question.countDocuments({ isDraft: { $ne: true } });
  console.log(`\nRemaining drafts: ${remainingDrafts}`);
  console.log(`Remaining published questions: ${remainingPublished}`);

  await mongoose.disconnect();
  console.log('\nDone.');
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
