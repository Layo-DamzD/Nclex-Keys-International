/**
 * inspectStandaloneHighlightQuestions.js
 * Dump every standalone (non-case-study) highlight question in the live DB
 * so we can see the actual questionText + correctAnswer + answer shape.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const questions = await Question.find({
    type: 'highlight',
    isDraft: { $ne: true },
    caseStudyId: { $exists: false },
  })
    .select('_id questionText correctAnswer highlightStart highlightEnd highlightSelectableWords highlightCorrectWords category clientNeed programType createdAt')
    .sort({ createdAt: -1 })
    .lean();

  console.log(`Found ${questions.length} standalone highlight questions:`);
  for (const q of questions) {
    console.log('\n========================================');
    console.log(`_id: ${q._id}`);
    console.log(`type: highlight | program: ${q.programType} | category: ${q.category}`);
    console.log(`correctAnswer: ${JSON.stringify(q.correctAnswer)}`);
    console.log(`highlightStart: ${q.highlightStart} | highlightEnd: ${q.highlightEnd}`);
    console.log(`highlightSelectableWords: ${JSON.stringify(q.highlightSelectableWords)}`);
    console.log(`highlightCorrectWords: ${JSON.stringify(q.highlightCorrectWords)}`);
    console.log('--- questionText (raw, JSON) ---');
    console.log(JSON.stringify(q.questionText, null, 2));
    console.log('--- questionText (visible) ---');
    console.log(q.questionText);
  }

  await mongoose.disconnect();
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
