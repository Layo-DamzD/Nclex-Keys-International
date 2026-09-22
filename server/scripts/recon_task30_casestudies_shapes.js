// Task 30 recon 3: casestudies collection shapes + case-study cloze subs + 1-letter SATA
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const CS = mongoose.connection.collection('casestudies');

  const letterCount = (ca) => {
    if (Array.isArray(ca)) return ca.map(x => String(x).toUpperCase().replace(/[^A-Z]/g, '')).filter(Boolean).length;
    if (typeof ca === 'string') return ca.toUpperCase().replace(/[^A-Z]/g, '').length;
    return -1;
  };

  console.log('=== A. SATA with exactly 1 correct letter (standalone) ===');
  const satas = await Q.find({ type: 'sata' }).toArray();
  let n1 = 0;
  for (const d of satas) {
    const n = letterCount(d.correctAnswer);
    if (n === 1) {
      n1++;
      console.log(`  [${d._id}] correct=${JSON.stringify(d.correctAnswer)} | ${String(d.questionText).slice(0, 90).replace(/\n/g, ' ')}`);
    }
  }
  console.log(`standalone sata with 1 correct letter: ${n1}`);

  console.log('\n=== B. case-study wrapper cloze sub-questions ===');
  const csDocs = await Q.find({ type: 'case-study' }).toArray();
  let clozeSubs = 0, badClozeSubs = 0;
  for (const d of csDocs) {
    for (const sub of (d.questions || [])) {
      if (sub.type === 'cloze-dropdown') {
        clozeSubs++;
        const text = String(sub.clozeTemplate || sub.questionText || '');
        const tokens = [...text.matchAll(/\{\{([^}]+)\}\}/g)].map(m => m[1].trim());
        const blanks = Array.isArray(sub.clozeBlanks) ? sub.clozeBlanks : [];
        const noOpt = blanks.filter(b => !Array.isArray(b.options) || b.options.length === 0);
        if (tokens.length === 0 || blanks.length === 0 || noOpt.length) {
          badClozeSubs++;
          console.log(`  [doc ${d._id} / sub ${sub._id}] tokens=[${tokens.join(',') || 'NONE'}] blanks=${blanks.length} blanksNoOptions=[${noOpt.map(b => b.key).join(',') || '-'}]`);
          console.log(`     stem: ${String(sub.questionText || '').slice(0, 90).replace(/\n/g, ' ')}`);
        }
      }
    }
  }
  console.log(`cloze sub-questions in wrappers: ${clozeSubs} | problematic: ${badClozeSubs}`);

  console.log('\n=== C. casestudies collection: sub-question type/shape audit ===');
  const csCol = await CS.find({}).toArray();
  console.log(`casestudies docs: ${csCol.length}`);
  const typeCount = {};
  for (const d of csCol) {
    const subs = d.questions || d.subQuestions || [];
    if (subs.length === 0) { typeCount[d.type || '(no type)'] = (typeCount[d.type || '(no type)'] || 0) + 1; continue; }
    for (const sub of subs) {
      const t = sub.type || 'UNtyped';
      typeCount[t] = (typeCount[t] || 0) + 1;
      if (t === 'sata') {
        const n = letterCount(sub.correctAnswer);
        const optsN = Array.isArray(sub.options) ? sub.options.length : -1;
        if (n === 1 || optsN < 3) {
          console.log(`  SATA odd [cs ${d._id} / ${sub._id}] options=${optsN} correctLetters=${n} correct=${JSON.stringify(sub.correctAnswer).slice(0, 60)}`);
          console.log(`     stem: ${String(sub.questionText || '').slice(0, 90).replace(/\n/g, ' ')}`);
        }
      }
      if (t === 'cloze-dropdown') {
        const tokens = [...String(sub.clozeTemplate || sub.questionText || '').matchAll(/\{\{([^}]+)\}\}/g)].map(m => m[1].trim());
        const blanks = Array.isArray(sub.clozeBlanks) ? sub.clozeBlanks : [];
        if (tokens.length === 0 || blanks.length === 0) {
          console.log(`  CLOZE odd [cs ${d._id} / ${sub._id}] tokens=[${tokens.join(',') || 'NONE'}] blanks=${blanks.length}`);
        }
      }
    }
  }
  console.log('sub-question type distribution:', JSON.stringify(typeCount));

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
