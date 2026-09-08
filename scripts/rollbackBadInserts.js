/**
 * rollbackBadInserts.js
 * Deletes the 2 questions that were inserted with wrong data due to a
 * parser bug (OPTION_LINE regex was too loose and matched "A 62-year-old..."
 * as an option, eating the stem).
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const ids = ['6aa08fded87caeefa8d86eb8', '6aa08fded87caeefa8d86ebb'];
  const res = await Question.deleteMany({ _id: { $in: ids } });
  console.log('Deleted:', res.deletedCount);
  const total = await Question.countDocuments({ isDraft: { $ne: true } });
  console.log('Total published now:', total);
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
