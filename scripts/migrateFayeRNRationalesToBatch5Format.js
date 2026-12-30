/**
 * migrateFayeRNRationalesToBatch5Format.js
 * ─────────────────────────────────────────
 * One-shot migration that converts ALL NCLEX-RN questions uploaded by
 * Faye (layofayefara@gmail.com) to the user's preferred "Batch 5"
 * structured format:
 *
 *   **MAJOR CONCEPT**
 *   <major concept paragraphs>
 *
 *   **CORRECT OPTION**
 *   <LETTER>. <option text>
 *   <explanation paragraphs>
 *
 *   **INCORRECT OPTIONS**
 *   <LETTER>. <option text>
 *   <explanation paragraphs>
 *   ... (each incorrect option)
 *
 *   **CLOSEST DISTRACTOR**
 *   <LETTER>. <option text>
 *   <explanation paragraphs>
 *
 *   **NURSING EXAM KEYS REASONING**
 *   <reasoning paragraphs>
 *
 * HANDLES TWO SOURCE FORMATS:
 *
 * 1. "detailed" format (77 Q) — has all-caps headers:
 *    **CORRECT ANSWER** (just "B. <text>")
 *    **MAJOR CONCEPT**
 *    **DETAILED RATIONALE** (narrative explanation about correct option)
 *    **INCORRECT OPTIONS** (already in correct format)
 *    **CLOSEST DISTRACTOR**
 *    **NURSING EXAM KEYS REASONING**
 *
 *    Transformer: Reorders sections to put MAJOR CONCEPT first, then merges
 *    CORRECT ANSWER + DETAILED RATIONALE into the new CORRECT OPTION section.
 *    Keeps INCORRECT OPTIONS, CLOSEST DISTRACTOR, NURSING EXAM KEYS REASONING verbatim.
 *
 * 2. "mixedcase" format (8 Q) — has mixed-case headers:
 *    **Major Concept**, **Correct Answer** (with explanation paragraphs),
 *    **Incorrect Answers**, **Closest Distractor**, **Nursing Exam Keys Reasoning**
 *
 *    Transformer: Pure header relabeling — uppercase everything and rename
 *    "Correct Answer" → "CORRECT OPTION", "Incorrect Answers" → "INCORRECT OPTIONS".
 *
 * Idempotent: re-running won't change questions already in Batch 5 format.
 *
 * USAGE:
 *   node scripts/migrateFayeRNRationalesToBatch5Format.js              # dry-run
 *   node scripts/migrateFayeRNRationalesToBatch5Format.js --apply       # migrate
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[migrate-faye-rn-rationales]`, ...args);

const FAYE_EMAIL = 'layofayefara@gmail.com';

// ── Format detection ─────────────────────────────────────────────────
function detectFormat(rationale) {
  if (!rationale) return 'empty';
  if (/\*\*DETAILED RATIONALE\*\*/.test(rationale)) return 'detailed';
  if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(rationale)) return 'batch1';
  if (/\*\*CORRECT OPTION\*\*/.test(rationale)) return 'batch5';
  if (/\*\*CORRECT\*\*/.test(rationale) && /\*\*INCORRECT\*\*/.test(rationale)) return 'batch234';
  if (/\*\*Major Concept\*\*/.test(rationale) || /\*\*Correct Answer\*\*/.test(rationale)) return 'mixedcase';
  return 'unknown';
}

// ── Section parser: splits a rationale into {header: content} ────────
function parseSections(rationale) {
  const sections = {};
  const headerRegex = /\*\*([A-Za-z][A-Za-z ]+)\*\*/g;
  const headers = [];
  let match;
  while ((match = headerRegex.exec(rationale)) !== null) {
    headers.push({ name: match[1].trim(), index: match.index, end: match.index + match[0].length });
  }
  for (let i = 0; i < headers.length; i++) {
    const start = headers[i].end;
    const end = i + 1 < headers.length ? headers[i + 1].index : rationale.length;
    sections[headers[i].name] = rationale.substring(start, end).trim();
  }
  return sections;
}

// ── Format 1: "detailed" → Batch 5 ──────────────────────────────────
function migrateDetailed(rationale) {
  const s = parseSections(rationale);

  const majorConcept = s['MAJOR CONCEPT'] || '';
  const correctAnswer = s['CORRECT ANSWER'] || '';
  const detailedRationale = s['DETAILED RATIONALE'] || '';
  const incorrectOptions = s['INCORRECT OPTIONS'] || '';
  const closestDistractor = s['CLOSEST DISTRACTOR'] || '';
  const nclexKeysReasoning = s['NURSING EXAM KEYS REASONING'] || '';

  // Build new rationale
  const lines = [];

  // MAJOR CONCEPT first
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  majorConcept
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((p) => { lines.push(p); lines.push(''); });

  // CORRECT OPTION section: CORRECT ANSWER ("B. <text>") + DETAILED RATIONALE paragraphs
  lines.push('**CORRECT OPTION**');
  lines.push('');
  // CORRECT ANSWER section is typically just "B. <text>" (one line)
  correctAnswer
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((p) => { lines.push(p); lines.push(''); });
  // Then the DETAILED RATIONALE paragraphs serve as the explanation
  detailedRationale
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((p) => { lines.push(p); lines.push(''); });

  // INCORRECT OPTIONS (already in correct format)
  if (incorrectOptions) {
    lines.push('**INCORRECT OPTIONS**');
    lines.push('');
    incorrectOptions
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }

  // CLOSEST DISTRACTOR
  if (closestDistractor) {
    lines.push('**CLOSEST DISTRACTOR**');
    lines.push('');
    closestDistractor
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }

  // NURSING EXAM KEYS REASONING
  if (nclexKeysReasoning) {
    lines.push('**NURSING EXAM KEYS REASONING**');
    lines.push('');
    nclexKeysReasoning
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }

  // Trim trailing blank lines
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── Format 2: "mixedcase" → Batch 5 ─────────────────────────────────
function migrateMixedcase(rationale) {
  // Pure header relabeling — content stays the same
  return rationale
    .replace(/\*\*Major Concept\*\*/g, '**MAJOR CONCEPT**')
    .replace(/\*\*Correct Answer\*\*/g, '**CORRECT OPTION**')
    .replace(/\*\*Incorrect Answers\*\*/g, '**INCORRECT OPTIONS**')
    .replace(/\*\*Closest Distractor\*\*/g, '**CLOSEST DISTRACTOR**')
    .replace(/\*\*Nursing Exam Keys Reasoning\*\*/g, '**NURSING EXAM KEYS REASONING**');
}

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update DB)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const faye = await User.findOne({ email: FAYE_EMAIL });
  if (!faye) {
    log(`ERROR: Faye not found for ${FAYE_EMAIL}`);
    process.exit(1);
  }
  log(`Faye _id: ${faye._id}`);

  const fayeRN = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
  }).select('_id questionText correctAnswer rationale');

  log(`Found ${fayeRN.length} RN questions uploaded by Faye`);

  const stats = {
    detailed: { total: 0, migrated: 0, failed: 0 },
    mixedcase: { total: 0, migrated: 0, failed: 0 },
    batch5: { total: 0, skipped: 0 },
    other: { total: 0, failed: 0 },
  };
  const failures = [];

  for (const q of fayeRN) {
    const fmt = detectFormat(q.rationale);

    if (fmt === 'batch5' || fmt === 'empty') {
      stats.batch5.total++;
      stats.batch5.skipped++;
      continue;
    }

    if (fmt === 'detailed') {
      stats.detailed.total++;
      try {
        const newRationale = migrateDetailed(q.rationale);
        if (APPLY) {
          await Question.updateOne({ _id: q._id }, { $set: { rationale: newRationale } });
        }
        stats.detailed.migrated++;
        if (!APPLY) {
          log(`  [DRY-RUN] Would migrate (detailed): ${q.questionText.substring(0, 60)}...`);
        }
      } catch (err) {
        stats.detailed.failed++;
        failures.push({ id: q._id, fmt, error: err.message, q: q.questionText.substring(0, 80) });
      }
    } else if (fmt === 'mixedcase') {
      stats.mixedcase.total++;
      try {
        const newRationale = migrateMixedcase(q.rationale);
        if (APPLY) {
          await Question.updateOne({ _id: q._id }, { $set: { rationale: newRationale } });
        }
        stats.mixedcase.migrated++;
        if (!APPLY) {
          log(`  [DRY-RUN] Would migrate (mixedcase): ${q.questionText.substring(0, 60)}...`);
        }
      } catch (err) {
        stats.mixedcase.failed++;
        failures.push({ id: q._id, fmt, error: err.message, q: q.questionText.substring(0, 80) });
      }
    } else {
      stats.other.total++;
      stats.other.failed++;
      failures.push({ id: q._id, fmt, error: `Unhandled format: ${fmt}`, q: q.questionText.substring(0, 80) });
    }
  }

  log('─'.repeat(70));
  log('MIGRATION SUMMARY:');
  for (const [fmt, s] of Object.entries(stats)) {
    log(`  ${fmt.padEnd(12)}: total=${String(s.total).padStart(3)}  migrated=${String(s.migrated).padStart(3)}  failed=${String(s.failed).padStart(3)}  skipped=${String(s.skipped || 0).padStart(3)}`);
  }

  if (failures.length > 0) {
    log('\nFAILURES:');
    for (const f of failures) {
      log(`  [${f.fmt}] ${f.id} — ${f.error}`);
      log(`    Q: ${f.q}...`);
    }
  }

  // Verify final state
  const fayeRNAfter = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
  }).select('rationale');
  let batch5Count = 0;
  let otherCount = 0;
  for (const q of fayeRNAfter) {
    if (detectFormat(q.rationale) === 'batch5') batch5Count++;
    else otherCount++;
  }
  log(`\nFINAL STATE: ${batch5Count} in Batch 5 format, ${otherCount} in other formats (out of ${fayeRNAfter.length} total)`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
