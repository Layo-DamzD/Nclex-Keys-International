/**
 * verifyGS_PH_Batch.js — confirms the 45 inserted questions match the source keys.
 * Reads the inserted IDs and re-fetches each doc, comparing correctAnswer,
 * options count, draft/reviewed flags, and bank totals.
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const ADMIN_ID = '6a637d044a78a94a3e73aeb0';
const PARSED = path.resolve(__dirname, '_parsed_gs_ph_batch.json');
const IDS = path.resolve(__dirname, '_inserted_gs_ph_ids.json');

async function main() {
  const parsed = JSON.parse(fs.readFileSync(PARSED, 'utf8'));
  const ids = JSON.parse(fs.readFileSync(IDS, 'utf8'));

  await mongoose.connect(MONGO_URI);

  console.log('═══ BANK TOTALS ═══');
  const total = await Question.countDocuments({});
  const gs = await Question.countDocuments({ clientNeed: 'Generate Solutions' });
  const ph = await Question.countDocuments({ clientNeed: 'Prioritize Hypotheses' });
  console.log(`Total bank: ${total} | Generate Solutions: ${gs} | Prioritize Hypotheses: ${ph}`);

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
      console.log(`✓ ${label.padEnd(5)} ${doc.type.padEnd(15)} | ${doc.category} | ${doc.clientNeed} | ans=${Array.isArray(gotAns) ? gotAns.join(',') : gotAns} | opts=${doc.options.length} | rat=${doc.rationale.length}ch`);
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
