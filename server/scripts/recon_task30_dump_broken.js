// Task 30 recon 4: full dumps of the 6 broken docs for fix design
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const CS = mongoose.connection.collection('casestudies');

  console.log('=== SATA #1: 6a70cfbeb381cfb574344afc (asystole) ===');
  const s1 = await Q.findOne({ _id: new (require('mongodb').ObjectId)('6a70cfbeb381cfb574344afc') });
  if (s1) {
    console.log('STEM:', s1.questionText);
    (s1.options || []).forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    console.log('correctAnswer:', JSON.stringify(s1.correctAnswer));
    console.log('RATIONALE:', String(s1.rationale || '').slice(0, 700));
  }

  console.log('\n=== SATA #2: 6aa09033dbcd6e662295e615 (charge nurse) ===');
  const s2 = await Q.findOne({ _id: new (require('mongodb').ObjectId)('6aa09033dbcd6e662295e615') });
  if (s2) {
    console.log('STEM:', s2.questionText);
    (s2.options || []).forEach((o, i) => console.log(`  ${String.fromCharCode(65 + i)}. ${o}`));
    console.log('correctAnswer:', JSON.stringify(s2.correctAnswer));
    console.log('RATIONALE:', String(s2.rationale || '').slice(0, 700));
  }

  console.log('\n=== cloze with correctAnswer=[]: 6a910d911015542e5f277612 ===');
  const c0 = await Q.findOne({ _id: new (require('mongodb').ObjectId)('6a910d911015542e5f277612') });
  if (c0) {
    console.log('clozeTemplate:', c0.clozeTemplate);
    console.log('clozeBlanks:', JSON.stringify(c0.clozeBlanks, null, 1).slice(0, 800));
    console.log('correctAnswer:', JSON.stringify(c0.correctAnswer));
  }

  const targets = [
    { doc: '6a4d74b47adc84e1cc5383d4', sub: '6a0ce3ab6f694a0e7c5c7e63', label: 'CS-cloze A (behaviors)' },
    { doc: '6a4d74b67adc84e1cc5383d6', sub: '6a2fe59f2ed4d705df67ebc4', label: 'CS-cloze B (condition)' },
    { doc: '6a4d74b77adc84e1cc5383d7', sub: '6a310ad32ed4d705df69020e', label: 'CS-cloze C (precautions)' },
  ];
  for (const t of targets) {
    console.log(`\n=== ${t.label}: wrapper ${t.doc} ===`);
    const d = await Q.findOne({ _id: new (require('mongodb').ObjectId)(t.doc) });
    if (!d) { console.log('  wrapper NOT FOUND'); continue; }
    const sub = (d.questions || []).find(s => String(s._id) === t.sub);
    if (!sub) { console.log('  sub NOT FOUND'); continue; }
    console.log('clozeTemplate:', sub.clozeTemplate || sub.questionText);
    console.log('clozeBlanks:', JSON.stringify(sub.clozeBlanks));
    console.log('correctAnswer:', JSON.stringify(sub.correctAnswer));
    console.log('sub rationale:', String(sub.rationale || '').slice(0, 400));
  }

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
