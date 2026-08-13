/**
 * verifyFayeRNMigration.js
 * Spot-check 2 migrated questions to confirm structure looks right.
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
  const samples = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
  }).limit(2).select('questionText rationale');

  for (const q of samples) {
    console.log('='.repeat(80));
    console.log('Q:', q.questionText.substring(0, 150));
    console.log('-'.repeat(80));
    console.log(q.rationale);
    console.log();
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
