/**
 * Verify Final Batch (Q31-38) insertion — structure, answers, admin counter.
 */
const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const ADMIN_ID = '6a637d044a78a94a3e73aeb0';
const IDS = [
  '6aef30eef6613ee3822c9af8',
  '6aef30eff6613ee3822c9afb',
  '6aef30f0f6613ee3822c9afe',
  '6aef30f0f6613ee3822c9b01',
  '6aef30f1f6613ee3822c9b04',
  '6aef30f2f6613ee3822c9b07',
  '6aef30f2f6613ee3822c9b0a',
  '6aef30f3f6613ee3822c9b0d'
];

async function main() {
  await mongoose.connect(MONGO_URI);

  const qs = await Question.find({ _id: { $in: IDS } })
    .select('questionText type category clientNeed difficulty isNextGen isDraft reviewed correctAnswer options matrixColumns matrixRows uploadedBy reviewedBy rationale').lean();

  console.log(`Found ${qs.length}/8 inserted questions:\n`);
  for (const q of qs) {
    const firstLine = (q.questionText || '').split('\n')[0];
    console.log(`■ ${firstLine}`);
    console.log(`  type=${q.type} | ${q.category} | ${q.clientNeed} | ${q.difficulty} | NGN=${q.isNextGen} | draft=${q.isDraft} | reviewed=${q.reviewed}`);
    console.log(`  uploadedBy=${q.uploadedBy} reviewedBy=${q.reviewedBy}`);
    if (q.type === 'matrix') {
      console.log(`  columns(${q.matrixColumns.length}): ${JSON.stringify(q.matrixColumns)}`);
      q.matrixRows.forEach((r, i) => console.log(`    row${i + 1}: ${JSON.stringify(r.correctColumns)} — ${(r.rowText || '').slice(0, 70)}`));
    } else {
      console.log(`  options=${(q.options || []).length} | correctAnswer=${JSON.stringify(q.correctAnswer)}`);
    }
    const rat = q.rationale || '';
    const checks = ['MAJOR CONCEPT', 'CORRECT OPTION', 'INCORRECT OPTIONS', 'CLOSEST DISTRACTOR', 'NURSING EXAM KEYS REASONING'];
    const missing = checks.filter(c => !rat.includes(c));
    console.log(`  rationale=${rat.length} chars ${missing.length ? 'MISSING: ' + missing.join(',') : '(all sections present ✓)'}`);
    console.log('');
  }

  const admin = await User.findById(ADMIN_ID).select('email questionsUploaded').lean();
  console.log(`Admin ${admin.email} questionsUploaded = ${admin.questionsUploaded}`);

  // Whole-bank summary
  const total = await Question.countDocuments({ category: 'Mental Health' });
  const pharm = await Question.countDocuments({ questionText: /prazosin/i });
  console.log(`\nMental Health category total: ${total}`);
  console.log(`Prazosin (Q24, Pharmacology category): ${pharm}`);

  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });
