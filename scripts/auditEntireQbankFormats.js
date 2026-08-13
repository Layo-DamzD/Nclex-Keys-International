/**
 * auditEntireQbankFormats.js
 * ─────────────────────────────────────────
 * Audit ALL non-draft questions in the qbank to count how many are in
 * each rationale format. This informs the next migration to the
 * "screenshot bulleted" format.
 *
 * Format detection:
 *  - screenshot : **CORRECT** + **INCORRECT** (short headers, no "OPTION")
 *                 with bulleted items "- **A. text** — explanation"
 *  - batch5     : **CORRECT OPTION** + **INCORRECT OPTIONS** (long headers)
 *  - detailed   : **DETAILED RATIONALE** (narrative block, no per-option split)
 *  - mixedcase  : **Major Concept** / **Correct Answer** / **Incorrect Answers**
 *  - batch1     : **CORRECT OPTION: X** (letter in header)
 *  - unknown    : doesn't match any known pattern
 *  - empty      : no rationale
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

function detectFormat(rationale) {
  if (!rationale) return 'empty';
  if (/\*\*DETAILED RATIONALE\*\*/.test(rationale)) return 'detailed';
  if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(rationale)) return 'batch1';
  if (/\*\*Major Concept\*\*/.test(rationale) || /\*\*Correct Answer\*\*/.test(rationale)) return 'mixedcase';
  // Screenshot format: **CORRECT** (short) + **INCORRECT** (short) — must check
  // BEFORE batch5 because batch5's **CORRECT OPTION** also contains **CORRECT**
  if (/^\*\*CORRECT\*\*/m.test(rationale) && /^\*\*INCORRECT\*\*/m.test(rationale)) return 'screenshot';
  if (/\*\*CORRECT OPTION\*\*/.test(rationale) && /\*\*INCORRECT OPTIONS\*\*/.test(rationale)) return 'batch5';
  if (/\*\*CORRECT\*\*/.test(rationale) && /\*\*INCORRECT\*\*/.test(rationale)) return 'screenshot';
  return 'unknown';
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  require(path.resolve(__dirname, '../server/models/user'));

  const all = await Question.find({ isDraft: { $ne: true } })
    .select('programType rationale uploadedBy type')
    .populate('uploadedBy', 'email');

  const byFormat = {};
  const byProgram = {};
  const byUploader = {};

  for (const q of all) {
    const fmt = detectFormat(q.rationale);
    byFormat[fmt] = (byFormat[fmt] || 0) + 1;

    const prog = q.programType || 'unknown';
    byProgram[prog] = byProgram[prog] || {};
    byProgram[prog][fmt] = (byProgram[prog][fmt] || 0) + 1;

    const uploader = q.uploadedBy?.email || 'NULL';
    byUploader[uploader] = byUploader[uploader] || {};
    byUploader[uploader][fmt] = (byUploader[uploader][fmt] || 0) + 1;
  }

  console.log(`\n=== TOTAL QUESTIONS: ${all.length} ===\n`);
  console.log('BY FORMAT:');
  for (const [fmt, n] of Object.entries(byFormat).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${fmt.padEnd(12)}: ${n}`);
  }

  console.log('\nBY PROGRAM TYPE × FORMAT:');
  for (const [prog, fmts] of Object.entries(byProgram)) {
    console.log(`  ${prog}:`);
    for (const [fmt, n] of Object.entries(fmts).sort((a, b) => b[1] - a[1])) {
      console.log(`    ${fmt.padEnd(12)}: ${n}`);
    }
  }

  console.log('\nBY UPLOADER × FORMAT:');
  for (const [uploader, fmts] of Object.entries(byUploader).sort()) {
    const total = Object.values(fmts).reduce((a, b) => a + b, 0);
    console.log(`  ${uploader} (total=${total}):`);
    for (const [fmt, n] of Object.entries(fmts).sort((a, b) => b[1] - a[1])) {
      console.log(`    ${fmt.padEnd(12)}: ${n}`);
    }
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
