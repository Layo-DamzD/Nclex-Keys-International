/**
 * verifyFayeRNMigration_Final.js
 * Spot-check 3 migrated questions: 1 MC detailed (was bad), 1 MC mixedcase, 1 SATA.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const FAYE_EMAIL = 'layofayefara@gmail.com';

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const faye = await User.findOne({ email: FAYE_EMAIL });
  // Grab 3 questions: 2 MC (was broken), 1 SATA
  const samples = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
    type: 'multiple-choice',
  }).limit(2).select('questionText correctAnswer rationale');

  const sataSample = await Question.findOne({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
    type: 'sata',
  }).select('questionText correctAnswer rationale');

  for (const q of [samples[0], samples[1], sataSample].filter(Boolean)) {
    console.log('='.repeat(80));
    console.log('Q:', q.questionText.substring(0, 150));
    console.log('Correct:', q.correctAnswer);
    console.log('-'.repeat(80));
    console.log(q.rationale);
    console.log();
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
