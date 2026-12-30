/**
 * NEKIL Rebrand — MongoDB sweep.
 * Replaces NCLEX Keys brand text + old Gmail address in user-visible strings
 * stored in MongoDB: questions, publictestquestions, casestudies,
 * landingpageconfigs (+ reports any other collection holding brand text).
 *
 * Protected (tokenized): nclexkeysintl.com domain URLs.
 * Never touches: NCLEX-RN / NCLEX-PN / "NCLEX exam" (no "Keys" → no match).
 *
 * Usage:  cd server && NODE_PATH=./node_modules node ../scripts/rebrand_nekil_db.js [--apply]
 */
const mongoose = require('mongoose');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const APPLY = process.argv.includes('--apply');

const REPLACEMENTS = [
  ['nclexkeysintl.academy@gmail.com', 'nursingexamkeys@gmail.com'],
  ['support@nclexkeys.com', 'nursingexamkeys@gmail.com'],
  ['NCLEX KEYS International Institute', 'Nursing Exam Keys International Institute'],
  ['NCLEX Keys International Institute', 'Nursing Exam Keys International Institute'],
  ['Nclex Keys International Institute', 'Nursing Exam Keys International Institute'],
  ['NCLEX KEYS International', 'Nursing Exam Keys International Institute'],
  ['NCLEX Keys International', 'Nursing Exam Keys International Institute'],
  ['NCLEX KEYS REASONING', 'NURSING EXAM KEYS REASONING'],
  ['NCLEX KEYS Academy', 'Nursing Exam Keys International Institute'],
  ['NCLEX Keys Academy', 'Nursing Exam Keys International Institute'],
  ['NCLEX KEYS', 'Nursing Exam Keys'],
  ['NCLEX Keys', 'Nursing Exam Keys'],
  ['Nclex Keys', 'Nursing Exam Keys'],
  ['nclex keys', 'Nursing Exam Keys'],
];

const PROTECTED = [
  ['nclexkeysintl.com', '@@DOMAIN@@'],
];

const rx = /nclex\s*keys|nclexkeysintl\.academy|support@nclexkeys\.com/i;

function transformString(s) {
  if (!rx.test(s)) return { s, changed: false };
  let out = s;
  for (const [old, tok] of PROTECTED) out = out.split(old).join(tok);
  for (const [old, new_] of REPLACEMENTS) out = out.split(old).join(new_);
  for (const [old, tok] of PROTECTED) out = out.split(tok).join(old);
  return { s: out, changed: out !== s };
}

function walk(value, pathStr, edits) {
  if (typeof value === 'string') {
    const { s, changed } = transformString(value);
    if (changed) edits.push({ path: pathStr, from: value, to: s });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, `${pathStr}.${i}`, edits));
    return;
  }
  if (value && typeof value === 'object') {
    for (const k of Object.keys(value)) walk(value[k], `${pathStr}.${k}`, edits);
  }
}

function buildUpdate(edits) {
  const set = {};
  for (const e of edits) {
    set[e.path.replace(/\.(\d+)\./g, '.$1.').replace(/^\./, '')] = e.to;
  }
  return set;
}

const COLLECTIONS = [
  'questions',
  'publictestquestions',
  'casestudies',
  'landingpageconfigs',
  'studymaterials',
  'feedbacks',
  'enquiries',
];

(async () => {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  let totalDocs = 0;

  for (const name of COLLECTIONS) {
    let coll;
    let cnt = 0;
    try {
      coll = db.collection(name);
      cnt = await coll.countDocuments({});
      if (cnt === 0) { console.log(`-- ${name}: empty, skip`); continue; }
    } catch {
      console.log(`-- ${name}: missing, skip`);
      continue;
    }

    // Only docs whose ANY string field contains brand text — use $where-free
    // approach: fetch candidates via text regex on common text fields first,
    // else fall back to scanning docs (collections are modest size).
    const docs = await coll.find({}).toArray();
    let docCount = 0, fieldCount = 0;
    const bulk = [];
    for (const doc of docs) {
      const edits = [];
      walk(doc, '', edits);
      if (edits.length) {
        docCount++; fieldCount += edits.length;
        if (APPLY) {
          const set = buildUpdate(edits);
          bulk.push({ updateOne: { filter: { _id: doc._id }, update: { $set: set } } });
        } else {
          const sample = edits.slice(0, 2).map(e => `    ${e.path}: "${String(e.from).slice(0, 70)}" → "${String(e.to).slice(0, 70)}"`);
          console.log(`  ${name} ${doc._id} (${edits.length} fields)`);
          sample.forEach(s => console.log(s));
        }
      }
    }
    if (APPLY && bulk.length) {
      // Chunked bulkWrite of $set updates (dotted paths address nested
      // objects AND array elements — much faster than per-doc replaceOne).
      const CHUNK = 500;
      for (let i = 0; i < bulk.length; i += CHUNK) {
        await coll.bulkWrite(bulk.slice(i, i + CHUNK), { ordered: false });
      }
      console.log(`✓ ${name}: ${docCount} docs updated (bulkWrite), ${fieldCount} fields`);
    } else {
      console.log(`-- ${name}: ${docCount}/${cnt} docs contain brand text, ${fieldCount} fields${APPLY ? '' : ' (dry run)'}`);
    }
    totalDocs += docCount;
  }

  console.log(`\n=== ${APPLY ? 'APPLIED' : 'DRY RUN'}: ${totalDocs} docs with brand text ===`);
  await mongoose.disconnect();
  process.exit(0);
})().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
