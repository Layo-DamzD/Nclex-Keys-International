/* Deep-inspect the 5 highlight questions: full field dump */
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  const qc = db.collection('questions');
  const qs = await qc.find({ type: 'highlight' }).toArray();
  console.log('highlight questions:', qs.length);
  qs.forEach((q, i) => {
    console.log(`\n===== highlight[${i}] _id=${q._id} =====`);
    console.log('category:', q.category, '| difficulty:', q.difficulty, '| isDraft:', q.isDraft, '| uploadedBy:', q.uploadedBy);
    console.log('questionText:', JSON.stringify((q.questionText || '').slice(0, 300)));
    console.log('options:', JSON.stringify(q.options));
    console.log('correctAnswer:', JSON.stringify(q.correctAnswer));
    console.log('highlightStart:', q.highlightStart, '| highlightEnd:', q.highlightEnd);
    console.log('highlightSelectableWords:', JSON.stringify(q.highlightSelectableWords));
    console.log('highlightCorrectWords:', JSON.stringify(q.highlightCorrectWords));
    // simulate client logic
    const words = (q.questionText || '').split(/\s+/).filter(w => w.trim());
    let selectable = q.highlightSelectableWords || [];
    if (!Array.isArray(selectable) || selectable.length === 0) {
      if (q.correctAnswer) {
        const correctWords = String(q.correctAnswer).split('|').map(w => w.trim().toLowerCase());
        selectable = words.map((w, idx) => ({ idx, word: w.trim().toLowerCase() })).filter(({ word }) => correctWords.some(cw => cw === word)).map(({ idx }) => idx);
      } else {
        selectable = words.map((_, idx) => idx);
      }
    }
    console.log(`>> SIMULATED: words=${words.length}, selectableCount=${selectable.length}`, selectable.length === 0 ? '  *** NOTHING SELECTABLE — BROKEN ***' : 'ok');
  });
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
