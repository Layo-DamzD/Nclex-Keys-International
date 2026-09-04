/* Verify correctAnswer phrases appear verbatim in questionText + find test users */
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  const qs = await db.collection('questions').find({ type: 'highlight' }).toArray();
  qs.forEach((q, i) => {
    const text = norm(q.questionText);
    const phrases = String(q.correctAnswer || '').split('|').map(norm);
    console.log(`\n=== highlight[${i}] ${q._id} (${phrases.length} phrases) ===`);
    phrases.forEach((p) => {
      const inText = text.includes(p) ? 'VERBATIM' : '*** NOT IN TEXT ***';
      console.log(`  [${inText}] "${p.slice(0, 80)}"`);
    });
  });

  console.log('\n=== USERS ===');
  const users = await db.collection('users').find({
    $or: [
      { email: /oluwalayomi/i },
    ],
  }).project({ email: 1, name: 1, role: 1, program: 1, createdAt: 1 }).toArray();
  users.forEach((u) => console.log(JSON.stringify({ id: u._id, email: u.email, role: u.role, program: u.program })));

  // Test model shape
  console.log('\n=== TEST MODEL sample ===');
  const t = await db.collection('tests').findOne({});
  if (t) {
    console.log('keys:', Object.keys(t).join(', '));
  }

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
