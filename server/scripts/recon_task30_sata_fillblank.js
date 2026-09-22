// Task 30 recon: (1) SATA-styled stems not typed as 'sata'  (2) fill-blank doc shapes
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');

  console.log('=== A. Stems mentioning "select all that apply" but type != sata ===');
  const mislabeled = await Q.find(
    { questionText: /select all that apply/i, type: { $ne: 'sata' } },
    { projection: { type: 1, questionText: 1, category: 1, createdAt: 1, options: 1, correctAnswer: 1 } }
  ).toArray();
  console.log(`Count: ${mislabeled.length}`);
  for (const d of mislabeled) {
    console.log(`  [${d._id}] type=${d.type} | cat=${d.category} | created=${d.createdAt ? d.createdAt.toISOString().slice(0, 10) : '?'}`);
    console.log(`     stem: ${String(d.questionText).slice(0, 110).replace(/\n/g, ' ')}`);
    console.log(`     options: ${Array.isArray(d.options) ? d.options.length + ' items' : typeof d.options} | correct: ${JSON.stringify(d.correctAnswer).slice(0, 60)}`);
  }

  console.log('\n=== B. SATA docs with abnormal shapes ===');
  const satas = await Q.find({ type: 'sata' }, { projection: { options: 1, correctAnswer: 1, questionText: 1, createdAt: 1 } }).toArray();
  const noOptions = satas.filter(d => !Array.isArray(d.options));
  const fewOptions = satas.filter(d => Array.isArray(d.options) && d.options.length <= 2);
  const singleCorrect = satas.filter(d => {
    const s = typeof d.correctAnswer === 'string' ? d.correctAnswer : '';
    const letters = s.toUpperCase().replace(/[^A-Z]/g, '');
    return letters.length === 1;
  });
  console.log(`total sata=${satas.length} | options-not-array=${noOptions.length} | options<=2=${fewOptions.length} | single-letter-correct=${singleCorrect.length}`);
  for (const d of [...noOptions, ...fewOptions].slice(0, 10)) {
    console.log(`  [${d._id}] created=${d.createdAt ? d.createdAt.toISOString().slice(0, 10) : '?'} | ${String(d.questionText).slice(0, 90).replace(/\n/g, ' ')}`);
  }
  for (const d of singleCorrect.slice(0, 10)) {
    console.log(`  single-correct [${d._id}] correct=${JSON.stringify(d.correctAnswer)} | ${String(d.questionText).slice(0, 80).replace(/\n/g, ' ')}`);
  }

  console.log('\n=== C. All fill-blank docs ===');
  const fills = await Q.find({ type: 'fill-blank' }, { projection: { questionText: 1, correctAnswer: 1, category: 1, createdAt: 1, isDraft: 1 } }).toArray();
  console.log(`Count: ${fills.length}`);
  for (const d of fills) {
    console.log(`  [${d._id}] draft=${!!d.isDraft} | created=${d.createdAt ? d.createdAt.toISOString().slice(0, 10) : '?'} | cat=${d.category}`);
    console.log(`     stem: ${String(d.questionText).slice(0, 140).replace(/\n/g, ' ')}`);
    console.log(`     correct: ${JSON.stringify(d.correctAnswer).slice(0, 120)}`);
  }

  console.log('\n=== D. cloze-dropdown docs (often called "fill in the blank") ===');
  const cloze = await Q.find({ type: 'cloze-dropdown' }, { projection: { questionText: 1, correctAnswer: 1, options: 1, createdAt: 1 } }).limit(5).toArray();
  console.log(`Count (sample 5):`);
  for (const d of cloze) {
    console.log(`  [${d._id}] created=${d.createdAt ? d.createdAt.toISOString().slice(0, 10) : '?'} | options: ${Array.isArray(d.options) ? d.options.length : typeof d.options}`);
    console.log(`     stem: ${String(d.questionText).slice(0, 120).replace(/\n/g, ' ')}`);
    console.log(`     correct: ${JSON.stringify(d.correctAnswer).slice(0, 100)}`);
  }

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
