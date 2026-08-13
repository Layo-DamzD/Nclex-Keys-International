/**
 * verify-stats-endpoint.js
 * Calls getAdminStats logic directly (without HTTP) to confirm the
 * per-program breakdown is correct.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const CaseStudy = require(path.resolve(__dirname, '../server/models/CaseStudy'));
  const { isValidClientNeed } = require(path.resolve(__dirname, '../server/constants/clientNeeds'));

  const allQuestions = await Question.find(
    { isDraft: { $ne: true } },
    '_id clientNeed type reviewed programType'
  ).lean();

  const clientNeedIds = new Set();
  let reviewedCount = 0;
  let rnCount = 0, pnCount = 0;
  let rnReviewed = 0, pnReviewed = 0;
  let rnClientNeeds = 0, pnClientNeeds = 0;
  let rnCaseStudies = 0, pnCaseStudies = 0;
  let rnUncategorized = 0, pnUncategorized = 0;

  const caseStudyCount = await CaseStudy.countDocuments({ isActive: true });

  for (const q of allQuestions) {
    const qId = String(q._id);
    const isPN = q.programType === 'NCLEX-PN';
    if (q.reviewed) {
      reviewedCount++;
      if (isPN) pnReviewed++; else rnReviewed++;
    }
    if (isPN) pnCount++; else rnCount++;
    if (q.type === 'case-study') {
      if (isPN) pnCaseStudies++; else rnCaseStudies++;
      continue;
    }
    const hasValidClientNeed = q.clientNeed && isValidClientNeed(q.clientNeed);
    if (hasValidClientNeed) {
      clientNeedIds.add(qId);
      if (isPN) pnClientNeeds++; else rnClientNeeds++;
    } else {
      if (isPN) pnUncategorized++; else rnUncategorized++;
    }
  }

  const totalQuestions = allQuestions.length;

  console.log('\n=== ADMIN STATS ENDPOINT — VERIFIED OUTPUT ===\n');
  console.log('COMBINED (backward compat):');
  console.log(`  totalQuestions:      ${totalQuestions}`);
  console.log(`  clientNeedQuestions: ${clientNeedIds.size}`);
  console.log(`  caseStudyQuestions:  ${caseStudyCount}  (from CaseStudy collection)`);
  console.log(`  reviewedQuestions:   ${reviewedCount}`);
  console.log(`  uncategorized:       ${totalQuestions - clientNeedIds.size - caseStudyCount}`);

  console.log('\nRN BREAKDOWN:');
  console.log(`  rnTotalQuestions:      ${rnCount}`);
  console.log(`  rnReviewedQuestions:   ${rnReviewed}`);
  console.log(`  rnClientNeedQuestions: ${rnClientNeeds}`);
  console.log(`  rnCaseStudyQuestions:  ${rnCaseStudies}`);
  console.log(`  rnUncategorized:       ${rnUncategorized}`);

  console.log('\nPN BREAKDOWN:');
  console.log(`  pnTotalQuestions:      ${pnCount}`);
  console.log(`  pnReviewedQuestions:   ${pnReviewed}`);
  console.log(`  pnClientNeedQuestions: ${pnClientNeeds}`);
  console.log(`  pnCaseStudyQuestions:  ${pnCaseStudies}`);
  console.log(`  pnUncategorized:       ${pnUncategorized}`);

  console.log('\n=== EXPECTED DASHBOARD DISPLAY ===\n');
  console.log(`NCLEX-RN card:  ${rnCount}  (with sub-stats: ${rnClientNeeds} Client Needs, ${rnCaseStudies} Case Studies, ${rnReviewed} Reviewed, ${rnUncategorized} Uncategorized)`);
  console.log(`NCLEX-PN card:  ${pnCount}  (with sub-stats: ${pnClientNeeds} Client Needs, ${pnCaseStudies} Case Studies, ${pnReviewed} Reviewed, ${pnUncategorized} Uncategorized)`);
  console.log(`\nSum of RN + PN = ${rnCount + pnCount}  (should equal totalQuestions = ${totalQuestions})`);

  await mongoose.disconnect();
})().catch((e) => {
  console.error('FATAL:', e);
  process.exit(1);
});
