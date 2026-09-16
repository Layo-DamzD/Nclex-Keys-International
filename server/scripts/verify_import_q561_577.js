// Task 28 post-verify: all 17 imported docs (Q561-577) — shape + content invariants
const fs = require('fs');
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';
const SNAP = JSON.parse(fs.readFileSync('/home/z/my-project/download/rn_recognize_cues_q561_577_import_snapshot.json', 'utf8'));

let pass = 0, fail = 0;
const problems = [];
const ok = (cond, msg) => { if (cond) pass++; else { fail++; problems.push(msg); } };

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');

  const docs = await Q.find({ _id: { $in: SNAP.insertedIds.map((s) => new mongoose.Types.ObjectId(s)) } }).toArray();
  ok(docs.length === 17, `expected 17 snapshot docs, found ${docs.length}`);

  const seenStem = new Set();
  for (const d of docs) {
    const tag = `doc ${String(d._id)}`;
    // common invariants
    ok(d.isDraft === false, `${tag}: isDraft not false`);
    ok(d.isNextGen === true, `${tag}: isNextGen not true`);
    ok(d.clientNeed === 'Recognize Cues', `${tag}: clientNeed=${d.clientNeed}`);
    ok(d.programType === 'NCLEX-RN', `${tag}: programType=${d.programType}`);
    ok(['easy', 'medium', 'hard'].includes(d.difficulty), `${tag}: difficulty=${d.difficulty}`);
    ok(d.uploadedBy === '6a637d044a78a94a3e73aeb0', `${tag}: uploadedBy=${d.uploadedBy}`);
    ok(d.createdAt instanceof Date && d.updatedAt instanceof Date, `${tag}: missing timestamps`);
    ok(typeof d.rationale === 'string' && d.rationale.includes('**MAJOR CONCEPT**'), `${tag}: rationale missing MAJOR CONCEPT`);
    ok(/CORRECT OPTION|CORRECT OPTIONS/.test(d.rationale || ''), `${tag}: rationale missing CORRECT OPTION`);
    ok(!/END OF SET|Next set:|END OF QUESTIONS|END OF BATCH|Bank integrity note/.test(d.rationale || ''), `${tag}: artifact in rationale`);
    ok(!/(-{3,})\s*$/.test(d.rationale || ''), `${tag}: trailing --- in rationale`);
    ok(d.timesUsed === 0 && d.correctAttempts === 0, `${tag}: counters not defaulted`);
    ok(['Adult Health', 'Critical Care', 'EKG/Cardiac Monitoring', 'Emergency Nursing'].includes(d.category), `${tag}: category=${d.category}`);

    if (d.type === 'sata') {
      ok(Array.isArray(d.options) && d.options.length >= 4, `${tag}: sata options=${(d.options || []).length}`);
      ok(Array.isArray(d.correctAnswer) && d.correctAnswer.length >= 2, `${tag}: sata answers ${JSON.stringify(d.correctAnswer)}`);
      ok((d.correctAnswer || []).every((L) => L >= 'A' && L.charCodeAt(0) < 65 + d.options.length), `${tag}: sata answer out of range`);
      ok(new Set(d.correctAnswer || []).size === (d.correctAnswer || []).length, `${tag}: sata duplicate letters`);
    } else if (d.type === 'multiple-choice') {
      ok(Array.isArray(d.options) && d.options.length >= 3, `${tag}: mc options=${(d.options || []).length}`);
      ok(/^[A-Z]$/.test(String(d.correctAnswer)), `${tag}: mc answer ${JSON.stringify(d.correctAnswer)}`);
      ok(d.correctAnswer.charCodeAt(0) - 65 < d.options.length, `${tag}: mc answer out of range`);
    } else {
      ok(false, `${tag}: unexpected type ${d.type}`);
    }

    // bank-level exact-stem uniqueness
    const k = (d.questionText || '').replace(/\s+/g, ' ').trim().toLowerCase();
    ok(!seenStem.has(k), `${tag}: duplicate stem in bank`);
    seenStem.add(k);
  }

  // spot content checks
  const q561 = docs.find((d) => (d.questionText || '').includes('intimate partner violence'));
  ok(q561 && q561.correctAnswer === 'A' && q561.rationale.includes('Refusal to leave the room prevents confidential assessment'), 'spot: Q561 IPV rationale continuation intact');
  const q562 = docs.find((d) => (d.questionText || '').includes('82-year-old dependent client'));
  ok(q562 && Array.isArray(q562.correctAnswer) && q562.correctAnswer.join('') === 'ABCD', 'spot: Q562 SATA ABCD');
  ok(q562 && q562.rationale.includes('**Caregiver explanations inconsistent with the client\'s injuries**'), 'spot: Q562 bullet lead with em-dash split (source-variant wording preserved)');
  const q563 = docs.find((d) => (d.questionText || '').includes('targeted temperature management'));
  ok(q563 && q563.rationale.includes('During cooling, peripheral vasoconstriction is common'), 'spot: Q563 continuation paragraph preserved');
  const q566 = docs.find((d) => d.category === 'EKG/Cardiac Monitoring');
  ok(!!q566, 'spot: EKG/Cardiac Monitoring category present');
  const q576 = docs.find((d) => (d.questionText || '').includes('farm worker is exposed to an insecticide'));
  ok(q576 && q576.correctAnswer.join('') === 'ABCD' && q576.rationale.includes('WET client'), 'spot: Q576 organophosphate SATA + reasoning intact');
  const q577 = docs.find((d) => (d.questionText || '').includes('Increased intracranial pressure') || (d.questionText || '').includes('impending herniation'));
  ok(q577 && q577.rationale.includes('Cushing triad'), 'spot: Q577 Cushing triad content intact');

  console.log(`\nVERIFY RESULT: pass=${pass} fail=${fail}`);
  if (fail) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('ALL CHECKS PASSED');

  // bank state
  const total = await Q.countDocuments({});
  const drafts = await Q.countDocuments({ isDraft: true });
  const series = await Q.countDocuments({ clientNeed: 'Recognize Cues' });
  const byType = {};
  (await Q.find({ _id: { $in: SNAP.insertedIds.map((s) => new mongoose.Types.ObjectId(s)) } }).project({ type: 1 }).toArray())
    .forEach((d) => { byType[d.type] = (byType[d.type] || 0) + 1; });
  console.log(`Bank: ${total} docs | drafts: ${drafts} | Recognize Cues series: ${series}`);
  console.log('This batch by type:', JSON.stringify(byType));
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
