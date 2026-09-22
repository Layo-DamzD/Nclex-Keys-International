// Task 30 recon 2: full cloze doc shape + case-study SATA sub-question shapes
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');

  console.log('=== A. Full dump: one recent cloze doc ===');
  const c = await Q.findOne({ type: 'cloze-dropdown' }, {});
  if (c) {
    const { questionText, clozeTemplate, clozeBlanks, correctAnswer, options } = c;
    console.log('questionText (first 200):', String(questionText).slice(0, 200).replace(/\n/g, ' '));
    console.log('has {{ }} tokens in text:', /\{\{[^}]+\}\}/.test(String(clozeTemplate || questionText || '')));
    console.log('clozeTemplate present:', !!clozeTemplate, '| clozeBlanks:', Array.isArray(clozeBlanks) ? `${clozeBlanks.length} blanks` : typeof clozeBlanks);
    if (Array.isArray(clozeBlanks)) {
      for (const b of clozeBlanks) console.log(`   blank key=${b.key} | options=${Array.isArray(b.options) ? b.options.length : 'MISSING'}`);
    }
    console.log('correctAnswer:', JSON.stringify(correctAnswer).slice(0, 160));
    console.log('top-level options len:', Array.isArray(options) ? options.length : typeof options);
  }

  console.log('\n=== B. ALL cloze docs: clozeBlanks/options/token audit ===');
  const clozes = await Q.find({ type: 'cloze-dropdown' }).toArray();
  let bad = 0;
  for (const d of clozes) {
    const text = String(d.clozeTemplate || d.questionText || '');
    const tokens = [...text.matchAll(/\{\{([^}]+)\}\}/g)].map(m => m[1].trim());
    const blanks = Array.isArray(d.clozeBlanks) ? d.clozeBlanks : [];
    const blankKeys = blanks.map(b => b.key);
    const missingBlankField = tokens.filter(t => !blankKeys.includes(t));
    const blankNoOptions = blanks.filter(b => !Array.isArray(b.options) || b.options.length === 0).map(b => b.key);
    const tokensMissing = tokens.length === 0; // no tokens at all → UI renders zero dropdowns
    const correctShape = d.correctAnswer && typeof d.correctAnswer === 'object' && !Array.isArray(d.correctAnswer);
    if (missingBlankField.length || blankNoOptions.length || tokensMissing || !correctShape || tokens.length === 0) {
      bad++;
      console.log(`  [${d._id}] created=${d.createdAt ? d.createdAt.toISOString().slice(0, 10) : '?'} | tokens=[${tokens.join(',') || 'NONE'}]`);
      if (tokensMissing) console.log(`     !! NO {{}} tokens in text/template — zero dropdowns will render`);
      if (missingBlankField.length) console.log(`     !! tokens without clozeBlanks entry: ${missingBlankField.join(',')}`);
      if (blankNoOptions.length) console.log(`     !! blanks with no options: ${blankNoOptions.join(',')}`);
      if (!correctShape) console.log(`     !! correctAnswer wrong shape: ${JSON.stringify(d.correctAnswer).slice(0, 80)}`);
    }
  }
  console.log(`cloze total=${clozes.length} | problematic=${bad}`);

  console.log('\n=== C. Case-study sub-questions: SATA shapes ===');
  const csDocs = await Q.find({ type: 'case-study' }).toArray();
  let sataSubs = 0, badSataSubs = 0;
  for (const d of csDocs) {
    for (const sub of (d.questions || [])) {
      if (sub.type === 'sata') {
        sataSubs++;
        const optsOk = Array.isArray(sub.options) && sub.options.length >= 3;
        const corr = typeof sub.correctAnswer === 'string' ? sub.correctAnswer.toUpperCase().replace(/[^A-Z]/g, '') : '';
        const corrOk = corr.length >= 2;
        if (!optsOk || !corrOk) {
          badSataSubs++;
          console.log(`  [doc ${d._id} / sub ${sub._id}] options=${Array.isArray(sub.options) ? sub.options.length : typeof sub.options} correct=${JSON.stringify(sub.correctAnswer).slice(0, 40)}`);
          console.log(`     stem: ${String(sub.questionText || '').slice(0, 90).replace(/\n/g, ' ')}`);
        }
      }
    }
  }
  console.log(`case-study docs=${csDocs.length} | sata sub-questions=${sataSubs} | problematic=${badSataSubs}`);

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
