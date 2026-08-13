/**
 * verify-question-counts.js
 * Diagnostic script to confirm the 1290 vs 1259 discrepancy and identify
 * where Faye's 87 + Sosanya's 516 + super admin's questions live.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  // 1. Grand total of non-draft Questions (what currently shows as 1290)
  const grandTotal = await Question.countDocuments({ isDraft: { $ne: true } });
  console.log(`\n=== GRAND TOTAL (non-draft Questions) ===`);
  console.log(`  ${grandTotal}  ← currently displayed in admin dashboard`);

  // 2. Breakdown by type
  const byType = await Question.aggregate([
    { $match: { isDraft: { $ne: true } } },
    { $group: { _id: '$type', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  console.log(`\n=== BY TYPE ===`);
  for (const t of byType) console.log(`  ${t._id}: ${t.count}`);

  const caseStudyTypedCount = byType.find((t) => t._id === 'case-study')?.count || 0;
  console.log(`\n  case-study-typed Questions: ${caseStudyTypedCount}`);
  console.log(`  Grand total - case-study-typed = ${grandTotal - caseStudyTypedCount}  ← should equal 1259`);

  // 3. Breakdown by programType
  const byProgram = await Question.aggregate([
    { $match: { isDraft: { $ne: true } } },
    { $group: { _id: '$programType', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  console.log(`\n=== BY PROGRAMTYPE ===`);
  for (const p of byProgram) console.log(`  ${p._id}: ${p.count}`);

  // 4. Breakdown by uploadedBy (top contributors)
  const byUploader = await Question.aggregate([
    { $match: { isDraft: { $ne: true } } },
    { $group: { _id: '$uploadedBy', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  console.log(`\n=== BY UPLOADER (top 10) ===`);
  for (const u of byUploader.slice(0, 10)) {
    let userInfo = 'NULL/UNKNOWN';
    if (u._id) {
      const user = await User.findById(u._id).select('name email role').lean();
      if (user) userInfo = `${user.name || ''} <${user.email}> [${user.role}]`;
    }
    console.log(`  ${u.count}\t${u._id || 'null'}\t${userInfo}`);
  }
  const nullUploaderCount = byUploader.find((u) => u._id === null)?.count || 0;
  console.log(`\n  Questions with null uploadedBy: ${nullUploaderCount}`);

  // 5. Cross-check:RN vs PN by type
  const matrix = await Question.aggregate([
    { $match: { isDraft: { $ne: true } } },
    {
      $group: {
        _id: { programType: '$programType', type: '$type' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.programType': 1, '_id.type': 1 } },
  ]);
  console.log(`\n=== MATRIX: programType × type ===`);
  for (const m of matrix) {
    console.log(`  ${m._id.programType}\t${m._id.type}\t${m.count}`);
  }

  // 6. CaseStudy collection count
  const CaseStudy = require(path.resolve(__dirname, '../server/models/CaseStudy'));
  const caseStudyDocs = await CaseStudy.countDocuments({ isActive: true });
  console.log(`\n=== CASESTUDY COLLECTION ===`);
  console.log(`  Active CaseStudies: ${caseStudyDocs}`);

  await mongoose.disconnect();
})().catch((e) => {
  console.error('FATAL:', e);
  process.exit(1);
});
