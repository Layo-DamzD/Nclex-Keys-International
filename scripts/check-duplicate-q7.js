/**
 * check-duplicate-q7.js — find what's colliding with Batch 2 Q7
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const qText = 'The LPN/LVN receives report on four clients. Which client should be assessed first?';
  const matches = await Question.find({ questionText: qText }).select('_id programType category clientNeed createdAt');
  console.log(`Found ${matches.length} matches for questionText:`);
  console.log(`  "${qText}"`);
  for (const m of matches) {
    console.log(`  - _id=${m._id} program=${m.programType} cat=${m.category} clientNeed=${m.clientNeed} createdAt=${m.createdAt}`);
  }

  // Also show the options of the first match
  if (matches.length > 0) {
    const full = await Question.findById(matches[0]._id).select('options correctAnswer rationale');
    console.log('\nOptions of existing record:');
    full.options.forEach((o, i) => console.log(`  ${String.fromCharCode(65+i)}. ${o}`));
    console.log(`\ncorrectAnswer: ${full.correctAnswer}`);
    console.log(`\nrationale preview (first 400 chars):\n${full.rationale.substring(0, 400)}`);
  }

  await mongoose.disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });
