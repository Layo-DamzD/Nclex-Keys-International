/**
 * verifyTA_SIC_Batch.js — confirms the 40 inserted questions match the source keys.
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const ADMIN_ID = '6a637d044a78a94a3e73aeb0';
const PARSED = path.resolve(__dirname, '_parsed_ta_sic_batch.json');
const IDS = path.resolve(__dirname, '_inserted_ta_sic_ids.json');

async function main() {
  const parsed = JSON.parse(fs.readFileSync(PARSED, 'utf8'));
  const ids = JSON.parse(fs.readFileSync(IDS, 'utf8'));

  await mongoose.connect(MONGO_URI);

  console.log('═══ BANK TOTALS ═══');
  const total = await Question.countDocuments({});
  const ta = await Question.countDocuments({ clientNeed: 'Take Actions' });
  const sic = await Question.countDocuments({ clientNeed: 'Safety and Infection Control' });
  console.log(`Total bank: ${total} | Take Actions: ${ta} | Safety and Infection Control: ${sic}`);

  const admin = await User.findById(ADMIN_ID).select('email questionsUploaded').lean();
  console.log(`Admin ${admin.email}: questionsUploaded = ${admin.questionsUploaded}`);

  console.log('\n═══ PER-QUESTION VERIFICATION ═══');
  const docs = await Question.find({ _id: { $in: ids } })
    .select('type category clientNeed difficulty isDraft reviewed correctAnswer options questionText rationale')
    .lean();
  docs.sort((a, b) => String(a._id).localeCompare(String(b._id)));

  let pass = 0, fail = 0;
  docs.forEach((doc, i) => {
    const p = parsed[i];
    const label = `${p.series}${p.qNum}`;
    const wantAns = p.correctAnswer;
    const gotAns = doc.correctAnswer;

    const ansOk = Array.isArray(wantAns)
      ? (Array.isArray(gotAns) && gotAns.slice().sort().join(',') === wantAns.slice().sort().join(','))
      : (gotAns === wantAns);
    const optsOk = (doc.options || []).length === p.options.length;
    const flagsOk = doc.isDraft === false && doc.reviewed === true;
    const typeOk = doc.type === p.type;
    const catOk = doc.category === p.category;
    const cnOk = doc.clientNeed === p.clientNeed;
    const ratOk = (doc.rationale || '').length > 500;

    if (ansOk && optsOk && flagsOk && typeOk && catOk && cnOk && ratOk) {
      console.log(`✓ ${label.padEnd(5)} ${doc.type.padEnd(15)} | ${doc.category.padEnd(13)} | ${doc.clientNeed.padEnd(28)} | ans=${Array.isArray(gotAns) ? gotAns.join(',') : gotAns} | opts=${doc.options.length} | rat=${doc.rationale.length}ch`);
      pass++;
    } else {
      console.log(`✗ ${label.padEnd(5)} MISMATCH — type:${doc.type}/${p.type} cat:${doc.category}/${p.category} cn:${doc.clientNeed}/${p.clientNeed} ans:${JSON.stringify(gotAns)}/${JSON.stringify(wantAns)} opts:${doc.options.length}/${p.options.length} draft:${doc.isDraft} reviewed:${doc.reviewed} rat:${doc.rationale.length}`);
      fail++;
    }
  });

  console.log(`\n═══ RESULT: ${pass}/${docs.length} passed, ${fail} failed ═══`);
  const drafts = await Question.countDocuments({ isDraft: true });
  console.log(`Drafts in bank: ${drafts} (expected 0)`);

  await mongoose.disconnect();
}
main().catch((e) => { console.error('✖', e); process.exit(1); });
