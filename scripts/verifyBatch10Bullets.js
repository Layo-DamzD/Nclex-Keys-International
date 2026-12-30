/**
 * verifyBatch10Bullets.js — Verify Batch 10 questions have:
 *   - bullets on incorrect option lines (e.g. "- A. text")
 *   - NO bullet on correct option line (e.g. "C. text" plain)
 *   - 5 bold headings present
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const SAMPLE_TEXTS = [
  'The LPN/LVN receives report on four clients being monitored for cardiac dysrhythmias. Which client requires immediate assessment?',
  'The LPN/LVN is caring for four postoperative clients with drainage devices. Which finding requires priority intervention?',
  'The LPN/LVN is caring for four newborns. Which newborn requires priority assessment?',
  'The charge RN is assigning clients to an experienced LPN/LVN and an inexperienced LPN/LVN. Which client is most appropriate for the experienced LPN/LVN rather than the inexperienced LPN/LVN?',
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  for (const text of SAMPLE_TEXTS) {
    console.log('═'.repeat(100));
    const q = await Question.findOne({ questionText: text, programType: 'NCLEX-PN' }).lean();
    if (!q) { console.log('NOT FOUND:', text.substring(0, 60)); continue; }
    console.log('Q:', q.questionText.substring(0, 90));
    console.log('  correctAnswer:', q.correctAnswer);

    const lines = q.rationale.split('\n');
    let inCorrect = false;
    let inIncorrect = false;
    console.log('  Option-line analysis:');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim() === '**CORRECT OPTION**') { inCorrect = true; inIncorrect = false; continue; }
      if (line.trim() === '**INCORRECT OPTIONS**') { inIncorrect = true; inCorrect = false; continue; }
      if (/^\*\*[^*]+\*\*\s*$/.test(line.trim())) { inCorrect = false; inIncorrect = false; continue; }
      const m = line.match(/^(-\s+)?([A-D])\.\s+(.+)$/);
      if (m) {
        const section = inCorrect ? 'CORRECT' : (inIncorrect ? 'INCORRECT' : 'OTHER');
        const hasBullet = !!m[1];
        const status = section === 'CORRECT'
          ? (hasBullet ? '❌ SHOULD NOT HAVE BULLET' : '✅ no bullet (correct)')
          : section === 'INCORRECT'
            ? (hasBullet ? '✅ has bullet (correct)' : '❌ MISSING BULLET')
            : '⚠️  in unexpected section';
        console.log(`    [${section}] ${hasBullet ? 'BULLET' : 'NO-BULLET'} → "${line.substring(0, 80)}..." ${status}`);
      }
    }

    const headings = ['**MAJOR CONCEPT**', '**CORRECT OPTION**', '**INCORRECT OPTIONS**', '**CLOSEST DISTRACTOR**', '**NURSING EXAM KEYS REASONING**'];
    const present = headings.filter(h => q.rationale.includes(h));
    console.log(`  Bold headings: ${present.length}/5`);
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
