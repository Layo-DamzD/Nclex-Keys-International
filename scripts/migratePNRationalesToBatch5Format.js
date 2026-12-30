/**
 * migratePNRationalesToBatch5Format.js
 * ─────────────────────────────────────────
 * One-shot migration script that converts ALL NCLEX-PN question rationales
 * to the user's preferred "Batch 5" format:
 *
 *   **MAJOR CONCEPT**
 *
 *   <major concept paragraph(s)>
 *
 *   **CORRECT OPTION**
 *
 *   <LETTER>. <option text>
 *
 *   <explanation paragraph(s)>
 *
 *   **INCORRECT OPTIONS**
 *
 *   <LETTER>. <option text>
 *
 *   <explanation paragraph(s)>
 *   ... (each incorrect option)
 *
 *   **CLOSEST DISTRACTOR**
 *
 *   <LETTER>. <option text>
 *
 *   <explanation paragraph(s)>
 *
 *   **NURSING EXAM KEYS REASONING**
 *
 *   <reasoning paragraph(s)>
 *
 * HANDLES THREE SOURCE FORMATS:
 *
 * 1. "DETAILED RATIONALE" format (44 Q) — has **DETAILED RATIONALE** section
 *    listing all options together. Parser splits by option letter, uses
 *    question.correctAnswer to identify the correct one, rebuilds as
 *    CORRECT OPTION + INCORRECT OPTIONS sections.
 *
 * 2. Batch 2-4 format (40 Q) — has **CORRECT** and **INCORRECT** sections.
 *    Transformer: relabels headers, unbolds the correct option line, splits
 *    each em-dash bullet into two paragraphs, converts numbered list to
 *    paragraphs.
 *
 * 3. Batch 1 format (5 Q) — has **CORRECT OPTION: X** (with letter in
 *    header). Transformer: strips the `: X` suffix.
 *
 * 4. Batch 5 format (already correct) — skipped.
 *
 * Idempotent: re-running won't change questions already in Batch 5 format.
 *
 * USAGE:
 *   node scripts/migratePNRationalesToBatch5Format.js              # dry-run
 *   node scripts/migratePNRationalesToBatch5Format.js --apply       # migrate
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[migrate-pn-rationales]`, ...args);

// ── Helpers ────────────────────────────────────────────────────────────

// Split a block of text into paragraphs, preserving non-empty lines as
// separate paragraphs (matches RationaleContent.jsx rendering behavior).
function linesToParagraphs(text) {
  return text
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n\n');
}

// Build the new-format rationale from structured pieces.
function buildNewRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions, // [{ letter, text, explanation }]
  closestDistractor, // { letter, text, explanation } — explanation may already include the letter prefix
  nclexKeysReasoning, // string (may be multi-paragraph)
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  majorConcept
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((p) => { lines.push(p); lines.push(''); });

  lines.push('**CORRECT OPTION**');
  lines.push('');
  lines.push(`${correctLetter.toUpperCase()}. ${correctOptionText}`);
  lines.push('');
  correctExplanation
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((p) => { lines.push(p); lines.push(''); });

  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  for (const opt of incorrectOptions) {
    lines.push(`${opt.letter.toUpperCase()}. ${opt.text}`);
    lines.push('');
    opt.explanation
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }

  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  // closestDistractor.raw is the full text after the header (may include
  // the "D." prefix or not). We preserve it as-is, just normalize spacing.
  if (closestDistractor.raw) {
    closestDistractor.raw
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  } else {
    lines.push(`${closestDistractor.letter.toUpperCase()}. ${closestDistractor.text}`);
    lines.push('');
    closestDistractor.explanation
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }

  lines.push('**NURSING EXAM KEYS REASONING**');
  lines.push('');
  nclexKeysReasoning
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((p) => { lines.push(p); lines.push(''); });

  // Trim trailing blank lines
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── Format 1: "DETAILED RATIONALE" → Batch 5 ──────────────────────────
function migrateDetailedRationale(rationale, correctAnswer) {
  // Split into sections by **HEADER** markers
  const sections = {};
  const headerRegex = /\*\*([A-Z][A-Z ]+)\*\*/g;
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

  const majorConcept = sections['MAJOR CONCEPT'] || '';
  const detailedRationale = sections['DETAILED RATIONALE'] || '';
  const closestDistractorRaw = sections['CLOSEST DISTRACTOR'] || '';
  const nclexKeysReasoning = sections['NURSING EXAM KEYS REASONING'] || '';

  // Parse the DETAILED RATIONALE section into option blocks.
  // Options are separated by blank lines. Each option block starts with
  // "LETTER. <text>" on the first line, followed by explanation lines.
  const optionBlocks = detailedRationale
    .split(/\n\s*\n/)
    .map((blk) => blk.trim())
    .filter(Boolean);

  const options = [];
  for (const block of optionBlocks) {
    const lines = block.split(/\n/).map((l) => l.trim());
    const firstLine = lines[0] || '';
    // Match "A. <text>" or "A.<text>" at start
    const m = firstLine.match(/^([A-Z])\.\s*(.*)$/);
    if (m) {
      options.push({
        letter: m[1],
        text: m[2],
        explanation: lines.slice(1).join('\n'),
      });
    }
  }

  if (options.length === 0) {
    throw new Error('Could not parse any options from DETAILED RATIONALE section');
  }

  // Determine correct letter from question.correctAnswer
  const correctLetter = String(correctAnswer || '').trim().toUpperCase().charAt(0);
  if (!correctLetter) {
    throw new Error('Question has no correctAnswer — cannot determine correct option');
  }

  const correctOpt = options.find((o) => o.letter === correctLetter);
  if (!correctOpt) {
    throw new Error(`Correct option "${correctLetter}" not found in parsed options`);
  }

  const incorrectOpts = options.filter((o) => o.letter !== correctLetter);

  // Fix CLOSEST DISTRACTOR: often has "D.Although..." (no space after period)
  const cdFixed = closestDistractorRaw.replace(/^([A-Z])\.(?!\s)/gm, '$1. ');

  return buildNewRationale({
    majorConcept,
    correctLetter: correctOpt.letter,
    correctOptionText: correctOpt.text,
    correctExplanation: correctOpt.explanation,
    incorrectOptions: incorrectOpts,
    closestDistractor: { raw: cdFixed },
    nclexKeysReasoning,
  });
}

// ── Format 2: Batch 2-4 (CORRECT/INCORRECT) → Batch 5 ────────────────
function migrateBatch234(rationale) {
  // Split into sections by **HEADER** markers
  const sections = {};
  const headerRegex = /\*\*([A-Z][A-Z ]+)\*\*/g;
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

  const majorConcept = sections['MAJOR CONCEPT'] || '';
  const correctSection = sections['CORRECT'] || '';
  const incorrectSection = sections['INCORRECT'] || '';
  const closestDistractorRaw = sections['CLOSEST DISTRACTOR'] || '';
  const nclexKeysReasoning = sections['NURSING EXAM KEYS REASONING'] || '';

  // Parse CORRECT section: "**B. <text>**\n\n<explanation>"
  // The first non-empty line is the bolded option, rest is explanation.
  const correctLines = correctSection.split(/\n/).map((l) => l.trim()).filter(Boolean);
  let correctLetter = '';
  let correctOptionText = '';
  let correctExplanation = '';
  if (correctLines.length > 0) {
    const firstLine = correctLines[0];
    // Strip surrounding ** and match "B. <text>"
    const unbolded = firstLine.replace(/^\*\*/, '').replace(/\*\*$/, '').trim();
    const m = unbolded.match(/^([A-Z])\.\s*(.*)$/);
    if (m) {
      correctLetter = m[1];
      correctOptionText = m[2];
    } else {
      correctLetter = '';
      correctOptionText = unbolded;
    }
    correctExplanation = correctLines.slice(1).join('\n');
  }

  // Parse INCORRECT section: each line is "- **A. <text>** — <explanation>"
  const incorrectOptions = [];
  for (const line of incorrectSection.split(/\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Match: - **A. <text>** — <explanation>   (em-dash or regular dash)
    const m = trimmed.match(/^-\s*\*\*([A-Z])\.\s*(.*?)\*\*\s*[—–-]\s*(.*)$/);
    if (m) {
      incorrectOptions.push({
        letter: m[1],
        text: m[2],
        explanation: m[3],
      });
    }
  }

  if (!correctLetter || incorrectOptions.length === 0) {
    throw new Error(`Could not parse CORRECT/INCORRECT sections (correctLetter="${correctLetter}", incorrectCount=${incorrectOptions.length})`);
  }

  // Convert NURSING EXAM KEYS REASONING numbered list to paragraphs
  // Strip "N. " prefixes from numbered list lines
  const nclexKeysParagraphs = nclexKeysReasoning
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(/^\d+\.\s+/, ''))
    .join('\n');

  // Fix CLOSEST DISTRACTOR spacing
  const cdFixed = closestDistractorRaw.replace(/^([A-Z])\.(?!\s)/gm, '$1. ');

  return buildNewRationale({
    majorConcept,
    correctLetter,
    correctOptionText,
    correctExplanation,
    incorrectOptions,
    closestDistractor: { raw: cdFixed },
    nclexKeysReasoning: nclexKeysParagraphs,
  });
}

// ── Format 3: Batch 1 (CORRECT OPTION: X) → Batch 5 ──────────────────
function migrateBatch1(rationale) {
  // Just strip the ": X" from the **CORRECT OPTION: X** header
  return rationale.replace(
    /\*\*CORRECT OPTION:\s*([A-Z])\*\*/g,
    '**CORRECT OPTION**'
  );
}

// ── Detect format ─────────────────────────────────────────────────────
function detectFormat(rationale) {
  if (!rationale) return 'empty';
  if (/\*\*DETAILED RATIONALE\*\*/.test(rationale)) return 'detailed';
  if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(rationale)) return 'batch1';
  if (/\*\*CORRECT OPTION\*\*/.test(rationale)) return 'batch5';
  if (/\*\*CORRECT\*\*/.test(rationale) && /\*\*INCORRECT\*\*/.test(rationale)) return 'batch234';
  return 'unknown';
}

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update DB)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const pnQuestions = await Question.find({
    programType: 'NCLEX-PN',
    isDraft: { $ne: true },
  }).select('_id questionText correctAnswer rationale');

  log(`Found ${pnQuestions.length} NCLEX-PN questions to evaluate`);

  const stats = {
    detailed: { total: 0, migrated: 0, failed: 0 },
    batch1: { total: 0, migrated: 0, failed: 0 },
    batch234: { total: 0, migrated: 0, failed: 0 },
    batch5: { total: 0, skipped: 0 },
    unknown: { total: 0, failed: 0 },
    empty: { total: 0 },
  };

  const failures = [];

  for (const q of pnQuestions) {
    const fmt = detectFormat(q.rationale);
    stats[fmt].total++;

    if (fmt === 'batch5' || fmt === 'empty') {
      stats[fmt].skipped++;
      continue;
    }

    let newRationale;
    try {
      if (fmt === 'detailed') {
        newRationale = migrateDetailedRationale(q.rationale, q.correctAnswer);
      } else if (fmt === 'batch234') {
        newRationale = migrateBatch234(q.rationale);
      } else if (fmt === 'batch1') {
        newRationale = migrateBatch1(q.rationale);
      } else {
        throw new Error(`Unknown format — manual review needed`);
      }
    } catch (err) {
      stats[fmt].failed++;
      failures.push({ id: q._id, fmt, error: err.message, questionText: q.questionText.substring(0, 80) });
      continue;
    }

    if (APPLY) {
      try {
        await Question.updateOne({ _id: q._id }, { $set: { rationale: newRationale } });
        stats[fmt].migrated++;
      } catch (err) {
        stats[fmt].failed++;
        failures.push({ id: q._id, fmt, error: `DB update failed: ${err.message}`, questionText: q.questionText.substring(0, 80) });
      }
    } else {
      stats[fmt].migrated++;
      log(`  [DRY-RUN] Would migrate (${fmt}): ${q.questionText.substring(0, 60)}...`);
    }
  }

  log('─'.repeat(70));
  log('MIGRATION SUMMARY:');
  for (const [fmt, s] of Object.entries(stats)) {
    log(`  ${fmt.padEnd(10)}: total=${String(s.total).padStart(3)}  migrated=${String(s.migrated).padStart(3)}  failed=${String(s.failed).padStart(3)}  skipped=${String(s.skipped || 0).padStart(3)}`);
  }

  if (failures.length > 0) {
    log('\nFAILURES:');
    for (const f of failures) {
      log(`  [${f.fmt}] ${f.id} — ${f.error}`);
      log(`    Q: ${f.questionText}...`);
    }
  }

  // Verify final state
  const pnAfter = await Question.find({
    programType: 'NCLEX-PN',
    isDraft: { $ne: true },
  }).select('rationale');
  let batch5Count = 0;
  let otherCount = 0;
  for (const q of pnAfter) {
    if (detectFormat(q.rationale) === 'batch5') batch5Count++;
    else otherCount++;
  }
  log(`\nFINAL STATE: ${batch5Count} in Batch 5 format, ${otherCount} in other formats (out of ${pnAfter.length} total)`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
