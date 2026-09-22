// Task 30 FIX: (1) two SATA items with only 1 correct answer -> convert to multiple-choice
//             (2) three case-study cloze sub-questions with empty blank options -> populate
//             (3) standalone cloze with correctAnswer=[] -> rebuild map from clozeBlanks
// Snapshot BEFORE mutation -> download/rn_task30_sata_cloze_fix_snapshot.json
const mongoose = require('mongoose');
const { ObjectId } = require('mongodb');
const fs = require('fs');
const path = require('path');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

const SATA_1 = '6a70cfbeb381cfb574344afc'; // asystole -> MC, correct D
const SATA_2 = '6aa09033dbcd6e662295e615'; // charge nurse -> MC, correct C
const CLOZE_STANDALONE = '6a910d911015542e5f277612'; // correctAnswer [] -> derive from blanks
const WRAPPERS = [
  {
    wrapper: '6a4d74b47adc84e1cc5383d4', sub: '6a0ce3ab6f694a0e7c5c7e63',
    blankOptions: { blank: ['Increasing anxiety', 'Social isolation', 'Disturbed sleep pattern'] },
    correctMap: { blank: 'Increasing anxiety' },
  },
  {
    wrapper: '6a4d74b67adc84e1cc5383d6', sub: '6a2fe59f2ed4d705df67ebc4',
    blankOptions: { blank1: ['Emergent', 'Chronic', 'Progressive'], blank2: ['Immediate', 'Nonurgent', 'Elective'] },
    correctMap: { blank1: 'Emergent', blank2: 'Immediate' },
  },
  {
    wrapper: '6a4d74b77adc84e1cc5383d7', sub: '6a310ad32ed4d705df69020e',
    blankOptions: { blank1: ['Contact-enteric', 'Airborne', 'Droplet'], blank2: ['Soap and water', 'Alcohol-based hand rub', 'Chlorhexidine wipe'] },
    correctMap: { blank1: 'Contact-enteric', blank2: 'Soap and water' },
    fixTemplate: true, // "with .{{blank2}}" -> "with {{blank2}}."
  },
];

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const out = [];

  // ---------- 0) SNAPSHOT ----------
  const snapIds = [SATA_1, SATA_2, CLOZE_STANDALONE, ...WRAPPERS.map(w => w.wrapper)];
  for (const id of snapIds) {
    out.push(await Q.findOne({ _id: new ObjectId(id) }));
  }
  const snapPath = path.join(__dirname, '../../download/rn_task30_sata_cloze_fix_snapshot.json');
  fs.mkdirSync(path.dirname(snapPath), { recursive: true });
  fs.writeFileSync(snapPath, JSON.stringify(out, null, 2));
  console.log(`Snapshot written: ${snapPath} (${out.length} docs)`);

  // ---------- 1) SATA #1 -> multiple-choice ----------
  const r1 = await Q.updateOne(
    { _id: new ObjectId(SATA_1), type: 'sata' },
    {
      $set: {
        type: 'multiple-choice',
        questionText: "Following CPR, the client's cardiac monitor shows asystole.\nWhich medication should the nurse expect to administer during management of this rhythm?",
        correctAnswer: 'D',
        updatedAt: new Date(),
      },
    }
  );
  console.log(`SATA#1 asystole -> multiple-choice: matched=${r1.matchedCount} modified=${r1.modifiedCount}`);

  // ---------- 2) SATA #2 -> multiple-choice ----------
  const r2 = await Q.updateOne(
    { _id: new ObjectId(SATA_2), type: 'sata' },
    { $set: { type: 'multiple-choice', correctAnswer: 'C', updatedAt: new Date() } }
  );
  console.log(`SATA#2 charge nurse -> multiple-choice: matched=${r2.matchedCount} modified=${r2.modifiedCount}`);

  // ---------- 3) standalone cloze correctAnswer rebuild ----------
  const c0 = await Q.findOne({ _id: new ObjectId(CLOZE_STANDALONE) });
  if (c0) {
    const map = {};
    for (const b of (c0.clozeBlanks || [])) {
      if (b && b.key && b.correctAnswer) map[b.key] = b.correctAnswer;
    }
    const nKeys = Object.keys(map).length;
    const r3 = await Q.updateOne(
      { _id: new ObjectId(CLOZE_STANDALONE) },
      { $set: { correctAnswer: map, updatedAt: new Date() } }
    );
    console.log(`Standalone cloze correctAnswer rebuilt (${nKeys} keys): matched=${r3.matchedCount} modified=${r3.modifiedCount} -> ${JSON.stringify(map).slice(0, 120)}...`);
  } else {
    console.log('Standalone cloze NOT FOUND');
  }

  // ---------- 4) case-study cloze subs: options + correctAnswer + template typo ----------
  for (const w of WRAPPERS) {
    const subOid = new ObjectId(w.sub);
    // 4a) per-blank options
    for (const [key, options] of Object.entries(w.blankOptions)) {
      const r = await Q.updateOne(
        { _id: new ObjectId(w.wrapper) },
        { $set: { 'questions.$[q].clozeBlanks.$[b].options': options } },
        { arrayFilters: [{ 'q._id': subOid }, { 'b.key': key }] }
      );
      console.log(`  wrapper ${w.wrapper} blank ${key}: matched=${r.matchedCount} modified=${r.modifiedCount} options=${options.length}`);
    }
    // 4b) sub correctAnswer map
    const r4 = await Q.updateOne(
      { _id: new ObjectId(w.wrapper) },
      { $set: { 'questions.$[q].correctAnswer': w.correctMap } },
      { arrayFilters: [{ 'q._id': subOid }] }
    );
    console.log(`  wrapper ${w.wrapper} sub correctAnswer: matched=${r4.matchedCount} modified=${r4.modifiedCount}`);
    // 4c) template typo "with .{{blank2}}" -> "with {{blank2}}."
    if (w.fixTemplate) {
      const d = await Q.findOne({ _id: new ObjectId(w.wrapper) }, { projection: { questions: { $elemMatch: { _id: subOid } } } });
      const sub = d && d.questions && d.questions[0];
      if (sub) {
        let changed = false;
        const fix = (s) => {
          const t = String(s || '').replace(/with\s*\.\s*\{\{blank2\}\}/g, 'with {{blank2}}.');
          if (t !== s) changed = true;
          return t;
        };
        const setUpdates = {};
        if (sub.clozeTemplate) setUpdates['questions.$[q].clozeTemplate'] = fix(sub.clozeTemplate);
        if (sub.questionText) setUpdates['questions.$[q].questionText'] = fix(sub.questionText);
        if (changed && Object.keys(setUpdates).length) {
          setUpdates.updatedAt = new Date();
          const r5 = await Q.updateOne({ _id: new ObjectId(w.wrapper) }, { $set: setUpdates }, { arrayFilters: [{ 'q._id': subOid }] });
          console.log(`  wrapper ${w.wrapper} template typo fixed: matched=${r5.matchedCount} modified=${r5.modifiedCount}`);
        } else {
          console.log('  wrapper ' + w.wrapper + ' template: no typo pattern found (skipped)');
        }
      }
    }
  }

  // ---------- 5) POST-VERIFY ----------
  console.log('\n=== POST-FIX VERIFY ===');
  for (const id of [SATA_1, SATA_2]) {
    const d = await Q.findOne({ _id: new ObjectId(id) }, { projection: { type: 1, correctAnswer: 1, questionText: 1 } });
    const letters = JSON.stringify(d.correctAnswer).toUpperCase().replace(/[^A-Z]/g, '');
    console.log(`[${id}] type=${d.type} correct=${JSON.stringify(d.correctAnswer)} | SATA-suffix-in-stem: ${/select all that apply/i.test(d.questionText)}`);
  }
  const c0v = await Q.findOne({ _id: new ObjectId(CLOZE_STANDALONE) }, { projection: { correctAnswer: 1 } });
  const shapeOk = c0v.correctAnswer && typeof c0v.correctAnswer === 'object' && !Array.isArray(c0v.correctAnswer) && Object.keys(c0v.correctAnswer).length > 0;
  console.log(`[${CLOZE_STANDALONE}] correctAnswer map ok: ${shapeOk} (keys: ${shapeOk ? Object.keys(c0v.correctAnswer).join(',') : '-'})`);
  for (const w of WRAPPERS) {
    const d = await Q.findOne({ _id: new ObjectId(w.wrapper) }, { projection: { questions: { $elemMatch: { _id: new ObjectId(w.sub) } } } });
    const sub = d.questions[0];
    const blanksOk = (sub.clozeBlanks || []).every(b => Array.isArray(b.options) && b.options.length > 0);
    const mapOk = sub.correctAnswer && !Array.isArray(sub.correctAnswer) && Object.keys(sub.correctAnswer).length > 0;
    console.log(`[${w.wrapper}/${w.sub}] blanks-with-options: ${blanksOk} | correctAnswer map ok: ${mapOk} | typo remaining: ${/with\s*\.\s*\{\{blank2\}\}/.test(String(sub.clozeTemplate || '') + String(sub.questionText || ''))}`);
  }

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
