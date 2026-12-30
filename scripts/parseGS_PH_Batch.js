/**
 * parseGS_PH_Batch.js
 *
 * Parses /home/z/my-project/upload/Pasted Content_1795305211247.txt into an
 * array of 45 NCLEX Question payloads:
 *   • Generate Solutions Q16–30 (15 SATA)
 *   • Prioritize Hypotheses Q1–30  (30 multiple-choice)
 *
 * Each parsed question has:
 *   { series, qNum, cjStep, topic, subjectCategory, difficulty, questionText,
 *     options[], correctAnswer, rationale }
 *
 * Output: prints a summary table (dry-run) AND writes a JSON file
 *   scripts/_parsed_gs_ph_batch.json  for the inserter to consume.
 *
 * Parsing rules (verified against the source file):
 *   - Question boundary: a line like  **QUESTION N**  (N restarts per series).
 *   - Series inferred from preceding "Category:" line:
 *       "Generate Solutions"  → series 'GS', items Q16–Q30
 *       "Prioritize Hypotheses"→ series 'PH', items Q1–Q30
 *   - "Topic:" line: prefix before the comma = subject area
 *       ("Adult Health" or "Safety and Infection Control") → mapped to
 *       category 'Adult Health' (all SIC-domain topics here are clinically
 *       Adult Health; SIC detail lives in the topic + rationale).
 *   - "Client Need:" line is informational only — the CJ step from
 *     "Category:" is used as `clientNeed` (the 15-enum includes the 6 CJ
 *     skills as flat siblings).
 *   - Stem = lines between "Difficulty:" and the first option line (/^[A-F]\. /).
 *   - Options = consecutive lines matching /^[A-F]\. / until "CORRECT ANSWER".
 *   - Type = SATA if any option line count >= 5 OR stem contains
 *     "Select all that apply"; otherwise multiple-choice.
 *   - correctAnswer: single letter for MC (e.g. 'B'); array of letters for
 *     SATA (e.g. ['A','B','C','E']). Source key text is like
 *     "B. Neutropenic sepsis..." (MC) or "A, B, C, E" (SATA).
 *   - rationale = everything from "MAJOR CONCEPT" to EOF-of-question, with
 *     the CJ-step header line preserved at the top so rationales stay
 *     consistent with prior batches.
 */

const fs = require('fs');
const path = require('path');

const SRC = '/home/z/my-project/upload/Pasted Content_1795305211247.txt';
const OUT = path.resolve(__dirname, '_parsed_gs_ph_batch.json');

function parse(text) {
  // Normalise CRLF → LF, collapse runs of blank lines (but keep some structure)
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  const questions = [];
  let i = 0;
  let pendingSeries = null; // set when we see a "Category:" that isn't part of a question header
  let cur = null;

  // Helpers
  const isQHeader = (l) => /^\*\*QUESTION\s+(\d+)\*\*/.test(l);
  const stripMd = (l) => l.replace(/\*\*/g, '');

  while (i < lines.length) {
    const raw = lines[i];

    // Detect the transition note lines like "We'll move into Prioritize Hypotheses…"
    // (informational only — ignore, but they don't start a question)
    if (isQHeader(raw)) {
      // Flush previous question
      if (cur) questions.push(finalize(cur));

      const m = raw.match(/^\*\*QUESTION\s+(\d+)\*\*/);
      cur = {
        qNum: parseInt(m[1], 10),
        cjStep: null,
        topic: null,
        topicPrefix: null,
        clientNeedLine: null,
        difficulty: null,
        stemLines: [],
        options: [],
        answerLine: null,
        rationaleLines: [],
        phase: 'header',
      };
      i++;
      continue;
    }

    if (cur) {
      const s = raw.trim();

      if (cur.phase === 'header') {
        if (/^Category:\s*/.test(s)) {
          cur.cjStep = s.replace(/^Category:\s*/, '').trim();
        } else if (/^Topic:\s*/.test(s)) {
          cur.topic = s.replace(/^Topic:\s*/, '').trim();
          cur.topicPrefix = cur.topic.split(',')[0].trim();
        } else if (/^Client Need:\s*/.test(s)) {
          cur.clientNeedLine = s.replace(/^Client Need:\s*/, '').trim();
        } else if (/^Difficulty:\s*/.test(s)) {
          cur.difficulty = s.replace(/^Difficulty:\s*/, '').trim().toLowerCase();
          cur.phase = 'stem';
        } else if (s) {
          // Non-empty line in header that isn't a known field — could be a
          // transition note BEFORE this question's header (rare). Ignore.
        }
        i++;
        continue;
      }

      if (cur.phase === 'stem') {
        // Stop stem at first option line
        if (/^[A-F]\.\s/.test(s)) {
          cur.phase = 'options';
          // fall through (don't increment i yet)
        } else if (/^\*\*CORRECT ANSWERS?\*\*/.test(s)) {
          // No options? unusual — treat as MC with empty options (will fail validation later)
          cur.phase = 'answer';
          i++;
          continue;
        } else {
          cur.stemLines.push(raw);
          i++;
          continue;
        }
      }

      if (cur.phase === 'options') {
        if (/^\*\*CORRECT ANSWERS?\*\*/.test(s)) {
          cur.phase = 'answer';
          i++;
          continue;
        }
        if (/^[A-F]\.\s/.test(s)) {
          cur.options.push(s);
          i++;
          continue;
        }
        // blank line or stray text inside options block — skip
        i++;
        continue;
      }

      if (cur.phase === 'answer') {
        // First non-empty line after the CORRECT ANSWER marker is the key
        if (s && !cur.answerLine) {
          cur.answerLine = s;
          cur.phase = 'rationale-wait';
          i++;
          continue;
        }
        i++;
        continue;
      }

      if (cur.phase === 'rationale-wait') {
        // Skip blank lines; start rationale at "MAJOR CONCEPT" (or first content)
        if (/^\*\*MAJOR CONCEPT\*\*/.test(s)) {
          cur.phase = 'rationale';
          cur.rationaleLines.push(stripMd(s));
          i++;
          continue;
        }
        // If there's content before MAJOR CONCEPT, also capture (rare)
        if (s && !/^\*\*MAJOR CONCEPT\*\*/.test(s)) {
          // skip — usually blank
        }
        i++;
        continue;
      }

      if (cur.phase === 'rationale') {
        // Continue until next QUESTION header (handled at loop top)
        cur.rationaleLines.push(raw);
        i++;
        continue;
      }
    } else {
      i++;
    }
  }
  if (cur) questions.push(finalize(cur));
  return questions;
}

function finalize(cur) {
  // Clean stem: drop leading/trailing blank lines, but keep internal structure
  let stem = cur.stemLines.join('\n').trim();
  // Determine type from stem ("Select all that apply") or option count
  const stemHasSATA = /select all that apply/i.test(stem);
  const isSATA = stemHasSATA || cur.options.length >= 5;
  const type = isSATA ? 'sata' : 'multiple-choice';

  // Clean options: trim each, drop empties
  const options = cur.options.map((o) => o.trim()).filter(Boolean);

  // Parse answer
  let correctAnswer;
  if (isSATA) {
    // Source: "A, B, C, E" — extract letters
    const letters = (cur.answerLine || '')
      .toUpperCase()
      .match(/[A-F]/g) || [];
    correctAnswer = letters;
  } else {
    // Source: "B. Neutropenic sepsis..." → first letter
    const m = (cur.answerLine || '').match(/^\s*([A-F])/);
    correctAnswer = m ? m[1] : '';
  }

  // Clean rationale: collapse runs of non-empty lines into single paragraphs
  // (source has a blank line after every sentence; we want one paragraph per
  // logical block, separated by a single blank line). Section headers like
  // "MAJOR CONCEPT", "CORRECT OPTIONS", "INCORRECT OPTIONS", "CLOSEST
  // DISTRACTOR", "NURSING EXAM KEYS REASONING" always start a new paragraph.
  const SECTION_RE = /^(MAJOR CONCEPT|CORRECT OPTION[S]?|INCORRECT OPTIONS?|CLOSEST DISTRACTOR|NURSING EXAM KEYS REASONING)\b/;
  const rawRat = cur.rationaleLines.map((l) => l.replace(/\*\*/g, ''));
  const paragraphs = [];
  let buf = [];
  const flush = () => {
    if (buf.length) {
      paragraphs.push(buf.join(' ').replace(/\s+/g, ' ').trim());
      buf = [];
    }
  };
  for (const l of rawRat) {
    const t = l.trim();
    if (SECTION_RE.test(t)) { flush(); paragraphs.push(t); continue; }
    if (t === '') { flush(); continue; }
    // Option-letter lines (e.g. "A. Obtain...") start a new paragraph
    if (/^[A-F]\.\s/.test(t) && buf.length) flush();
    buf.push(t);
  }
  flush();
  const rationale = paragraphs.join('\n\n').trimEnd();

  // Build a title-prefixed questionText consistent with prior batches:
  //   "<Topic tail>, <Difficulty hint>" — actually we just use the stem as-is
  // but prepend a short title line from the topic tail for discoverability.
  const topicTail = (cur.topic || '').split(',').slice(1).join(',').trim();
  const title = topicTail ? `${topicTail} — ${cur.cjStep}` : cur.cjStep;
  const questionText = `${title}\n\n${stem}`.trim();

  // Map subject category from topic prefix
  let category;
  if (cur.topicPrefix === 'Adult Health') category = 'Adult Health';
  else if (cur.topicPrefix === 'Safety and Infection Control') category = 'Adult Health';
  else if (cur.topicPrefix === 'Maternity') category = 'Maternal & Newborn Health';
  else if (cur.topicPrefix === 'Pediatrics') category = 'Pediatrics';
  else category = 'Adult Health'; // safe default

  return {
    series: cur.cjStep === 'Generate Solutions' ? 'GS' : (cur.cjStep === 'Prioritize Hypotheses' ? 'PH' : '?'),
    qNum: cur.qNum,
    cjStep: cur.cjStep,
    topic: cur.topic,
    clientNeed: cur.cjStep, // CJ step is the clientNeed (15-enum includes the 6 CJ skills)
    category,
    difficulty: cur.difficulty || 'hard',
    type,
    questionText,
    options,
    correctAnswer,
    rationale,
    clientNeedLine: cur.clientNeedLine,
  };
}

// ── Main ────────────────────────────────────────────────────
const text = fs.readFileSync(SRC, 'utf8');
const qs = parse(text);

// Summary table
console.log(`Parsed ${qs.length} questions.\n`);
console.log('#   | Series | Q#  | Type | clientNeed            | category     | diff   | opts | answer');
console.log('----|--------|-----|------|-----------------------|--------------|--------|-------|-------');
qs.forEach((q, idx) => {
  const ans = Array.isArray(q.correctAnswer) ? q.correctAnswer.join(',') : q.correctAnswer;
  console.log(
    String(idx + 1).padStart(3) +
    ' | ' + q.series.padEnd(6) +
    ' | ' + String(q.qNum).padStart(3) +
    ' | ' + (q.type === 'sata' ? 'SATA' : 'MC  ') +
    ' | ' + (q.clientNeed || '').padEnd(21) +
    ' | ' + (q.category || '').padEnd(12) +
    ' | ' + (q.difficulty || '').padEnd(6) +
    ' | ' + String(q.options.length).padStart(3) +
    ' | ' + ans
  );
});

// Sanity checks
const problems = [];
qs.forEach((q, idx) => {
  const tag = `Q${idx + 1} (${q.series} ${q.qNum})`;
  if (!q.cjStep) problems.push(`${tag}: missing cjStep`);
  if (!q.topic) problems.push(`${tag}: missing topic`);
  if (!q.options.length) problems.push(`${tag}: no options`);
  if (q.type === 'sata') {
    if (!Array.isArray(q.correctAnswer) || q.correctAnswer.length < 2) problems.push(`${tag}: SATA but answer="${q.correctAnswer}"`);
    if (q.options.length < 4) problems.push(`${tag}: SATA but only ${q.options.length} options`);
  } else {
    if (!q.correctAnswer || !/^[A-F]$/.test(q.correctAnswer)) problems.push(`${tag}: MC but answer="${q.correctAnswer}"`);
    if (q.options.length < 3) problems.push(`${tag}: MC but only ${q.options.length} options`);
  }
  if ((q.rationale || '').length < 100) problems.push(`${tag}: rationale too short (${(q.rationale||'').length}ch)`);
});

console.log('\n── Sanity ──');
if (problems.length === 0) {
  console.log('✓ All 45 questions parsed cleanly.');
} else {
  console.log(`✗ ${problems.length} problems:`);
  problems.forEach((p) => console.log('  ' + p));
}

// Persist for the inserter
fs.writeFileSync(OUT, JSON.stringify(qs, null, 2));
console.log(`\nWrote ${qs.length} parsed questions → ${OUT}`);
