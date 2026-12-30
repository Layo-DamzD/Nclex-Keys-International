/**
 * migrateAllRationalesToScreenshotFormat_v2.js
 * ─────────────────────────────────────────
 * v2 — More robust parser. Uses question.options + question.correctAnswer
 * as the source of truth for option letters/texts, and extracts explanations
 * from the rationale by matching letter prefixes or "Option X" patterns.
 *
 * Target format (screenshot bulleted):
 *
 *   **MAJOR CONCEPT**
 *   <paragraphs>
 *
 *   **CORRECT**
 *   - **A. <option text>** — <explanation>
 *
 *   **INCORRECT**
 *   - **B. <option text>** — <explanation>
 *   - **C. <option text>** — <explanation>
 *
 *   **CLOSEST DISTRACTOR**
 *   **D. <option text>**
 *   <explanation paragraphs>
 *
 *   **NURSING EXAM KEYS REASONING**
 *   <content>
 *
 * USAGE:
 *   node scripts/migrateAllRationalesToScreenshotFormat_v2.js              # dry-run
 *   node scripts/migrateAllRationalesToScreenshotFormat_v2.js --apply       # migrate
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const log = (...args) => console.log(`[migrate-v2]`, ...args);

// ── Format detection ─────────────────────────────────────────────────
function detectFormat(rationale) {
  if (!rationale) return 'empty';
  if (/\*\*DETAILED RATIONALE\*\*/.test(rationale)) return 'detailed';
  if (/\*\*CORRECT OPTION:\s*[A-Z]\*\*/.test(rationale)) return 'batch1';
  if (/\*\*Major Concept\*\*/.test(rationale) || /\*\*Correct Answer\*\*/.test(rationale) || /\*\*Correct Options\*\*/.test(rationale)) return 'mixedcase';
  if (/^\*\*CORRECT\*\*/m.test(rationale) && /^\*\*INCORRECT\*\*/m.test(rationale)) return 'screenshot';
  if (/\*\*CORRECT OPTION\*\*/.test(rationale) && /\*\*INCORRECT OPTIONS\*\*/.test(rationale)) return 'batch5';
  if (/\*\*CORRECT\*\*/.test(rationale) && /\*\*INCORRECT\*\*/.test(rationale)) return 'screenshot';
  return 'unknown';
}

// ── Section parser (robust) ─────────────────────────────────────────
// Recognizes both **BOLD** headers and ALLCAPS plain-text headers on their own line.
const SECTION_NAMES = [
  'MAJOR CONCEPT', 'Major Concept',
  'CORRECT OPTION', 'Correct Option', 'CORRECT OPTIONS', 'Correct Options',
  'CORRECT ANSWER', 'Correct Answer', 'CORRECT ANSWERS', 'Correct Answers',
  'CORRECT',
  'DETAILED RATIONALE', 'Detailed Rationale',
  'INCORRECT OPTION', 'Incorrect Option', 'INCORRECT OPTIONS', 'Incorrect Options',
  'INCORRECT ANSWER', 'Incorrect Answer', 'INCORRECT ANSWERS', 'Incorrect Answers',
  'INCORRECT',
  'CLOSEST DISTRACTOR', 'Closest Distractor',
  'NURSING EXAM KEYS REASONING', 'Nursing Exam Keys Reasoning', 'Nursing Exam Keys', 'Nursing Exam Keys',
];

function parseSections(rationale) {
  const sections = {};
  const lines = rationale.split(/\n/);
  const headerIndices = [];

  // Detect headers — either **Name** or plain ALLCAPS/Mixed Case name on its own line
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Try **BOLD** header
    const boldMatch = line.match(/^\*\*([^*]+?)\*\*\s*$/);
    if (boldMatch) {
      const name = boldMatch[1].trim();
      if (SECTION_NAMES.includes(name)) {
        headerIndices.push({ name, lineIndex: i });
        continue;
      }
    }

    // Try plain-text header (must match a known section name exactly)
    if (SECTION_NAMES.includes(line)) {
      headerIndices.push({ name: line, lineIndex: i });
      continue;
    }
  }

  // Extract content between headers
  for (let i = 0; i < headerIndices.length; i++) {
    const startLine = headerIndices[i].lineIndex + 1;
    const endLine = i + 1 < headerIndices.length ? headerIndices[i + 1].lineIndex : lines.length;
    const content = lines.slice(startLine, endLine).join('\n').trim();
    sections[headerIndices[i].name] = content;
  }

  return sections;
}

// Normalize section name to a canonical key
function canonicalSectionName(name) {
  const upper = name.toUpperCase();
  if (upper === 'MAJOR CONCEPT') return 'majorConcept';
  if (upper.startsWith('CORRECT OPTION') || upper.startsWith('CORRECT ANSWER') || upper === 'CORRECT') return 'correct';
  if (upper === 'DETAILED RATIONALE') return 'detailedRationale';
  if (upper.startsWith('INCORRECT OPTION') || upper.startsWith('INCORRECT ANSWER') || upper === 'INCORRECT') return 'incorrect';
  if (upper === 'CLOSEST DISTRACTOR') return 'closestDistractor';
  if (upper.startsWith('Nursing Exam Keys')) return 'nclexKeysReasoning';
  return null;
}

// Get section by canonical key (tries all case variations)
function getSection(sections, canonicalKey) {
  for (const [name, content] of Object.entries(sections)) {
    if (canonicalSectionName(name) === canonicalKey) return content;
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

// ── "Option X" parser ───────────────────────────────────────────────
// Parses sections where options are written as "Option A is correct. <explanation>"
// Returns array of { letter, text: '', explanation }
function splitIntoOptionBlocksByWord(text) {
  if (!text) return [];
  // Match "Option A" or "Option B" etc.
  const optionRegex = /^Option\s+([A-Z])\s+(.+?)$/gm;
  const matches = [];
  let m;
  while ((m = optionRegex.exec(text)) !== null) {
    matches.push({ letter: m[1], index: m.index, fullLine: m[0] });
  }
  if (matches.length === 0) return [];

  const blocks = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const blockText = text.substring(start, end).trim();
    const lines = blockText.split(/\n/).map((l) => l.trim()).filter(Boolean);
    // First line is "Option A is correct." or "Option A is incorrect."
    // Rest is explanation
    blocks.push({
      letter: matches[i].letter,
      text: '',
      explanation: lines.join('\n'),
    });
  }
  return blocks;
}

// ── Join explanation into single flowing line ──────────────────────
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

// ── Parse any source format into common structure ──────────────────
function parseCommon(rationale, correctAnswer, options, sourceFormat) {
  const sections = parseSections(rationale);

  const majorConcept = getSection(sections, 'majorConcept');
  const closestDistractorRaw = getSection(sections, 'closestDistractor');
  const nclexKeysReasoning = getSection(sections, 'nclexKeysReasoning');

  // Determine correct letters
  let correctLetters = [];
  if (Array.isArray(correctAnswer)) {
    correctLetters = correctAnswer.map((l) => String(l).toUpperCase().charAt(0));
  } else if (typeof correctAnswer === 'string') {
    correctLetters = [correctAnswer.toUpperCase().charAt(0)];
  }
  // Filter to valid letters A-Z
  correctLetters = correctLetters.filter((l) => /^[A-Z]$/.test(l));

  // Build option map from question.options array
  const optionMap = {}; // {A: text, B: text, ...}
  if (Array.isArray(options)) {
    for (let i = 0; i < options.length; i++) {
      const letter = String.fromCharCode(65 + i);
      optionMap[letter] = options[i];
    }
  }

  // Collect all option blocks from various sections
  let correctBlocks = [];
  let incorrectBlocks = [];

  // Try CORRECT section
  const correctSection = getSection(sections, 'correct');
  let parsedCorrect = splitIntoOptionBlocks(correctSection);
  if (parsedCorrect.length === 0) {
    parsedCorrect = splitIntoOptionBlocksByWord(correctSection);
  }

  // Try DETAILED RATIONALE section (for "detailed" format)
  const detailedSection = getSection(sections, 'detailedRationale');
  let parsedDetailed = splitIntoOptionBlocks(detailedSection);

  // Try INCORRECT section
  const incorrectSection = getSection(sections, 'incorrect');
  let parsedIncorrect = splitIntoOptionBlocks(incorrectSection);
  if (parsedIncorrect.length === 0) {
    parsedIncorrect = splitIntoOptionBlocksByWord(incorrectSection);
  }

  // Merge blocks by letter
  const allBlocksByLetter = {}; // {A: {letter, text, explanation}, ...}

  // Add from parsedCorrect
  for (const b of parsedCorrect) {
    if (!allBlocksByLetter[b.letter]) {
      allBlocksByLetter[b.letter] = { letter: b.letter, text: b.text, explanation: b.explanation };
    } else {
      // Merge — prefer non-empty text/explanation
      if (!allBlocksByLetter[b.letter].text && b.text) allBlocksByLetter[b.letter].text = b.text;
      if (!allBlocksByLetter[b.letter].explanation && b.explanation) allBlocksByLetter[b.letter].explanation = b.explanation;
    }
  }

  // Add from parsedDetailed
  for (const b of parsedDetailed) {
    if (!allBlocksByLetter[b.letter]) {
      allBlocksByLetter[b.letter] = { letter: b.letter, text: b.text, explanation: b.explanation };
    } else {
      if (!allBlocksByLetter[b.letter].text && b.text) allBlocksByLetter[b.letter].text = b.text;
      if (!allBlocksByLetter[b.letter].explanation && b.explanation) allBlocksByLetter[b.letter].explanation = b.explanation;
    }
  }

  // Add from parsedIncorrect
  for (const b of parsedIncorrect) {
    if (!allBlocksByLetter[b.letter]) {
      allBlocksByLetter[b.letter] = { letter: b.letter, text: b.text, explanation: b.explanation };
    } else {
      if (!allBlocksByLetter[b.letter].text && b.text) allBlocksByLetter[b.letter].text = b.text;
      if (!allBlocksByLetter[b.letter].explanation && b.explanation) allBlocksByLetter[b.letter].explanation = b.explanation;
    }
  }

  // If we have NO blocks at all but DO have optionMap, create blocks from optionMap
  // (this handles the case where the rationale doesn't have letter-prefixed option blocks)
  if (Object.keys(allBlocksByLetter).length === 0 && Object.keys(optionMap).length > 0) {
    // For "detailed" format, the DETAILED RATIONALE section is the explanation for the correct option
    const correctExplanation = detailedSection || correctSection;

    for (const [letter, text] of Object.entries(optionMap)) {
      const isCorrect = correctLetters.includes(letter);
      allBlocksByLetter[letter] = {
        letter,
        text,
        explanation: isCorrect ? correctExplanation : '',
      };
    }
  }

  // Fill in missing option texts from optionMap
  for (const [letter, block] of Object.entries(allBlocksByLetter)) {
    if (!block.text && optionMap[letter]) {
      block.text = optionMap[letter];
    }
  }

  // Also handle the case where CORRECT OPTION section has the option text but no letter prefix
  // (e.g., "A client who recently attempted suicide..." instead of "D. A client who...")
  if (parsedCorrect.length === 0 && correctSection && correctLetters.length > 0) {
    const correctLetter = correctLetters[0];
    if (!allBlocksByLetter[correctLetter] || !allBlocksByLetter[correctLetter].explanation) {
      if (!allBlocksByLetter[correctLetter]) {
        allBlocksByLetter[correctLetter] = { letter: correctLetter, text: '', explanation: '' };
      }
      // The entire correctSection is the explanation (option text may be embedded)
      allBlocksByLetter[correctLetter].explanation = correctSection;
      if (!allBlocksByLetter[correctLetter].text && optionMap[correctLetter]) {
        allBlocksByLetter[correctLetter].text = optionMap[correctLetter];
      }
    }
  }

  // Split into correct/incorrect based on correctLetters
  for (const letter of Object.keys(allBlocksByLetter).sort()) {
    const block = allBlocksByLetter[letter];
    if (correctLetters.includes(letter)) {
      correctBlocks.push(block);
    } else {
      incorrectBlocks.push(block);
    }
  }

  // If we still have no correct blocks but have optionMap, force-create from optionMap
  if (correctBlocks.length === 0 && correctLetters.length > 0) {
    for (const letter of correctLetters) {
      if (optionMap[letter]) {
        correctBlocks.push({
          letter,
          text: optionMap[letter],
          explanation: detailedSection || correctSection || '',
        });
      }
    }
  }

  return {
    majorConcept,
    correctOptions: correctBlocks,
    incorrectOptions: incorrectBlocks,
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
      const optText = opt.text || '';
      if (explanation) {
        lines.push(`- **${opt.letter}. ${optText}** — ${explanation}`);
      } else {
        lines.push(`- **${opt.letter}. ${optText}**`);
      }
    }
    lines.push('');
  }

  // INCORRECT (bulleted list)
  if (parsed.incorrectOptions.length > 0) {
    lines.push('**INCORRECT**');
    for (const opt of parsed.incorrectOptions) {
      const explanation = joinExplanation(opt.explanation);
      const optText = opt.text || '';
      if (explanation) {
        lines.push(`- **${opt.letter}. ${optText}** — ${explanation}`);
      } else {
        lines.push(`- **${opt.letter}. ${optText}**`);
      }
    }
    lines.push('');
  }

  // CLOSEST DISTRACTOR
  if (parsed.closestDistractorRaw) {
    lines.push('**CLOSEST DISTRACTOR**');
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
      parsed.closestDistractorRaw
        .split(/\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .forEach((p) => { lines.push(p); lines.push(''); });
    }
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

  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update DB)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const all = await Question.find({ isDraft: { $ne: true } })
    .select('_id questionText correctAnswer rationale type programType options');

  log(`Found ${all.length} non-draft questions`);

  const stats = {};
  const failures = [];
  let migratedCount = 0;

  for (const q of all) {
    const fmt = detectFormat(q.rationale);
    if (!stats[fmt]) stats[fmt] = { total: 0, migrated: 0, failed: 0, skipped: 0 };
    stats[fmt].total++;

    if (fmt === 'screenshot' || fmt === 'unknown' || fmt === 'empty') {
      stats[fmt].skipped++;
      continue;
    }

    try {
      const parsed = parseCommon(q.rationale, q.correctAnswer, q.options, fmt);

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

    // Progress logging every 100 questions
    if ((migratedCount + failures.length) % 100 === 0) {
      log(`  ...processed ${migratedCount + failures.length}/${all.length} (${migratedCount} migrated, ${failures.length} failed)`);
    }
  }

  log('\n' + '─'.repeat(70));
  log('MIGRATION SUMMARY:');
  for (const [fmt, s] of Object.entries(stats).sort()) {
    log(`  ${fmt.padEnd(12)}: total=${String(s.total).padStart(4)}  migrated=${String(s.migrated).padStart(4)}  failed=${String(s.failed).padStart(3)}  skipped=${String(s.skipped).padStart(3)}`);
  }
  log(`\n  TOTAL MIGRATED: ${migratedCount}`);

  if (failures.length > 0) {
    log(`\nFAILURES (${failures.length}):`);
    for (const f of failures.slice(0, 30)) {
      log(`  [${f.fmt}] ${f.id} — ${f.error}`);
      log(`    Q: ${f.q}...  (program=${f.program}, type=${f.type})`);
    }
    if (failures.length > 30) log(`  ... and ${failures.length - 30} more`);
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
