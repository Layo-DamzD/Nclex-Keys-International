// Task 30 recon 5: case scenario text for the three cloze wrappers (distractor grounding)
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const ids = ['6a4d74b47adc84e1cc5383d4', '6a4d74b67adc84e1cc5383d6', '6a4d74b77adc84e1cc5383d7'];
  for (const id of ids) {
    const d = await Q.findOne(
      { _id: new (require('mongodb').ObjectId)(id) },
      { projection: { scenarioText: 1, caseText: 1, questionText: 1, 'questions.type': 1, 'questions.questionText': 1 } }
    );
    console.log(`=== wrapper ${id} ===`);
    console.log('CASE:', String(d.scenarioText || d.caseText || d.questionText || '').slice(0, 550).replace(/\n+/g, ' | '));
    (d.questions || []).forEach((s) => console.log(`  - ${s.type} | ${String(s.questionText || '').slice(0, 80).replace(/\n/g, ' ')}`));
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
