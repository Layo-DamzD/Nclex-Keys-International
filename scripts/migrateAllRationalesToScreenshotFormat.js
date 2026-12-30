/**
 * migrateAllRationalesToScreenshotFormat.js
 * ─────────────────────────────────────────
 * Unified migration that converts ALL non-draft questions in the qbank
 * to the "screenshot bulleted" format the user wants:
 *
 *   **MAJOR CONCEPT**
 *   <paragraph block>
 *
 *   **CORRECT**
 *   - **A. <option text>** — <explanation as single flowing line>
 *   ... (one bullet per correct option; for SATA, all correct options)
 *
 *   **INCORRECT**
 *   - **B. <option text>** — <explanation>
 *   ... (one bullet per incorrect option)
 *
 *   **CLOSEST DISTRACTOR**
 *   **D. <option text>**
 *   <explanation paragraphs>
 *
 *   **NURSING EXAM KEYS REASONING**
 *   <content as-is>
 *
 * HANDLES FOUR SOURCE FORMATS:
 *  1. batch5     — **CORRECT OPTION** / **INCORRECT OPTIONS** (paragraph format)
 *  2. mixedcase  — **Major Concept** / **Correct Answer** / **Incorrect Answers**
 *  3. detailed   — **DETAILED RATIONALE** (narrative block)
 *  4. screenshot — already correct (skip)
 *
 * Case-study questions (no rationale format) are skipped.
 *
 * USAGE:
 *   node scripts/migrateAllRationalesToScreenshotFormat.js              # dry-run
 *   node scripts/migrateAllRationalesToScreenshotFormat.js --apply       # migrate
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const log = (...args) => console.log(`[migrate-all-to-screenshot]`, ...args);

// ── Format detection ─────────────────────────────────────────────────
function detectFormat(rationale) {
  if (!rationale) return 'empty';
  if (/\*\*DETAILED RATIONALE\*\*/.test(rationale)) return 'detailed';
  if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(rationale)) return 'batch1';
  if (/\*\*Major Concept\*\*/.test(rationale) || /\*\*Correct Answer\*\*/.test(rationale)) return 'mixedcase';
  if (/^\*\*CORRECT\*\*/m.test(rationale) && /^\*\*INCORRECT\*\*/m.test(rationale)) return 'screenshot';
  if (/\*\*CORRECT OPTION\*\*/.test(rationale) && /\*\*INCORRECT OPTIONS\*\*/.test(rationale)) return 'batch5';
  if (/\*\*CORRECT\*\*/.test(rationale) && /\*\*INCORRECT\*\*/.test(rationale)) return 'screenshot';
  return 'unknown';
}

// ── Section parser ───────────────────────────────────────────────────
// Splits a rationale into {headerName: content} pairs.
// Handles both **ALLCAPS** and **Mixed Case** headers.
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

// Get a section by any of its possible header names (case-insensitive)
function getSection(sections, ...possibleNames) {
  for (const name of possibleNames) {
    for (const key of Object.keys(sections)) {
      if (key.toLowerCase() === name.toLowerCase()) return sections[key];
    }
  }
  return '';
}

// ── Option block parser ─────────────────────────────────────────────
// Splits a section into per-option blocks. Each block starts with "A. ", "B. ", etc.
// Returns array of { letter, text, explanation }
function splitIntoOptionBlocks(text) {
  if (!text) return [];
  const letterRegex = /^([A-Z])\.\s/gm;
  const matches = [];
  let m;
  while ((m = letterRegex.exec(text)) !== null) {
    matches.push({ letter: m[1], index: m.index });
  }
  if (matches.length === 0) return [];

  const blocks = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const blockText = text.substring(start, end).trim();
    const lines = blockText.split(/\n/).map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0] || '';
    const m2 = firstLine.match(/^([A-Z])\.\s*(.*)$/);
    if (m2) {
      blocks.push({
        letter: m2[1],
        text: m2[2],
        explanation: lines.slice(1).join('\n'),
      });
    }
  }
  return blocks;
}

// ── Join explanation paragraphs into a single flowing line ─────────
// Replaces newlines with spaces, collapses multiple spaces.
function joinExplanation(explanation) {
  if (!explanation) return '';
  return explanation
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ── Parse any source format into a common structure ────────────────
function parseCommon(rationale, correctAnswer, sourceFormat) {
  const sections = parseSections(rationale);

  const majorConcept = getSection(sections, 'MAJOR CONCEPT', 'Major Concept');
  const closestDistractorRaw = getSection(sections, 'CLOSEST DISTRACTOR', 'Closest Distractor');
  const nclexKeysReasoning = getSection(sections, 'NURSING EXAM KEYS REASONING', 'Nursing Exam Keys Reasoning');

  let correctOptions = [];
  let incorrectOptions = [];

  if (sourceFormat === 'batch5' || sourceFormat === 'batch1') {
    // CORRECT OPTION section: first line is "C. <text>", rest is explanation
    const correctSection = getSection(sections, 'CORRECT OPTION', 'Correct Option');
    const correctBlocks = splitIntoOptionBlocks(correctSection);
    correctOptions = correctBlocks;

    // INCORRECT OPTIONS section
    const incorrectSection = getSection(sections, 'INCORRECT OPTIONS', 'Incorrect Options');
    incorrectOptions = splitIntoOptionBlocks(incorrectSection);

  } else if (sourceFormat === 'mixedcase') {
    // Correct Answer section
    const correctSection = getSection(sections, 'CORRECT ANSWER', 'Correct Answer');
    correctOptions = splitIntoOptionBlocks(correctSection);

    // Incorrect Answers section
    const incorrectSection = getSection(sections, 'INCORRECT ANSWERS', 'Incorrect Answers');
    incorrectOptions = splitIntoOptionBlocks(incorrectSection);

  } else if (sourceFormat === 'detailed') {
    // CORRECT ANSWER section: just "C. <text>" (one line)
    const correctAnswerSection = getSection(sections, 'CORRECT ANSWER', 'Correct Answer');
    const correctBlocks = splitIntoOptionBlocks(correctAnswerSection);
    correctOptions = correctBlocks;

    // DETAILED RATIONALE: may contain per-option blocks OR just narrative
    const detailedRationale = getSection(sections, 'DETAILED RATIONALE', 'Detailed Rationale');
    const detailedBlocks = splitIntoOptionBlocks(detailedRationale);

    if (detailedBlocks.length > 0) {
      // DETAILED RATIONALE has per-option blocks
      // Find the correct block, use its explanation as the CORRECT explanation
      const correctLetter = String(correctAnswer || '').trim().toUpperCase().charAt(0);
      const correctBlock = detailedBlocks.find((b) => b.letter === correctLetter);
      if (correctBlock && correctOptions.length > 0) {
        correctOptions[0].explanation = correctBlock.explanation;
      }
      // Incorrect blocks from DETAILED RATIONALE
      const detailedIncorrect = detailedBlocks.filter((b) => b.letter !== correctLetter);

      // Also parse INCORRECT OPTIONS section (if present)
      const incorrectSection = getSection(sections, 'INCORRECT OPTIONS', 'Incorrect Options');
      const sectionIncorrect = splitIntoOptionBlocks(incorrectSection);

      // Merge: prefer sectionIncorrect, fall back to detailedIncorrect
      const seenLetters = new Set(sectionIncorrect.map((b) => b.letter));
      for (const b of detailedIncorrect) {
        if (!seenLetters.has(b.letter)) {
          sectionIncorrect.push(b);
          seenLetters.add(b.letter);
        }
      }
      incorrectOptions = sectionIncorrect;
    } else {
      // DETAILED RATIONALE is just narrative → use as CORRECT explanation
      if (correctOptions.length > 0) {
        correctOptions[0].explanation = detailedRationale;
      }
      // INCORRECT OPTIONS section
      const incorrectSection = getSection(sections, 'INCORRECT OPTIONS', 'Incorrect Options');
      incorrectOptions = splitIntoOptionBlocks(incorrectSection);
    }
  }

  return {
    majorConcept,
    correctOptions,
    incorrectOptions,
    closestDistractorRaw,
    nclexKeysReasoning,
  };
}

// ── Render common structure into screenshot bulleted format ─────────
function renderScreenshot(parsed) {
  const lines = [];

  // MAJOR CONCEPT
  if (parsed.majorConcept) {
    lines.push('**MAJOR CONCEPT**');
    lines.push('');
    parsed.majorConcept
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }

  // CORRECT (bulleted list)
  if (parsed.correctOptions.length > 0) {
    lines.push('**CORRECT**');
    for (const opt of parsed.correctOptions) {
      const explanation = joinExplanation(opt.explanation);
      if (explanation) {
        lines.push(`- **${opt.letter}. ${opt.text}** — ${explanation}`);
      } else {
        lines.push(`- **${opt.letter}. ${opt.text}**`);
      }
    }
    lines.push('');
  }

  // INCORRECT (bulleted list)
  if (parsed.incorrectOptions.length > 0) {
    lines.push('**INCORRECT**');
    for (const opt of parsed.incorrectOptions) {
      const explanation = joinExplanation(opt.explanation);
      if (explanation) {
        lines.push(`- **${opt.letter}. ${opt.text}** — ${explanation}`);
      } else {
        lines.push(`- **${opt.letter}. ${opt.text}**`);
      }
    }
    lines.push('');
  }

  // CLOSEST DISTRACTOR
  if (parsed.closestDistractorRaw) {
    lines.push('**CLOSEST DISTRACTOR**');
    // Parse closest distractor: may start with "B. <text>" or just be paragraphs
    const cdBlocks = splitIntoOptionBlocks(parsed.closestDistractorRaw);
    if (cdBlocks.length > 0) {
      const cd = cdBlocks[0];
      lines.push(`**${cd.letter}. ${cd.text}**`);
      if (cd.explanation) {
        cd.explanation
          .split(/\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((p) => { lines.push(p); lines.push(''); });
      }
    } else {
      // No letter prefix — just paragraphs
      parsed.closestDistractorRaw
        .split(/\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .forEach((p) => { lines.push(p); lines.push(''); });
    }
    // Ensure trailing blank line
    if (lines[lines.length - 1] !== '') lines.push('');
  }

  // NURSING EXAM KEYS REASONING
  if (parsed.nclexKeysReasoning) {
    lines.push('**NURSING EXAM KEYS REASONING**');
    parsed.nclexKeysReasoning
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }

  // Trim trailing blank lines
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update DB)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const all = await Question.find({ isDraft: { $ne: true } })
    .select('_id questionText correctAnswer rationale type programType');

  log(`Found ${all.length} non-draft questions`);

  const stats = {
    batch5: { total: 0, migrated: 0, failed: 0 },
    mixedcase: { total: 0, migrated: 0, failed: 0 },
    detailed: { total: 0, migrated: 0, failed: 0 },
    batch1: { total: 0, migrated: 0, failed: 0 },
    screenshot: { total: 0, skipped: 0 },
    unknown: { total: 0, skipped: 0 },
    empty: { total: 0, skipped: 0 },
  };
  const failures = [];
  let migratedCount = 0;

  for (const q of all) {
    const fmt = detectFormat(q.rationale);
    if (!stats[fmt]) stats[fmt] = { total: 0, migrated: 0, failed: 0 };
    stats[fmt].total++;

    // Skip if already in screenshot format, unknown (case studies), or empty
    if (fmt === 'screenshot' || fmt === 'unknown' || fmt === 'empty') {
      stats[fmt].skipped = (stats[fmt].skipped || 0) + 1;
      continue;
    }

    try {
      const parsed = parseCommon(q.rationale, q.correctAnswer, fmt);

      // Validation: must have at least one correct option
      if (parsed.correctOptions.length === 0) {
        throw new Error('No correct options parsed');
      }

      const newRationale = renderScreenshot(parsed);

      if (APPLY) {
        await Question.updateOne({ _id: q._id }, { $set: { rationale: newRationale } });
      }
      stats[fmt].migrated++;
      migratedCount++;
    } catch (err) {
      stats[fmt].failed++;
      failures.push({
        id: q._id,
        fmt,
        error: err.message,
        q: q.questionText.substring(0, 80),
        program: q.programType,
        type: q.type,
      });
    }
  }

  log('\n' + '─'.repeat(70));
  log('MIGRATION SUMMARY:');
  for (const [fmt, s] of Object.entries(stats).sort()) {
    if (s.total === 0) continue;
    log(`  ${fmt.padEnd(12)}: total=${String(s.total).padStart(4)}  migrated=${String(s.migrated).padStart(4)}  failed=${String(s.failed).padStart(3)}  skipped=${String(s.skipped || 0).padStart(3)}`);
  }
  log(`\n  TOTAL MIGRATED: ${migratedCount}`);

  if (failures.length > 0) {
    log(`\nFAILURES (${failures.length}):`);
    for (const f of failures.slice(0, 20)) {
      log(`  [${f.fmt}] ${f.id} — ${f.error}`);
      log(`    Q: ${f.q}...  (program=${f.program}, type=${f.type})`);
    }
    if (failures.length > 20) log(`  ... and ${failures.length - 20} more`);
  }

  // Verify final state
  const allAfter = await Question.find({ isDraft: { $ne: true } }).select('rationale');
  const finalStats = {};
  for (const q of allAfter) {
    const fmt = detectFormat(q.rationale);
    finalStats[fmt] = (finalStats[fmt] || 0) + 1;
  }
  log('\nFINAL STATE:');
  for (const [fmt, n] of Object.entries(finalStats).sort((a, b) => b[1] - a[1])) {
    log(`  ${fmt.padEnd(12)}: ${n}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
