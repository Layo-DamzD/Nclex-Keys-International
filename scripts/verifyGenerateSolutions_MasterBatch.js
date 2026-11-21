/**
 * Verify Generate Solutions Master Batch insertion (2 NGN bow-tie + 15 SATA).
 * Confirms: structure, correct answers, bow-tie 5-key shape, admin counter.
 */
const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const ADMIN_ID = '6a637d044a78a94a3e73aeb0';

const EXPECTED = [
  { num: 1,  kind: 'bowtie', scenario: '27 weeks of gestation', cond: 'B. Euglycemic', actL: 'A. Initiate prescribed isotonic', actR: 'B. Prepare to initiate IV insulin', pL: 'A. Serial serum beta-hydroxybutyrate', pR: 'B. Maternal serum potassium' },
  { num: 2,  kind: 'bowtie', scenario: 'Perforated Appendicitis|periumbilical', cond: 'B. Perforated appendicitis', actL: 'A. Initiate rapid prescribed isotonic', actR: 'B. Administer prescribed broad-spectrum', pL: 'A. Mean arterial pressure', pR: 'B. Hourly urine output' },
  { num: 3,  kind: 'sata', stem: 'Diabetic Ketoacidosis — Ongoing Treatment', answer: ['A','B','C','F'] },
  { num: 4,  kind: 'sata', stem: 'Acute Pulmonary Edema', answer: ['A','B','C','E'] },
  { num: 5,  kind: 'sata', stem: 'Severe Preeclampsia', answer: ['A','B','C','E'] },
  { num: 6,  kind: 'sata', stem: 'Upper Gastrointestinal Bleeding', answer: ['A','B','C','E'] },
  { num: 7,  kind: 'sata', stem: 'Acute Epiglottitis', answer: ['A','B','D','F'] },
  { num: 8,  kind: 'sata', stem: 'Sepsis and Septic Shock', answer: ['A','B','C','F'] },
  { num: 9,  kind: 'sata', stem: 'Acute Ischemic Stroke', answer: ['A','B','C','E'] },
  { num: 10, kind: 'sata', stem: 'Syndrome of Inappropriate Antidiuretic', answer: ['A','B','C','E'] },
  { num: 11, kind: 'sata', stem: 'Post-Thyroidectomy Neck Hematoma', answer: ['A','B','C','F'] },
  { num: 12, kind: 'sata', stem: 'Hyperkalemia With ECG Changes', answer: ['A','B','C','E'] },
  { num: 13, kind: 'sata', stem: 'Clostridioides difficile', answer: ['A','B','C','D'] },
  { num: 14, kind: 'sata', stem: 'Pulmonary Tuberculosis', answer: ['A','B','C','E'] },
  { num: 15, kind: 'sata', stem: 'Neutropenia After Chemotherapy', answer: ['A','B','C','D'] },
  { num: 16, kind: 'sata', stem: 'Central Line Associated Bloodstream', answer: ['A','B','C','D'] },
  { num: 17, kind: 'sata', stem: 'Meningococcal Meningitis', answer: ['A','B','C','E'] }
];

async function main() {
  await mongoose.connect(MONGO_URI);

  console.log('═══ BANK TOTAL ═══');
  const total = await Question.countDocuments({});
  const totalRN = await Question.countDocuments({ programType: 'NCLEX-RN' });
  console.log(`Total questions: ${total} | NCLEX-RN: ${totalRN}`);

  console.log('\n═══ ADMIN COUNTER ═══');
  const admin = await User.findById(ADMIN_ID).select('email questionsUploaded').lean();
  console.log(`Admin ${admin.email}: questionsUploaded = ${admin.questionsUploaded}`);

  console.log('\n═══ VERIFICATION ═══');
  let pass = 0, fail = 0;

  for (const e of EXPECTED) {
    if (e.kind === 'bowtie') {
      const doc = await Question.findOne({ type: 'case-study', caseStudyType: 'bowtie', scenario: new RegExp(e.scenario.split('|')[0], 'i') }).lean();
      if (!doc) { console.log(`✗ Q${e.num}: bowtie NOT FOUND (scenario="${e.scenario}")`); fail++; continue; }
      const q = doc.questions && doc.questions[0];
      const ca = q && q.correctAnswer;
      const ok = ca && ca.condition && ca.actionLeft && ca.actionRight && ca.parameterLeft && ca.parameterRight
        && ca.condition.startsWith(e.cond) && ca.actionLeft.startsWith(e.actL)
        && ca.actionRight.startsWith(e.actR) && ca.parameterLeft.startsWith(e.pL) && ca.parameterRight.startsWith(e.pR);
      if (ok) {
        console.log(`✓ Q${e.num}: bowtie OK | ${doc.category} | ${doc.clientNeed} | cond/actions/params = ${(q.bowtieCondition||[]).length}/${(q.bowtieActions||[]).length}/${(q.bowtieParameters||[]).length}`);
        pass++;
      } else {
        console.log(`✗ Q${e.num}: bowtie WRONG SHAPE — correctAnswer=${JSON.stringify(ca)}`);
        fail++;
      }
    } else {
      const doc = await Question.findOne({ type: 'sata', questionText: new RegExp(e.stem, 'i') }).select('category clientNeed difficulty isDraft reviewed correctAnswer options rationale').lean();
      if (!doc) { console.log(`✗ Q${e.num}: SATA NOT FOUND (stem="${e.stem}")`); fail++; continue; }
      const got = (doc.correctAnswer || []).slice().sort().join(',');
      const want = e.answer.slice().sort().join(',');
      const okShape = got === want && (doc.options || []).length === 6 && doc.isDraft === false && doc.reviewed === true;
      if (okShape) {
        console.log(`✓ Q${e.num}: SATA OK | ${doc.category} | ${doc.clientNeed} | answer=[${got}] | options=${doc.options.length} | rationale=${(doc.rationale||'').length}ch`);
        pass++;
      } else {
        console.log(`✗ Q${e.num}: SATA MISMATCH — got=[${got}] want=[${want}] | opts=${(doc.options||[]).length} | draft=${doc.isDraft} reviewed=${doc.reviewed}`);
        fail++;
      }
    }
  }

  console.log(`\n═══ RESULT: ${pass}/${EXPECTED.length} passed, ${fail} failed ═══`);

  // Sanity: confirm no drafts anywhere
  const drafts = await Question.countDocuments({ isDraft: true });
  console.log(`Drafts in bank: ${drafts} (expected 0)`);

  await mongoose.disconnect();
}

main().catch(err => { console.error('✖', err); process.exit(1); });
