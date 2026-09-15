// Task 27 post-verify: all 60 imported docs (Q501-560) — shape + content invariants
const fs = require('fs');
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';
const SNAP = JSON.parse(fs.readFileSync('/home/z/my-project/download/rn_recognize_cues_q501_560_import_snapshot.json', 'utf8'));

let pass = 0, fail = 0;
const problems = [];
const ok = (cond, msg) => { if (cond) pass++; else { fail++; problems.push(msg); } };

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');

  const docs = await Q.find({ _id: { $in: SNAP.insertedIds.map((s) => new mongoose.Types.ObjectId(s)) } }).toArray();
  ok(docs.length === 60, `expected 60 snapshot docs, found ${docs.length}`);

  const seenStem = new Set(); const seenTpl = new Set();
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

    if (d.type === 'cloze-dropdown') {
      const tpl = d.clozeTemplate || '';
      const keys = (tpl.match(/\{\{blank\d+\}\}/g) || []).map((s) => s.replace(/[{}]/g, ''));
      ok(keys.length >= 2, `${tag}: cloze template has ${keys.length} blanks`);
      ok(Array.isArray(d.clozeBlanks) && d.clozeBlanks.length === keys.length, `${tag}: clozeBlanks count mismatch`);
      for (const b of d.clozeBlanks || []) {
        ok(Array.isArray(b.options) && b.options.length >= 2, `${tag}: ${b.key} pool too small`);
        ok(b.options.includes(b.correctAnswer), `${tag}: ${b.key} correct not in pool`);
        ok(new Set(b.options).size === b.options.length, `${tag}: ${b.key} duplicate options`);
      }
      ok(d.correctAnswer && keys.every((k) => d.correctAnswer[k] && d.correctAnswer[k].length > 0), `${tag}: cloze correctAnswer object incomplete`);
      for (const [k, v] of Object.entries(d.correctAnswer || {})) {
        const blk = (d.clozeBlanks || []).find((b) => b.key === k);
        ok(blk && blk.correctAnswer === v, `${tag}: ${k} doc-level answer != blank answer`);
      }
      const tkey = tpl.toLowerCase();
      ok(!seenTpl.has(tkey), `${tag}: duplicate clozeTemplate in bank`);
      seenTpl.add(tkey);
    } else if (d.type === 'matrix') {
      ok(Array.isArray(d.matrixColumns) && d.matrixColumns.length === 2, `${tag}: matrixColumns=${JSON.stringify(d.matrixColumns)}`);
      ok(Array.isArray(d.matrixRows) && d.matrixRows.length >= 3, `${tag}: matrixRows=${(d.matrixRows || []).length}`);
      ok(Array.isArray(d.correctAnswer), `${tag}: matrix correctAnswer not array`);
      for (const r of d.matrixRows || []) {
        ok(typeof r.rowText === 'string' && r.rowText.length > 0, `${tag}: empty rowText`);
        ok(!/^[A-F]\.\s/.test(r.rowText), `${tag}: rowText still has letter prefix: ${r.rowText}`);
        ok(Array.isArray(r.correctColumns) && r.correctColumns.length >= 1 && r.correctColumns.every((c) => c < d.matrixColumns.length), `${tag}: row "${r.rowText.slice(0, 30)}" bad correctColumns ${JSON.stringify(r.correctColumns)}`);
      }
    } else if (d.type === 'sata') {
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

    // bank-level exact-stem uniqueness (non-cloze)
    if (d.type !== 'cloze-dropdown') {
      const k = (d.questionText || '').replace(/\s+/g, ' ').trim().toLowerCase();
      ok(!seenStem.has(k), `${tag}: duplicate stem in bank`);
      seenStem.add(k);
    }
  }

  // spot content checks
  const q501 = docs.find((d) => (d.clozeTemplate || '').includes('most consistent with {{blank1}}'));
  ok(q501 && q501.clozeTemplate.includes('{{blank3}}'), 'spot: Q501 template 3 blanks');
  const q503 = docs.find((d) => (d.questionText || '').includes('Tumor Lysis Syndrome'));
  ok(q503 && q503.matrixRows.length === 6, 'spot: Q503 matrix 6 rows');
  const q532 = docs.find((d) => (d.questionText || '').includes('Pneumothorax or More Consistent With Pleural Effusion'));
  ok(q532 && q532.matrixRows.some((r) => r.correctColumns.length === 2), 'spot: Q532 dual-correct rows preserved');
  const q556 = docs.find((d) => (d.questionText || '').includes('submerged in a swimming pool'));
  ok(q556 && q556.correctAnswer === 'A', 'spot: Q556 MC answer A');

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
