/**
 * auditFayeRNMigratedQuestions.js
 * ─────────────────────────────────────────
 * Audits Faye's migrated RN questions to find ones where the CORRECT OPTION
 * section incorrectly contains MULTIPLE lettered options (A., B., C., D.).
 *
 * These need a fix-up: split the multi-option content out into INCORRECT
 * OPTIONS section, keeping only the correct option under CORRECT OPTION.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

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

// Count how many letter-prefixed lines ("A. ", "B. ", etc.) appear in a section
function countLetterLines(text) {
  if (!text) return 0;
  const matches = text.match(/^[A-Z]\.\s/gm);
  return matches ? matches.length : 0;
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const faye = await User.findOne({ email: FAYE_EMAIL });
  const questions = await Question.find({
    uploadedBy: faye._id,
    programType: 'NCLEX-RN',
    isDraft: { $ne: true },
  }).select('_id questionText correctAnswer rationale');

  console.log(`Auditing ${questions.length} migrated RN questions...`);

  let cleanCount = 0;
  let needsFixCount = 0;
  const needsFix = [];

  for (const q of questions) {
    const sections = parseSections(q.rationale);
    const correctSection = sections['CORRECT OPTION'] || '';
    const incorrectSection = sections['INCORRECT OPTIONS'] || '';

    const letterCountInCorrect = countLetterLines(correctSection);
    const letterCountInIncorrect = countLetterLines(incorrectSection);

    // Healthy structure: CORRECT OPTION has exactly 1 letter line, INCORRECT OPTIONS has 3
    if (letterCountInCorrect === 1 && letterCountInIncorrect >= 1) {
      cleanCount++;
    } else {
      needsFixCount++;
      needsFix.push({
        id: q._id,
        q: q.questionText.substring(0, 80),
        correctAnswer: q.correctAnswer,
        lettersInCorrect: letterCountInCorrect,
        lettersInIncorrect: letterCountInIncorrect,
      });
    }
  }

  console.log(`\nRESULTS:`);
  console.log(`  Clean (1 correct + N incorrect):  ${cleanCount}`);
  console.log(`  Needs fix-up:                     ${needsFixCount}`);

  if (needsFix.length > 0) {
    console.log(`\nFIRST 5 NEEDING FIX:`);
    for (const n of needsFix.slice(0, 5)) {
      console.log(`  ${n.id}  correct=${n.correctAnswer}  lettersInCorrectSection=${n.lettersInCorrect}  lettersInIncorrectSection=${n.lettersInIncorrect}`);
      console.log(`    Q: ${n.q}...`);
    }
  }

  await mongoose.disconnect();
}

main().catch((err) => { console.error('FATAL:', err); process.exit(1); });
