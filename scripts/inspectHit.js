/**
 * inspectHit.js — show the DB row that hit on "Compensated metabolic acidosis."
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const doc = await Question.findById('6a81cd788d7f591cb490fc83').lean();
  if (!doc) { console.log('NOT FOUND'); }
  else {
    console.log('=== DB ROW _id 6a81cd788d7f591cb490fc83 ===');
    console.log('category      :', doc.category);
    console.log('clientNeed    :', doc.clientNeed);
    console.log('programType   :', doc.programType);
    console.log('difficulty    :', doc.difficulty);
    console.log('correctAnswer :', doc.correctAnswer);
    console.log('--- questionText ---');
    console.log(doc.questionText);
    console.log('--- options ---');
    console.log(JSON.stringify(doc.options, null, 2));
    console.log('--- rationale (first 500 chars) ---');
    console.log((doc.rationale || '').substring(0, 500));
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
