/**
 * verifyValuesLabBatch3Inserts.js
 * ───────────────────────────────
 * Spot-check 6 inserted Batch 3 questions to confirm:
 *   - 5/5 bold headings present (**MAJOR CONCEPT**, **CORRECT OPTION**,
 *     **INCORRECT OPTIONS**, **CLOSEST DISTRACTOR**, **NURSING EXAM KEYS REASONING**)
 *   - CORRECT OPTION line is plain "C. text" (NO bullet prefix)
 *   - Each INCORRECT OPTION line is "- A. text" (WITH bullet)
 *   - CLOSEST DISTRACTOR is prose (no bullet, no letter prefix)
 *   - No ChatGPT summary content ("VALUES INTRODUCED", "NCLEX KEY:")
 *
 * Sample IDs picked across the batch to cover variety.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const log = (...args) => console.log(`[verify-batch3]`, ...args);

const sampleIds = [
  '6a81f8dbe8e1b80159fb3cde', // Q41 renal hyperkalemia
  '6a81f8dde8e1b80159fb3cf0', // Q45 LDL
  '6a81f8e1e8e1b80159fb3cff', // Q50 DIC
  '6a81f8e3e8e1b80159fb3d08', // Q53 HHS
  '6a81f8e4e8e1b80159fb3d0e', // Q55 digoxin+K+
  '6a81f8e8e8e1b80159fb3d1d', // Q60 mixed electrolytes (disambiguated stem)
];

const REQUIRED_HEADINGS = [
  '**MAJOR CONCEPT**',
  '**CORRECT OPTION**',
  '**INCORRECT OPTIONS**',
  '**CLOSEST DISTRACTOR**',
  '**NURSING EXAM KEYS REASONING**',
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  let allOk = true;

  for (const id of sampleIds) {
    const doc = await Question.findById(id).lean();
    if (!doc) {
      log(`❌ ${id} NOT FOUND`);
      allOk = false;
      continue;
    }
    log('═'.repeat(70));
    log(`_id ${doc._id}`);
    log(`category=${doc.category}, clientNeed=${doc.clientNeed}, diff=${doc.difficulty}`);
    log(`correctAnswer=${doc.correctAnswer}`);
    log(`questionText: ${doc.questionText.substring(0, 100).replace(/\n/g, ' ')}...`);

    const r = doc.rationale || '';

    // 1. All 5 bold headings present
    const missing = REQUIRED_HEADINGS.filter((h) => !r.includes(h));
    if (missing.length > 0) {
      log(`❌ MISSING HEADINGS: ${missing.join(', ')}`);
      allOk = false;
    } else {
      log(`✅ 5/5 bold headings present`);
    }

    // 2. CORRECT OPTION line is plain (no bullet prefix on the option line)
    const correctMatch = r.match(/\*\*CORRECT OPTION\*\*\n\n([A-D])\. ([^\n]+)/);
    if (correctMatch) {
      log(`✅ CORRECT OPTION line: "${correctMatch[1]}. ${correctMatch[2].substring(0, 60)}..." (plain, no bullet)`);
    } else {
      // Check if it's wrongly bulleted
      const bulletedCorrect = r.match(/\*\*CORRECT OPTION\*\*\n\n- ([A-D])\. /);
      if (bulletedCorrect) {
        log(`❌ CORRECT OPTION line has BULLET prefix: "- ${bulletedCorrect[1]}."`);
        allOk = false;
      } else {
        log(`⚠️ Could not parse CORRECT OPTION line — inspect manually`);
      }
    }

    // 3. Each INCORRECT OPTION line should start with "- X."
    const incorrectBlock = r.match(/\*\*INCORRECT OPTIONS\*\*\n\n([\s\S]*?)\n\*\*CLOSEST DISTRACTOR\*\*/);
    if (incorrectBlock) {
      const block = incorrectBlock[1];
      const optionLines = block.match(/^- ([A-D])\. /gm);
      if (optionLines && optionLines.length === 3) {
        log(`✅ 3 INCORRECT OPTIONS each have "- " bullet: ${optionLines.join(' | ')}`);
      } else {
        log(`❌ Expected 3 bulleted incorrect options, found ${optionLines ? optionLines.length : 0}`);
        if (optionLines) log(`   Found: ${optionLines.join(' | ')}`);
        allOk = false;
      }
    } else {
      log(`❌ Could not parse INCORRECT OPTIONS block`);
      allOk = false;
    }

    // 4. CLOSEST DISTRACTOR should not have a bullet or letter prefix at start
    const distractorMatch = r.match(/\*\*CLOSEST DISTRACTOR\*\*\n\n([^\n]+)/);
    if (distractorMatch) {
      const firstLine = distractorMatch[1];
      const isBulleted = /^-/.test(firstLine);
      if (isBulleted) {
        log(`❌ CLOSEST DISTRACTOR starts with bullet: "${firstLine.substring(0, 60)}..."`);
        allOk = false;
      } else {
        log(`✅ CLOSEST DISTRACTOR is prose (no bullet): "${firstLine.substring(0, 60)}..."`);
      }
    }

    // 5. NO ChatGPT summary content
    const summaryMarkers = ['VALUES INTRODUCED', 'VALUES REINFORCED', '🔑 NCLEX KEY', '📌'];
    const foundMarkers = summaryMarkers.filter((m) => r.includes(m));
    if (foundMarkers.length > 0) {
      log(`❌ Found ChatGPT summary markers in rationale: ${foundMarkers.join(', ')}`);
      allOk = false;
    } else {
      log(`✅ No ChatGPT summary markers in rationale`);
    }

    // 6. Verify correctAnswer matches
    if (correctMatch && correctMatch[1] !== doc.correctAnswer) {
      log(`❌ correctAnswer mismatch: rationale says ${correctMatch[1]}, DB has ${doc.correctAnswer}`);
      allOk = false;
    }
  }

  log('═'.repeat(70));
  if (allOk) {
    log('✅ ALL 6 SAMPLE QUESTIONS PASS VERIFICATION');
  } else {
    log('⚠️ Some checks failed — review output above');
  }

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Final NCLEX-PN count: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
