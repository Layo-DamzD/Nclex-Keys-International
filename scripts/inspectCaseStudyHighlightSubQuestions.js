/**
 * inspectCaseStudyHighlightSubQuestions.js
 * Find case studies that contain highlight-type sub-questions and dump them.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const CaseStudy = require(path.resolve(__dirname, '../server/models/CaseStudy'));

  const caseStudies = await CaseStudy.find({})
    .select('_id scenario sections questions.type questions.questionText questions.correctAnswer')
    .lean();

  let count = 0;
  for (const cs of caseStudies) {
    const subQs = (cs.questions || []).filter(q => q.type === 'highlight');
    if (subQs.length > 0) {
      count++;
      console.log('\n=== Case Study', cs._id, '===');
      console.log('Scenario preview:', String(cs.scenario || '').slice(0, 250));
      for (const sq of subQs) {
        console.log('  Sub-Q correctAnswer:', JSON.stringify(sq.correctAnswer));
        console.log('  Sub-Q text preview:', String(sq.questionText || '').slice(0, 300));
      }
    }
  }
  console.log('\nTotal case studies with highlight sub-questions:', count);
  await mongoose.disconnect();
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
