/**
 * normalizeRemainingHeaders.js
 * ─────────────────────────────────────────
 * Quick cleanup pass: normalizes any remaining mixed-case section headers
 * to all-caps in questions that are already in screenshot format.
 *
 * Fixes:
 *   **Nursing Exam Keys Reasoning** → **NURSING EXAM KEYS REASONING**
 *   **Nursing Exam Keys Reasoning** → **NURSING EXAM KEYS REASONING**
 *   **Major Concept** → **MAJOR CONCEPT**
 *   **Closest Distractor** → **CLOSEST DISTRACTOR**
 *
 * Only touches the header lines, preserves all content.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const log = (...args) => console.log(`[normalize-headers]`, ...args);

const HEADER_FIXES = [
  [/\*\*Nursing Exam Keys Reasoning\*\*/g, '**NURSING EXAM KEYS REASONING**'],
  [/\*\*Nursing Exam Keys Reasoning\*\*/g, '**NURSING EXAM KEYS REASONING**'],
  [/\*\*Nursing Exam Keys Reasoning\*\*/g, '**NURSING EXAM KEYS REASONING**'],
  [/\*\*Major Concept\*\*/g, '**MAJOR CONCEPT**'],
  [/\*\*Closest Distractor\*\*/g, '**CLOSEST DISTRACTOR**'],
  [/\*\*Correct Answer\*\*/g, '**CORRECT**'],
  [/\*\*Correct Options\*\*/g, '**CORRECT**'],
  [/\*\*Incorrect Answers\*\*/g, '**INCORRECT**'],
  [/\*\*Incorrect Options\*\*/g, '**INCORRECT**'],
];

async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update DB)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 60000,
  });
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  // Use cursor to avoid loading all questions into memory
  const cursor = Question.find({ isDraft: { $ne: true } }).select('_id rationale').batchSize(50).cursor();
  let total = 0;
  let fixedCount = 0;
  const fixesByType = {};

  for await (const q of cursor) {
    total++;
    if (!q.rationale) continue;
    let newRationale = q.rationale;
    let changed = false;

    for (const [pattern, replacement] of HEADER_FIXES) {
      const before = newRationale;
      newRationale = newRationale.replace(pattern, replacement);
      if (newRationale !== before) {
        changed = true;
        const key = pattern.source.substring(0, 30);
        fixesByType[key] = (fixesByType[key] || 0) + 1;
      }
    }

    if (changed) {
      if (APPLY) {
        await Question.updateOne({ _id: q._id }, { $set: { rationale: newRationale } });
      }
      fixedCount++;
    }

    if (total % 200 === 0) {
      log(`  ...processed ${total} (${fixedCount} fixed so far)`);
    }
  }

  log(`\nProcessed ${total} questions total`);
  log(`${APPLY ? 'Fixed' : 'Would fix'} ${fixedCount} questions`);
  log('\nFixes by type:');
  for (const [pattern, count] of Object.entries(fixesByType).sort((a, b) => b[1] - a[1])) {
    log(`  ${pattern}: ${count}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
