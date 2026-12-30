/**
 * insertRecognizeCuesBatch.js
 * Parses two markdown files containing NCLEX-RN Recognize Cues SATA questions
 * (Batch 1: Q1-10, Batch 2: Q11-20) and inserts them as published SATA
 * questions attributed to the admin with email oluwalayomi2011@gmail.com.
 *
 * Source file format (per question):
 *   # QUESTION N
 *   **Subject Category:** X
 *   **Topic:** X
 *   **Client Need:** Recognize Cues
 *   **Difficulty:** Easy|Medium|Hard
 *   [stem paragraphs]
 *   A. option
 *   B. option
 *   ...
 *   ## Correct Answer
 *   **B, D, E**
 *   ## Major Concept
 *   [paragraphs]
 *   ## Correct Options
 *   **B. text — Correct.**
 *   [explanation paragraphs]
 *   **D. text — Correct.**
 *   [explanation paragraphs]
 *   ## Incorrect Options
 *   **A. text — Incorrect.**
 *   [explanation paragraphs]
 *   ## Closest Distractor
 *   **A. text**
 *   [explanation paragraphs]
 *   ## NURSING EXAM KEYS REASONING
 *   [paragraphs]
 *   ---
 *
 * Output rationale format (platform standard):
 *   **MAJOR CONCEPT**
 *
 *   [major concept text]
 *
 *   **CORRECT OPTION**
 *
 *   - **B. text** — why correct
 *   - **D. text** — why correct
 *
 *   **INCORRECT OPTIONS**
 *
 *   - **A. text** — why incorrect
 *   - **C. text** — why incorrect
 *
 *   **CLOSEST DISTRACTOR**
 *
 *   [closest distractor text]
 *
 *   **NURSING EXAM KEYS REASONING**
 *
 *   [reasoning text]
 *
 * Idempotent: re-running won't duplicate questions because we check
 * questionText hash + uploadedBy before inserting.
 */
const fs = require('node:fs');
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));
const crypto = require('node:crypto');

// ─── Category mapping (free text → schema enum) ───────────────────────
// Question schema enum:
//   Adult Health, Critical Care, Dosage Calculations, EKG/Cardiac Monitoring,
//   Emergency Nursing, Fundamentals, Health Promotion & Maintenance,
//   Lab Values & Diagnostics, Leadership & Management,
//   Maternal & Newborn Health, Mental Health, Pediatrics, Pharmacology
const CATEGORY_MAP = [
  { match: /maternal|newborn|prenatal|antepartum|postpartum|obstetr|pregnan|labour|labor|perinatal/i, value: 'Maternal & Newborn Health' },
  { match: /pediatr|child|infant|neonat|newborn.*(?!maternal)/i, value: 'Pediatrics' },
  { match: /mental|psychiatr|depress|anxiety|suicid|schizo|bipolar|substance|addiction/i, value: 'Mental Health' },
  { match: /pharmacol|medication|drug|iv\s*therapy|infusion/i, value: 'Pharmacology' },
  { match: /lab\s*value|diagnostic|lab\s*result|arterial\s*blood|abg|complete\s*blood|cbc/i, value: 'Lab Values & Diagnostics' },
  { match: /leadership|management|delegation|supervision|prioriti/i, value: 'Leadership & Management' },
  { match: /critical\s*care|icu|intensive\s*care/i, value: 'Critical Care' },
  { match: /ekg|cardiac\s*monitor|telemetry|dysrhythm|arrhythm/i, value: 'EKG/Cardiac Monitoring' },
  { match: /emergency|trauma|triage|disaster|mass\s*casualt/i, value: 'Emergency Nursing' },
  { match: /dosage|calculat|math|iv\s*calc/i, value: 'Dosage Calculations' },
  { match: /health\s*promot|screen|immuniz|vaccin|prevent/i, value: 'Health Promotion & Maintenance' },
  { match: /fundamental|hygiene|mobility|safety|infection|wound|skin|nutrit/i, value: 'Fundamentals' },
  { match: /adult/i, value: 'Adult Health' },
];

function mapCategory(rawCategory, topic) {
  const src = `${rawCategory} ${topic || ''}`;
  for (const c of CATEGORY_MAP) {
    if (c.match.test(src)) return c.value;
  }
  return 'Adult Health'; // safe default — all questions look medical
}

function mapDifficulty(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (s.startsWith('easy')) return 'easy';
  if (s.startsWith('hard') || s.startsWith('difficult')) return 'hard';
  return 'medium';
}

// ─── Markdown helpers ────────────────────────────────────────────────
// Strip surrounding ** markers
const stripBold = (s) => String(s || '').replace(/^\*\*(.+?)\*\*$/, '$1').trim();

// Collapse multiple blank lines to a single blank line, trim trailing spaces
const tidy = (s) => String(s || '')
  .split('\n')
  .map((l) => l.replace(/\s+$/, ''))
  .join('\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

// ─── Question parser ─────────────────────────────────────────────────
const SECTION_HEADINGS = [
  /^##\s*Correct\s+Answer/i,
  /^##\s*Major\s+Concept/i,
  /^##\s*Correct\s+Options?/i,
  /^##\s*Incorrect\s+Options?/i,
  /^##\s*Closest\s+Distractor/i,
  /^##\s*NCLEX\s+KEYS?\s+Reasoning/i,
  /^##\s*NCLEX\s+Reasoning/i,
  /^---\s*$/,
  /^#\s*Question\s+\d+/i,
];

const META_PATTERNS = {
  // The ** markers are optional so the parser accepts both
  // "**Subject Category:** X" and "Subject Category: X".
  subjectCategory: /^\*{0,2}Subject\s+Category:\*{0,2}\s*(.+?)\s*$/i,
  topic:           /^\*{0,2}Topic:\*{0,2}\s*(.+?)\s*$/i,
  clientNeed:      /^\*{0,2}Client\s+Need:\*{0,2}\s*(.+?)\s*$/i,
  difficulty:      /^\*{0,2}Difficulty:\*{0,2}\s*(.+?)\s*$/i,
};

// Option line: letter followed by ".", ")", or ":" then whitespace then text.
// IMPORTANT: do NOT allow whitespace alone after the letter — that would
// match stem sentences like "A 62-year-old client..." or "B cells are..."
// and treat them as options, eating the stem.
const OPTION_LINE = /^([A-F])[.):]\s+(.+)$/;

function parseFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  // Normalize line endings
  const text = raw.replace(/\r\n/g, '\n');
  const lines = text.split('\n');

  const questions = [];
  let current = null;
  let section = null; // current section: 'stem' | 'correct-answer' | 'major' | 'correct-options' | 'incorrect-options' | 'closest-distractor' | 'nclex-reasoning'

  const pushQuestion = () => {
    if (current && current.stemLines.length > 0 && current.options.length > 0) {
      questions.push(current);
    }
    current = null;
    section = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // New question header: # QUESTION N
    const qMatch = line.match(/^#{0,3}\s*Question\s+(\d+)\s*$/i);
    if (qMatch) {
      pushQuestion();
      current = {
        number: parseInt(qMatch[1], 10),
        stemLines: [],
        options: [],
        correctAnswerLetters: [],
        majorConcept: [],
        correctOptions: [], // [{ letter, text, explanation[] }]
        incorrectOptions: [],
        closestDistractor: [],
        nclexReasoning: [],
        meta: { subjectCategory: '', topic: '', clientNeed: '', difficulty: '' },
      };
      section = 'meta-or-stem';
      continue;
    }

    if (!current) continue;

    // Detect section headings. The leading # / ## are optional so the parser
    // accepts both "## Correct Answer" AND plain-text "Correct Answer".
    if (/^#{0,3}\s*Correct\s+Answer/i.test(line)) { section = 'correct-answer'; continue; }
    if (/^#{0,3}\s*Major\s+Concept/i.test(line))  { section = 'major'; continue; }
    if (/^#{0,3}\s*Correct\s+Options?/i.test(line)) { section = 'correct-options'; continue; }
    if (/^#{0,3}\s*Incorrect\s+Options?/i.test(line)) { section = 'incorrect-options'; continue; }
    if (/^#{0,3}\s*Closest\s+Distractor/i.test(line)) { section = 'closest-distractor'; continue; }
    if (/^#{0,3}\s*NCLEX\s+KEYS?\s+Reasoning/i.test(line) || /^#{0,3}\s*NCLEX\s+Reasoning/i.test(line)) { section = 'nclex-reasoning'; continue; }

    // Section separator
    if (/^---\s*$/.test(line)) {
      // Continue current section; the next # QUESTION header will push.
      continue;
    }

    // Detect meta lines
    let metaMatch = null;
    for (const [key, re] of Object.entries(META_PATTERNS)) {
      const m = line.match(re);
      if (m) { current.meta[key] = m[1].trim(); metaMatch = key; break; }
    }
    if (metaMatch) continue;

    // If we're still in meta-or-stem and hit a non-meta line, switch to stem
    if (section === 'meta-or-stem') section = 'stem';

    // Section routing
    if (section === 'stem') {
      // Stop collecting stem once we hit the first option line
      const optMatch = line.match(OPTION_LINE);
      if (optMatch && current.options.length === 0) {
        // First option — start options collection
        current.options.push({ letter: optMatch[1], text: optMatch[2].trim() });
        section = 'options';
      } else if (section === 'stem') {
        current.stemLines.push(line);
      }
      continue;
    }

    if (section === 'options') {
      const optMatch = line.match(OPTION_LINE);
      if (optMatch) {
        current.options.push({ letter: optMatch[1], text: optMatch[2].trim() });
      }
      // Option list ends when we hit blank line + next non-option line, but
      // the section heading check above will switch the section anyway.
      continue;
    }

    if (section === 'correct-answer') {
      // The line might be a heading continuation (skip blank lines quietly)
      const trimmed = line.trim();
      if (!trimmed) continue;

      // 1) Bold SATA form: **B, D, E**
      const sataMatch = trimmed.match(/^\*{0,2}\s*([A-F](?:\s*,\s*[A-F])+)\s*\*{0,2}$/);
      if (sataMatch) {
        current.correctAnswerLetters = sataMatch[1]
          .split(/[,\s]+/)
          .map((s) => s.trim().toUpperCase())
          .filter((s) => /^[A-F]$/.test(s));
        continue;
      }
      // 2) Bold single-correct form: **A. text** or **A) text** or **A: text**
      //    (text included after the letter — common in MC questions)
      const singleMatch = trimmed.match(/^\*{0,2}\s*([A-F])\s*[.):]/);
      if (singleMatch) {
        current.correctAnswerLetters = [singleMatch[1].toUpperCase()];
        continue;
      }
      // 3) Lone bold letter **A** or plain "A"
      const loneMatch = trimmed.match(/^\*{0,2}\s*([A-F])\s*\*{0,2}$/);
      if (loneMatch) {
        current.correctAnswerLetters = [loneMatch[1].toUpperCase()];
        continue;
      }
      continue;
    }

    if (section === 'major') {
      current.majorConcept.push(line);
      continue;
    }

    if (section === 'correct-options' || section === 'incorrect-options') {
      // Detect "**A. text — Correct.**" or "**A. text — Incorrect.**"
      const m = line.match(/^\*\*([A-F])[.):\s]+(.+?)(?:\s*[—-]\s*(?:Correct|Incorrect)[.]?)?\s*\*\*\s*$/i);
      if (m) {
        const entry = {
          letter: m[1].toUpperCase(),
          text: (m[2] || '').replace(/\s*[—-]\s*(Correct|Incorrect)[.]?$/i, '').trim(),
          explanation: [],
        };
        if (section === 'correct-options') current.correctOptions.push(entry);
        else current.incorrectOptions.push(entry);
        continue;
      }
      // Otherwise, append to last entry's explanation
      const list = section === 'correct-options' ? current.correctOptions : current.incorrectOptions;
      if (list.length > 0) list[list.length - 1].explanation.push(line);
      continue;
    }

    if (section === 'closest-distractor') {
      current.closestDistractor.push(line);
      continue;
    }

    if (section === 'nclex-reasoning') {
      current.nclexReasoning.push(line);
      continue;
    }
  }
  pushQuestion();

  return questions;
}

// ─── Rationale assembly (platform standard format) ──────────────────
function assembleRationale(q) {
  const out = [];

  // MAJOR CONCEPT
  const majorText = tidy(q.majorConcept.join('\n'));
  if (majorText) {
    out.push('**MAJOR CONCEPT**', '', majorText, '');
  }

  // CORRECT OPTION (bullets)
  if (q.correctOptions.length > 0) {
    out.push('**CORRECT OPTION**', '');
    for (const opt of q.correctOptions) {
      const expl = tidy(opt.explanation.join('\n'));
      if (expl) {
        out.push(`- **${opt.letter}. ${opt.text}** — ${expl}`);
      } else {
        out.push(`- **${opt.letter}. ${opt.text}**`);
      }
    }
    out.push('');
  }

  // INCORRECT OPTIONS (bullets)
  if (q.incorrectOptions.length > 0) {
    out.push('**INCORRECT OPTIONS**', '');
    for (const opt of q.incorrectOptions) {
      const expl = tidy(opt.explanation.join('\n'));
      if (expl) {
        out.push(`- **${opt.letter}. ${opt.text}** — ${expl}`);
      } else {
        out.push(`- **${opt.letter}. ${opt.text}**`);
      }
    }
    out.push('');
  }

  // CLOSEST DISTRACTOR
  const distractorText = tidy(q.closestDistractor.join('\n'));
  if (distractorText) {
    out.push('**CLOSEST DISTRACTOR**', '', distractorText, '');
  }

  // NURSING EXAM KEYS REASONING
  const reasoningText = tidy(q.nclexReasoning.join('\n'));
  if (reasoningText) {
    out.push('**NURSING EXAM KEYS REASONING**', '', reasoningText, '');
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ─── Stem assembly ───────────────────────────────────────────────────
function assembleStem(q) {
  // The stem includes the scenario + assessment findings + the question prompt.
  // Keep all the lines EXCEPT the trailing prompt that asks "Which N findings..."
  // Actually, KEEP the prompt — it's part of the question text the student sees.
  // The options live in `q.options` separately.
  const stem = tidy(q.stemLines.join('\n'));
  return stem;
}

// ─── Main ────────────────────────────────────────────────────────────
(async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error('✖ MONGO_URI not set.');
    process.exit(1);
  }
  console.log('Connecting to MongoDB…');
  await mongoose.connect(uri);

  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  // Look up the admin by email
  const adminEmail = 'oluwalayomi2011@gmail.com';
  const admin = await User.findOne({ email: { $regex: new RegExp('^' + adminEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') } });
  if (!admin) {
    console.error(`✖ Admin user not found with email ${adminEmail}`);
    console.error('  Available admins (top 20 by createdAt):');
    const admins = await User.find({ role: { $in: ['admin', 'superadmin'] } })
      .select('email name role')
      .sort({ createdAt: 1 })
      .limit(20);
    for (const a of admins) console.error(`    ${a.email} (${a.role}) — ${a.name}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`✔ Found admin: ${admin.email} (${admin.role}) — _id: ${admin._id}`);

  // Parse both files
  // Parse files passed on CLI; fall back to the two original batch files
  // (so old invocations still work).
  const files = process.argv.slice(2).length > 0
    ? process.argv.slice(2)
    : [
        '/home/z/my-project/upload/Pasted Content_1788906381202.txt',
        '/home/z/my-project/upload/Pasted Content_1788906832382.txt',
      ];

  const allQuestions = [];
  for (const f of files) {
    console.log(`\n── Parsing ${path.basename(f)} ──`);
    const qs = parseFile(f);
    console.log(`  Parsed ${qs.length} questions.`);
    for (const q of qs) {
      console.log(`    Q${q.number}: ${q.options.length} options, correct=${q.correctAnswerLetters.join(',')}, ` +
        `correct-opts=${q.correctOptions.length}, incorrect-opts=${q.incorrectOptions.length}, ` +
        `category=${q.meta.subjectCategory}`);
    }
    allQuestions.push(...qs);
  }

  console.log(`\nTotal parsed: ${allQuestions.length} questions.`);

  // Pre-flight: check for duplicates (same question text hash + same uploadedBy)
  const inserted = [];
  const skipped = [];
  for (const q of allQuestions) {
    const questionText = assembleStem(q);
    if (!questionText) {
      console.warn(`  ⚠ Q${q.number}: empty stem, skipping.`);
      skipped.push({ number: q.number, reason: 'empty stem' });
      continue;
    }
    if (q.options.length < 2) {
      console.warn(`  ⚠ Q${q.number}: only ${q.options.length} options, skipping.`);
      skipped.push({ number: q.number, reason: 'too few options' });
      continue;
    }
    if (q.correctAnswerLetters.length === 0) {
      console.warn(`  ⚠ Q${q.number}: no correct answer letters detected, skipping.`);
      skipped.push({ number: q.number, reason: 'no correct answer' });
      continue;
    }

    const optionsArray = q.options
      .sort((a, b) => a.letter.localeCompare(b.letter))
      .map((o) => o.text);

    const correctAnswer = [...q.correctAnswerLetters].sort();
    const rationale = assembleRationale(q);
    const category = mapCategory(q.meta.subjectCategory, q.meta.topic);
    const difficulty = mapDifficulty(q.meta.difficulty);
    const clientNeed = 'Recognize Cues'; // forced per source file
    // Auto-detect type: 1 correct letter → multiple-choice; >1 → sata.
    // The source bank includes both SATA ("Which 3 findings...") and
    // single-correct MC ("Which finding should the nurse recognize...").
    const questionType = correctAnswer.length === 1 ? 'multiple-choice' : 'sata';
    // For multiple-choice, the schema validator expects a single letter string,
    // not an array. SATA keeps the array form.
    const correctAnswerValue = questionType === 'multiple-choice' ? correctAnswer[0] : correctAnswer;

    // Hash for dedup: first 200 chars of stem + options joined + correctAnswer
    const hash = crypto
      .createHash('sha256')
      .update(questionText.slice(0, 200) + '|' + optionsArray.join('|') + '|' + correctAnswer.join(','))
      .digest('hex')
      .slice(0, 16);

    const existing = await Question.findOne({
      uploadedBy: admin._id,
      // Stricter dedup: anchor to the START of the string (^) and use the
      // first 300 chars of the stem. Two questions that share only an
      // opening sentence ("A client with a traumatic brain injury…") but
      // diverge after will correctly be treated as distinct. True duplicates
      // (re-runs of the same question) match the first 300 chars identically.
      questionText: { $regex: '^' + questionText.slice(0, 300).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') },
    }).select('_id').lean();

    if (existing) {
      console.log(`  ⊘ Q${q.number}: already exists (_id ${existing._id}), skipping.`);
      skipped.push({ number: q.number, reason: 'duplicate', hash });
      continue;
    }

    const doc = new Question({
      type: questionType,
      programType: 'NCLEX-RN',
      category,
      clientNeed,
      questionText,
      options: optionsArray,
      correctAnswer: correctAnswerValue,
      rationale,
      difficulty,
      isDraft: false,
      uploadedBy: admin._id,
      isNextGen: true,
      reviewed: false,
    });

    try {
      await doc.save();
      inserted.push({ number: q.number, _id: doc._id, type: questionType, category, difficulty, correctAnswer });
      console.log(`  ✔ Q${q.number}: inserted _id ${doc._id} | ${questionType} | ${category} | ${difficulty} | correct=${correctAnswer.join(',')}`);
    } catch (err) {
      console.error(`  ✖ Q${q.number}: save failed — ${err.message}`);
      if (err.errors) {
        for (const [field, e] of Object.entries(err.errors)) {
          console.error(`      ${field}: ${e.message}`);
        }
      }
      skipped.push({ number: q.number, reason: `save error: ${err.message}` });
    }
  }

  console.log('\n── Summary ──');
  console.log(`Inserted: ${inserted.length}`);
  console.log(`Skipped:  ${skipped.length}`);
  if (skipped.length > 0) {
    console.log('Skipped details:');
    for (const s of skipped) console.log(`  Q${s.number}: ${s.reason}`);
  }

  // Post-flight: total question count
  const totalPublished = await Question.countDocuments({ isDraft: { $ne: true } });
  const totalByThisAdmin = await Question.countDocuments({ uploadedBy: admin._id, isDraft: { $ne: true } });
  console.log(`\nPost-flight:`);
  console.log(`  Total published questions (all types, all admins): ${totalPublished}`);
  console.log(`  Total published by ${admin.email}: ${totalByThisAdmin}`);

  await mongoose.disconnect();
  console.log('\nDone.');
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
