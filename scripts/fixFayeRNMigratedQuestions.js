/**
 * fixFayeRNMigratedQuestions.js
 * ─────────────────────────────────────────
 * Fix-up script for Faye's migrated RN questions where the CORRECT OPTION
 * section incorrectly contains MULTIPLE lettered options (A., B., C., D.).
 *
 * This happens for MC questions whose original "DETAILED RATIONALE" section
 * contained per-option explanations for ALL options (not just narrative
 * about the correct one). After the first migration, all options ended up
 * under CORRECT OPTION.
 *
 * FIX:
 *  1. Parse the CORRECT OPTION section into per-option blocks (split by
 *     "A. ", "B. ", etc.)
 *  2. Identify the correct block using question.correctAnswer
 *  3. Keep only the correct block under CORRECT OPTION
 *  4. Move all other blocks to INCORRECT OPTIONS section (prepend to any
 *     existing INCORRECT OPTIONS content)
 *
 * Only fixes MC questions (correctAnswer is a single letter). SATA
 * questions (correctAnswer is an array) are skipped because having
 * multiple letters in CORRECT OPTION is correct for SATA.
 *
 * USAGE:
 *   node scripts/fixFayeRNMigratedQuestions.js              # dry-run
 *   node scripts/fixFayeRNMigratedQuestions.js --apply       # apply
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[fix-faye-rn-migrated]`, ...args);

const FAYE_EMAIL = 'layofayefara@gmail.com';

function parseSections(rationale) {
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
  return sections;
}

function countLetterLines(text) {
  if (!text) return 0;
  const matches = text.match(/^[A-Z]\.\s/gm);
  return matches ? matches.length : 0;
}

// Split a section into per-option blocks. Each block starts with "A. ", "B. ", etc.
// Returns array of { letter, content }
function splitIntoOptionBlocks(text) {
  if (!text) return [];
  // Find all "A. " positions at line start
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
    const content = text.substring(start, end).trim();
    blocks.push({ letter: matches[i].letter, content });
  }
  return blocks;
}

// Rebuild a section from header + content
function buildSection(header, content) {
  if (!content) return '';
  const lines = [`**${header}**`, ''];
  content
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((p) => { lines.push(p); lines.push(''); });
  return lines.join('\n');
}

// Rebuild a section from header + array of option blocks
function buildSectionFromBlocks(header, blocks) {
  if (!blocks || blocks.length === 0) return '';
  const lines = [`**${header}**`, ''];
  for (const b of blocks) {
    b.content
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((p) => { lines.push(p); lines.push(''); });
  }
  return lines.join('\n');
}

async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will update DB)' : 'DRY-RUN (no writes)'}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const faye = await User.findOne({ email: FAYE_EMAIL });
  const questions = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
  }).select('_id questionText correctAnswer rationale type');

  log(`Found ${questions.length} RN questions uploaded by Faye`);

  let fixedCount = 0;
  let skippedSataCount = 0;
  let skippedCleanCount = 0;
  let failedCount = 0;
  const failures = [];

  for (const q of questions) {
    // Skip SATA — multiple letters in CORRECT OPTION is correct for SATA
    const isSata = q.type === 'sata' || Array.isArray(q.correctAnswer);
    if (isSata) {
      skippedSataCount++;
      continue;
    }

    const sections = parseSections(q.rationale);
    const correctSection = sections['CORRECT OPTION'] || '';
    const incorrectSection = sections['INCORRECT OPTIONS'] || '';
    const letterCount = countLetterLines(correctSection);

    // Skip if CORRECT OPTION section has only 1 letter (already correct)
    if (letterCount <= 1) {
      skippedCleanCount++;
      continue;
    }

    // Determine correct letter
    const correctLetter = String(q.correctAnswer || '').trim().toUpperCase().charAt(0);
    if (!correctLetter) {
      failures.push({ id: q._id, error: 'No correctAnswer', q: q.questionText.substring(0, 80) });
      failedCount++;
      continue;
    }

    // Split CORRECT OPTION section into per-option blocks
    const blocks = splitIntoOptionBlocks(correctSection);
    if (blocks.length === 0) {
      failures.push({ id: q._id, error: 'Could not split into blocks', q: q.questionText.substring(0, 80) });
      failedCount++;
      continue;
    }

    const correctBlock = blocks.find((b) => b.letter === correctLetter);
    const incorrectBlocks = blocks.filter((b) => b.letter !== correctLetter);

    if (!correctBlock) {
      failures.push({ id: q._id, error: `Correct letter ${correctLetter} not found in blocks`, q: q.questionText.substring(0, 80) });
      failedCount++;
      continue;
    }

    // Build new CORRECT OPTION section (only the correct block)
    const newCorrectSection = buildSectionFromBlocks('CORRECT OPTION', [correctBlock]);

    // Build new INCORRECT OPTIONS section (incorrect blocks + existing incorrect section)
    const newIncorrectSection = buildSectionFromBlocks('INCORRECT OPTIONS', incorrectBlocks)
      + (incorrectSection ? '\n\n' + buildSection('INCORRECT OPTIONS', incorrectSection).replace(/^\*\*INCORRECT OPTIONS\*\*\n\n/, '') : '');
    // Actually that last bit is hacky — let me just rebuild the whole thing
    const mergedIncorrectBlocks = [...incorrectBlocks];
    // If there's existing incorrect section content, append it as a raw block
    let finalIncorrectSection;
    if (incorrectSection) {
      finalIncorrectSection = buildSectionFromBlocks('INCORRECT OPTIONS', mergedIncorrectBlocks)
        + '\n' + incorrectSection;  // append existing content (no extra header)
    } else {
      finalIncorrectSection = buildSectionFromBlocks('INCORRECT OPTIONS', mergedIncorrectBlocks);
    }

    // Rebuild the full rationale, preserving order:
    // MAJOR CONCEPT, CORRECT OPTION, INCORRECT OPTIONS, CLOSEST DISTRACTOR, NURSING EXAM KEYS REASONING
    const sectionOrder = ['MAJOR CONCEPT', 'CORRECT OPTION', 'INCORRECT OPTIONS', 'CLOSEST DISTRACTOR', 'NURSING EXAM KEYS REASONING'];
    const rebuiltSections = { ...sections };
    rebuiltSections['CORRECT OPTION'] = newCorrectSection.replace(/^\*\*CORRECT OPTION\*\*\n\n/, '');
    rebuiltSections['INCORRECT OPTIONS'] = finalIncorrectSection.replace(/^\*\*INCORRECT OPTIONS\*\*\n\n/, '');

    const lines = [];
    for (const secName of sectionOrder) {
      const content = rebuiltSections[secName];
      if (!content) continue;
      lines.push(`**${secName}**`);
      lines.push('');
      content
        .split(/\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .forEach((p) => { lines.push(p); lines.push(''); });
    }
    while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    const newRationale = lines.join('\n');

    if (APPLY) {
      try {
        await Question.updateOne({ _id: q._id }, { $set: { rationale: newRationale } });
        fixedCount++;
      } catch (err) {
        failures.push({ id: q._id, error: `DB update failed: ${err.message}`, q: q.questionText.substring(0, 80) });
        failedCount++;
      }
    } else {
      fixedCount++;
      log(`  [DRY-RUN] Would fix: correct=${correctLetter}  blocksFound=${blocks.length}  Q: ${q.questionText.substring(0, 60)}...`);
    }
  }

  log('\n' + '─'.repeat(70));
  log('FIX-UP SUMMARY:');
  log(`  Fixed:                 ${fixedCount}`);
  log(`  Skipped (SATA):        ${skippedSataCount}`);
  log(`  Skipped (already OK):  ${skippedCleanCount}`);
  log(`  Failed:                ${failedCount}`);

  if (failures.length > 0) {
    log('\nFAILURES:');
    for (const f of failures) {
      log(`  ${f.id} — ${f.error}`);
      log(`    Q: ${f.q}...`);
    }
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
