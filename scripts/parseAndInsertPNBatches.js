/**
 * parseAndInsertPNBatches.js
 * ─────────────────────────────────────────
 * Reads a paste-format NCLEX-PN question file and inserts each question
 * into the Question collection. The paste format is:
 *
 *   QUESTION <N>
 *   CATEGORY: <category>
 *   SUBCATEGORY: <subcategory>     (ignored — not in schema)
 *   CLIENT NEED CATEGORY: <clientNeed>
 *   DIFFICULTY LEVEL: <Easy|Medium|Hard>
 *
 *   QUESTION
 *   <question stem>
 *
 *   A. <option A>
 *   B. <option B>
 *   C. <option C>
 *   D. <option D>
 *
 *   CORRECT ANSWER: <LETTER>. <text>
 *
 *   MAJOR CONCEPT
 *   <paragraphs>
 *
 *   CORRECT OPTION
 *   <LETTER>. <text>
 *   <explanation paragraphs>
 *
 *   INCORRECT OPTIONS
 *   <LETTER>. <text>
 *   <explanation paragraphs>
 *   ... (one block per incorrect option)
 *
 *   CLOSEST DISTRACTOR
 *   <text + explanation>
 *
 *   NURSING EXAM KEYS REASONING
 *   <paragraphs>
 *
 * The script reconstructs the rationale as a single string in the user's
 * preferred Batch 5 format (which is identical to the paste format), then
 * stores it verbatim. This avoids any format conversion loss.
 *
 * Idempotent: skips questions whose questionText already exists in the DB.
 *
 * USAGE:
 *   node scripts/parseAndInsertPNBatches.js <pasteFile.txt>          # dry-run
 *   node scripts/parseAndInsertPNBatches.js <pasteFile.txt> --apply   # insert
 */

const fs = require('node:fs');
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const pasteFile = argv.find((a) => !a.startsWith('--'));

if (!pasteFile) {
  console.error('Usage: node parseAndInsertPNBatches.js <pasteFile.txt> [--apply]');
  process.exit(1);
}

const log = (...args) => console.log(`[parse-pn]`, ...args);

// ── Category normalization ────────────────────────────────────────────
// The paste uses "Maternity" but the schema enum is "Maternal & Newborn Health".
// "Health Promotion and Maintenance" is a valid CLIENT NEED but not a valid
// CATEGORY — when the paste uses it as a category, we map it based on the
// subcategory (immunization → Health Promotion & Maintenance; home safety →
// Fundamentals). Other categories should match the 13-enum values directly.
function normalizeCategory(raw, subcategory) {
  const c = String(raw || '').trim();
  const lower = c.toLowerCase();
  const subLower = String(subcategory || '').toLowerCase();

  if (lower === 'maternity') return 'Maternal & Newborn Health';
  if (lower === 'safety and infection control') return 'Fundamentals';
  if (lower === 'basic care and comfort') return 'Fundamentals';

  // "Health Promotion and Maintenance" is NOT a valid category in the
  // 13-value enum. Map it based on the subcategory context:
  if (lower === 'health promotion and maintenance') {
    // Immunization, growth/development, screening → Health Promotion & Maintenance (valid category)
    if (subLower.includes('immunization') || subLower.includes('growth') || subLower.includes('screening') || subLower.includes('development')) {
      return 'Health Promotion & Maintenance';
    }
    // Home safety, fall prevention, injury prevention → Fundamentals
    if (subLower.includes('home safety') || subLower.includes('fall') || subLower.includes('injury') || subLower.includes('safety')) {
      return 'Fundamentals';
    }
    // Default for HPM-as-category with unknown subcategory:
    return 'Health Promotion & Maintenance';
  }

  // Otherwise return as-is (already in the 13-enum)
  return c;
}

function normalizeDifficulty(raw) {
  const d = String(raw || '').trim().toLowerCase();
  if (d === 'easy') return 'easy';
  if (d === 'medium') return 'medium';
  if (d === 'hard') return 'hard';
  return 'medium';
}

// ── Parse the paste file into question objects ────────────────────────
function parsePaste(content) {
  // Split by "QUESTION <N>" markers
  const questionBlocks = [];
  // Match "QUESTION <number>" at start of a line
  const questionRegex = /^QUESTION\s+(\d+)\s*$/gm;
  const matches = [];
  let m;
  while ((m = questionRegex.exec(content)) !== null) {
    matches.push({ num: parseInt(m[1], 10), index: m.index, end: m.index + m[0].length });
  }
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].end;
    const end = i + 1 < matches.length ? matches[i + 1].index : content.length;
    questionBlocks.push({
      num: matches[i].num,
      text: content.substring(start, end).trim(),
    });
  }
  log(`Found ${questionBlocks.length} question blocks`);

  const questions = [];
  for (const blk of questionBlocks) {
    try {
      const q = parseQuestionBlock(blk.text, blk.num);
      questions.push(q);
    } catch (err) {
      log(`  ERROR parsing Q${blk.num}: ${err.message}`);
      throw err;
    }
  }
  return questions;
}

function parseQuestionBlock(text, qNum) {
  // Extract metadata fields
  const categoryMatch = text.match(/^CATEGORY:\s*(.+)$/m);
  const subcategoryMatch = text.match(/^SUBCATEGORY:\s*(.+)$/m);
  const clientNeedMatch = text.match(/^CLIENT NEED CATEGORY:\s*(.+)$/m);
  const difficultyMatch = text.match(/^DIFFICULTY LEVEL:\s*(.+)$/m);

  if (!categoryMatch) throw new Error(`Q${qNum}: missing CATEGORY`);
  if (!clientNeedMatch) throw new Error(`Q${qNum}: missing CLIENT NEED CATEGORY`);
  if (!difficultyMatch) throw new Error(`Q${qNum}: missing DIFFICULTY LEVEL`);

  const category = normalizeCategory(categoryMatch[1], subcategoryMatch ? subcategoryMatch[1] : '');
  const subcategory = subcategoryMatch ? subcategoryMatch[1].trim() : '';
  const clientNeed = clientNeedMatch[1].trim();
  const difficulty = normalizeDifficulty(difficultyMatch[1]);

  // Extract the question stem — between "QUESTION" header and the first option line (A.)
  const questionHeaderIdx = text.search(/^QUESTION\s*$/m);
  if (questionHeaderIdx === -1) throw new Error(`Q${qNum}: missing QUESTION header`);

  // Find the "A." line that starts the options
  const optionsStartMatch = text.match(/^A\.\s+.+$/m);
  if (!optionsStartMatch) throw new Error(`Q${qNum}: missing option A`);

  const questionStemStart = questionHeaderIdx + 'QUESTION'.length;
  const questionStemEnd = optionsStartMatch.index;
  const questionText = text
    .substring(questionStemStart, questionStemEnd)
    .replace(/^\s*QUESTION\s*/, '')
    .trim();

  if (!questionText) throw new Error(`Q${qNum}: empty question stem`);

  // Extract options A, B, C, D
  const options = [];
  const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (let i = 0; i < optionLetters.length; i++) {
    const letter = optionLetters[i];
    const nextLetter = optionLetters[i + 1];
    const startRegex = new RegExp(`^${letter}\\.\\s+.+$`, 'm');
    const startMatch = text.match(startRegex);
    if (!startMatch) break;
    const startIdx = startMatch.index;
    let endIdx = text.length;
    if (nextLetter) {
      const nextRegex = new RegExp(`^${nextLetter}\\.\\s+.+$`, 'm');
      // Search AFTER the current option's start
      const afterCurrent = text.substring(startIdx + 1);
      const nextMatch = afterCurrent.match(nextRegex);
      if (nextMatch) {
        endIdx = startIdx + 1 + nextMatch.index;
      }
    }
    // Also stop at "CORRECT ANSWER:" line
    const correctAnswerIdx = text.indexOf('CORRECT ANSWER:', startIdx);
    if (correctAnswerIdx !== -1 && correctAnswerIdx < endIdx) {
      endIdx = correctAnswerIdx;
    }
    const optionText = text
      .substring(startIdx, endIdx)
      .replace(new RegExp(`^${letter}\\.\\s*`), '')
      .trim();
    options.push(optionText);
  }

  if (options.length < 2) throw new Error(`Q${qNum}: found only ${options.length} options`);

  // Extract correct answer letter from "CORRECT ANSWER: B. ..."
  const correctAnswerMatch = text.match(/^CORRECT ANSWER:\s*([A-Z])\./m);
  if (!correctAnswerMatch) throw new Error(`Q${qNum}: missing CORRECT ANSWER`);
  const correctAnswer = correctAnswerMatch[1];

  // ── Extract rationale sections ────────────────────────────────────
  // The rationale starts after "CORRECT ANSWER:" line. Sections are
  // delimited by ALL-CAPS headers on their own line:
  //   MAJOR CONCEPT / CORRECT OPTION / INCORRECT OPTIONS /
  //   CLOSEST DISTRACTOR / NURSING EXAM KEYS REASONING
  const rationaleStartMatch = text.match(/^(MAJOR CONCEPT)\s*$/m);
  if (!rationaleStartMatch) throw new Error(`Q${qNum}: missing MAJOR CONCEPT section`);

  // Find all section headers and slice the rationale into sections
  const headerRegex = /^(MAJOR CONCEPT|CORRECT OPTION|INCORRECT OPTIONS|CLOSEST DISTRACTOR|NURSING EXAM KEYS REASONING)\s*$/gm;
  const headers = [];
  let hm;
  while ((hm = headerRegex.exec(text)) !== null) {
    headers.push({ name: hm[1], index: hm.index, end: hm.index + hm[0].length });
  }

  const sections = {};
  for (let i = 0; i < headers.length; i++) {
    const start = headers[i].end;
    const end = i + 1 < headers.length ? headers[i + 1].index : text.length;
    sections[headers[i].name] = text.substring(start, end).trim();
  }

  // Required sections
  const required = ['MAJOR CONCEPT', 'CORRECT OPTION', 'INCORRECT OPTIONS', 'CLOSEST DISTRACTOR', 'NURSING EXAM KEYS REASONING'];
  for (const r of required) {
    if (!sections[r]) throw new Error(`Q${qNum}: missing rationale section "${r}"`);
  }

  // ── Build the rationale string in Batch 5 format ──────────────────
  // The paste format IS already the Batch 5 format. We just re-emit it
  // with clean section headers and consistent blank-line spacing.
  const lines = [];

  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  splitParagraphs(sections['MAJOR CONCEPT']).forEach((p) => { lines.push(p); lines.push(''); });

  lines.push('**CORRECT OPTION**');
  lines.push('');
  splitParagraphs(sections['CORRECT OPTION']).forEach((p) => { lines.push(p); lines.push(''); });

  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  splitParagraphs(sections['INCORRECT OPTIONS']).forEach((p) => { lines.push(p); lines.push(''); });

  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  splitParagraphs(sections['CLOSEST DISTRACTOR']).forEach((p) => { lines.push(p); lines.push(''); });

  lines.push('**NURSING EXAM KEYS REASONING**');
  lines.push('');
  splitParagraphs(sections['NURSING EXAM KEYS REASONING']).forEach((p) => { lines.push(p); lines.push(''); });

  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  const rationale = lines.join('\n');

  return {
    qNum,
    category,
    subcategory,
    clientNeed,
    difficulty,
    questionText,
    options,
    correctAnswer,
    rationale,
  };
}

// Split a section's text into paragraphs. A "paragraph" is a run of
// consecutive non-empty lines. Blank lines separate paragraphs.
function splitParagraphs(text) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  if (!fs.existsSync(pasteFile)) {
    log(`ERROR: paste file not found: ${pasteFile}`);
    process.exit(1);
  }

  const content = fs.readFileSync(pasteFile, 'utf8');
  log(`Read ${content.length} chars from ${pasteFile}`);

  const questions = parsePaste(content);
  log(`Parsed ${questions.length} questions`);

  // Quick sanity check — print first question summary
  if (questions.length > 0) {
    const q0 = questions[0];
    log(`\nFirst question (Q${q0.qNum}):`);
    log(`  Category:    ${q0.category}`);
    log(`  ClientNeed:  ${q0.clientNeed}`);
    log(`  Difficulty:  ${q0.difficulty}`);
    log(`  Stem:        ${q0.questionText.substring(0, 80)}...`);
    log(`  Options:     ${q0.options.length}`);
    log(`  Correct:     ${q0.correctAnswer}`);
    log(`  Rationale:   ${q0.rationale.length} chars`);
  }

  log(`\nMode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2011@gmail.com';
  const superAdmin = await User.findOne({ email: SUPERADMIN_EMAIL });
  if (!superAdmin) {
    log(`ERROR: super admin not found for email "${SUPERADMIN_EMAIL}"`);
    await mongoose.disconnect();
    process.exit(1);
  }
  log(`Attributing uploads to: ${superAdmin.email} (${superAdmin._id})`);

  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (const q of questions) {
    let existing = await Question.findOne({ questionText: q.questionText });

    // If the stem collides with an existing question, disambiguate by
    // inserting the subcategory context into the stem. This mirrors the
    // strategy used for Batch 4 Q32 (pediatric GI disambiguation).
    if (existing) {
      if (q.subcategory) {
        const newStem = q.questionText.replace(
          /^(The LPN\/LVN is caring for four pediatric clients)\./,
          `\$1 with ${q.subcategory.toLowerCase()} concerns.`
        ).replace(
          /^(The LPN\/LVN is caring for four clients)\./,
          `\$1 with ${q.subcategory.toLowerCase()} concerns.`
        );
        if (newStem !== q.questionText) {
          q.questionText = newStem;
          existing = await Question.findOne({ questionText: q.questionText });
          if (!existing) {
            log(`  [Q${q.qNum}] DISAMBIGUATED stem to: ${q.questionText.substring(0, 80)}...`);
          }
        }
      }
    }

    if (existing) {
      log(`  [Q${q.qNum}] SKIP (already exists): ${q.questionText.substring(0, 60)}...`);
      skipped++;
      continue;
    }

    if (APPLY) {
      try {
        const doc = await Question.create({
          type: 'multiple-choice',
          programType: 'NCLEX-PN',
          category: q.category,
          clientNeed: q.clientNeed,
          difficulty: q.difficulty,
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          rationale: q.rationale,
          isDraft: false,
          reviewed: true,
          reviewedAt: new Date(),
          isNextGen: false,
          uploadedBy: superAdmin._id,
        });
        log(`  [Q${q.qNum}] INSERTED (${doc._id}): ${q.questionText.substring(0, 60)}...`);
        inserted++;
      } catch (err) {
        log(`  [Q${q.qNum}] FAILED: ${err.message}`);
        failed++;
      }
    } else {
      log(`  [Q${q.qNum}] WOULD INSERT: ${q.questionText.substring(0, 60)}...`);
      inserted++;
    }
  }

  log('─'.repeat(60));
  log(`Done. ${APPLY ? 'Inserted' : 'Would insert'}: ${inserted}, skipped: ${skipped}, failed: ${failed}`);

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
