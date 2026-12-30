/**
 * verifyBatch9Bullets.js — Spot-check that Batch 9 rationales now have:
 *   - bullets on incorrect option lines (e.g. "- A. text")
 *   - NO bullet on correct option line (e.g. "C. text" plain)
 *   - 5 bold headings still present
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const SAMPLE_TEXTS = [
  'The LPN/LVN receives report on four clients with cardiovascular disorders. Which client should the nurse assess first?',
  'The LPN/LVN reviews morning findings for four clients receiving cardiovascular medications. Which finding requires priority follow-up?',
  'The LPN/LVN reviews laboratory findings for four clients. Which client requires immediate follow-up?',
  'A client whose spouse died unexpectedly says to the LPN/LVN, “I should have noticed something was wrong. Maybe my spouse would still be alive.” Which response by the nurse is most therapeutic?',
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

    // Show the rationale lines that contain "A. ", "B. ", "C. ", "D. " (the option lines)
    const lines = q.rationale.split('\n');
    let inCorrect = false;
    let inIncorrect = false;
    console.log('  Option-line analysis:');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim() === '**CORRECT OPTION**') { inCorrect = true; inIncorrect = false; continue; }
      if (line.trim() === '**INCORRECT OPTIONS**') { inIncorrect = true; inCorrect = false; continue; }
      if (/^\*\*[^*]+\*\*\s*$/.test(line.trim())) { inCorrect = false; inIncorrect = false; continue; }
      // If line matches option pattern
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

    // Check 5 bold headings present
    const headings = ['**MAJOR CONCEPT**', '**CORRECT OPTION**', '**INCORRECT OPTIONS**', '**CLOSEST DISTRACTOR**', '**NURSING EXAM KEYS REASONING**'];
    const present = headings.filter(h => q.rationale.includes(h));
    console.log(`  Bold headings: ${present.length}/5`);

    // Show the **CORRECT OPTION** and **INCORRECT OPTIONS** sections verbatim
    console.log('  ─── CORRECT OPTION section (verbatim) ───');
    const coStart = lines.findIndex(l => l.trim() === '**CORRECT OPTION**');
    const coEnd = lines.findIndex((l, i) => i > coStart && /^\*\*[^*]+\*\*\s*$/.test(l.trim()));
    if (coStart >= 0) {
      for (let i = coStart; i <= coEnd; i++) console.log('   ', lines[i]);
    }
    console.log('  ─── INCORRECT OPTIONS section (verbatim) ───');
    const ioStart = lines.findIndex(l => l.trim() === '**INCORRECT OPTIONS**');
    const ioEnd = lines.findIndex((l, i) => i > ioStart && /^\*\*[^*]+\*\*\s*$/.test(l.trim()));
    if (ioStart >= 0) {
      for (let i = ioStart; i <= ioEnd && i < ioStart + 20; i++) console.log('   ', lines[i]);
    }
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
