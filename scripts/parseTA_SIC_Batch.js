/**
 * parseTA_SIC_Batch.js
 *
 * Parses scripts/_source_TA_SIC.txt into 40 NCLEX Question payloads:
 *   • Take Actions Q1–30 (30 multiple-choice)
 *   • Safety and Infection Control Q1–10 (10 multiple-choice)
 *
 * Same source format as the GS/PH batch (the parser logic is identical);
 * only the series detection and the category/clientNeed mapping differ:
 *
 *   Category line                       clientNeed                     category
 *   ─────────────────────────────────   ─────────────────────────────  ──────────────
 *   "Take Actions"                      "Take Actions"                 "Adult Health"
 *   "Safety and Infection Control"      "Safety and Infection Control" "Fundamentals"
 *
 * Rationale for SIC series mapping: the 10 SIC items cover general infection-
 * control PRINCIPLES (airborne/droplet/contact precautions, PPE, sharps safety,
 * sterile technique, restraints, falls, protective environment, medication
 * safety) rather than disease-specific adult-health scenarios. The existing
 * bank already files such content under category=Fundamentals when
 * clientNeed=Safety and Infection Control (33 of 71 such questions).
 *
 * Output: prints a summary table (dry-run) AND writes
 *   scripts/_parsed_ta_sic_batch.json  for the inserter to consume.
 */

const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '_source_TA_SIC.txt');
const OUT = path.resolve(__dirname, '_parsed_ta_sic_batch.json');

// Series config keyed by the "Category:" line value
const SERIES_RULES = {
  'Take Actions':                { series: 'TA',  clientNeed: 'Take Actions',                 category: 'Adult Health'  },
  'Safety and Infection Control':{ series: 'SIC', clientNeed: 'Safety and Infection Control', category: 'Fundamentals'  },
};

function parse(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const questions = [];
  let i = 0;
  let cur = null;

  const isQHeader = (l) => /^\*\*QUESTION\s+(\d+)\*\*/.test(l);
  const stripMd = (l) => l.replace(/\*\*/g, '');

  while (i < lines.length) {
    const raw = lines[i];

    if (isQHeader(raw)) {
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
        if (/^Category:\s*/.test(s))      cur.cjStep = s.replace(/^Category:\s*/, '').trim();
        else if (/^Topic:\s*/.test(s))   { cur.topic = s.replace(/^Topic:\s*/, '').trim(); cur.topicPrefix = cur.topic.split(',')[0].trim(); }
        else if (/^Client Need:\s*/.test(s)) cur.clientNeedLine = s.replace(/^Client Need:\s*/, '').trim();
        else if (/^Difficulty:\s*/.test(s)) { cur.difficulty = s.replace(/^Difficulty:\s*/, '').trim().toLowerCase(); cur.phase = 'stem'; }
        i++;
        continue;
      }

      if (cur.phase === 'stem') {
        if (/^[A-F]\.\s/.test(s)) { cur.phase = 'options'; /* fall through */ }
        else if (/^\*\*CORRECT ANSWERS?\*\*/.test(s)) { cur.phase = 'answer'; i++; continue; }
        else { cur.stemLines.push(raw); i++; continue; }
      }

      if (cur.phase === 'options') {
        if (/^\*\*CORRECT ANSWERS?\*\*/.test(s)) { cur.phase = 'answer'; i++; continue; }
        if (/^[A-F]\.\s/.test(s)) { cur.options.push(s); i++; continue; }
        i++; continue;
      }

      if (cur.phase === 'answer') {
        if (s && !cur.answerLine) { cur.answerLine = s; cur.phase = 'rationale-wait'; }
        i++; continue;
      }

      if (cur.phase === 'rationale-wait') {
        if (/^\*\*MAJOR CONCEPT\*\*/.test(s)) { cur.phase = 'rationale'; cur.rationaleLines.push(stripMd(s)); i++; continue; }
        i++; continue;
      }

      if (cur.phase === 'rationale') {
        cur.rationaleLines.push(raw);
        i++; continue;
      }
    } else {
      i++;
    }
  }
  if (cur) questions.push(finalize(cur));
  return questions;
}

function finalize(cur) {
  const stem = cur.stemLines.join('\n').trim();
  const stemHasSATA = /select all that apply/i.test(stem);
  const isSATA = stemHasSATA || cur.options.length >= 5;
  const type = isSATA ? 'sata' : 'multiple-choice';
  const options = cur.options.map((o) => o.trim()).filter(Boolean);

  let correctAnswer;
  if (isSATA) {
    correctAnswer = ((cur.answerLine || '').toUpperCase().match(/[A-F]/g)) || [];
  } else {
    const m = (cur.answerLine || '').match(/^\s*([A-F])/);
    correctAnswer = m ? m[1] : '';
  }

  // Rationale: collapse source's per-sentence blank lines into paragraph blocks
  const SECTION_RE = /^(MAJOR CONCEPT|CORRECT OPTION[S]?|INCORRECT OPTIONS?|CLOSEST DISTRACTOR|NURSING EXAM KEYS REASONING)\b/;
  const rawRat = cur.rationaleLines.map((l) => l.replace(/\*\*/g, ''));
  const paragraphs = [];
  let buf = [];
  const flush = () => { if (buf.length) { paragraphs.push(buf.join(' ').replace(/\s+/g, ' ').trim()); buf = []; } };
  for (const l of rawRat) {
    const t = l.trim();
    if (SECTION_RE.test(t)) { flush(); paragraphs.push(t); continue; }
    if (t === '') { flush(); continue; }
    if (/^[A-F]\.\s/.test(t) && buf.length) flush();
    buf.push(t);
  }
  flush();
  const rationale = paragraphs.join('\n\n').trimEnd();

  // Title prefix for discoverability
  const topicTail = (cur.topic || '').split(',').slice(1).join(',').trim();
  const title = topicTail ? `${topicTail} — ${cur.cjStep}` : cur.cjStep;
  const questionText = `${title}\n\n${stem}`.trim();

  // Series-aware mapping
  const rule = SERIES_RULES[cur.cjStep] || { series: '?', clientNeed: cur.cjStep, category: 'Adult Health' };

  return {
    series: rule.series,
    qNum: cur.qNum,
    cjStep: cur.cjStep,
    topic: cur.topic,
    clientNeed: rule.clientNeed,
    category: rule.category,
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

console.log(`Parsed ${qs.length} questions.\n`);
console.log('#   | Series | Q#  | Type | clientNeed                       | category     | diff   | opts | answer');
console.log('----|--------|-----|------|----------------------------------|--------------|--------|-------|-------');
qs.forEach((q, idx) => {
  const ans = Array.isArray(q.correctAnswer) ? q.correctAnswer.join(',') : q.correctAnswer;
  console.log(
    String(idx + 1).padStart(3) +
    ' | ' + q.series.padEnd(6) +
    ' | ' + String(q.qNum).padStart(3) +
    ' | ' + (q.type === 'sata' ? 'SATA' : 'MC  ') +
    ' | ' + (q.clientNeed || '').padEnd(32) +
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
  } else {
    if (!q.correctAnswer || !/^[A-F]$/.test(q.correctAnswer)) problems.push(`${tag}: MC but answer="${q.correctAnswer}"`);
    if (q.options.length < 3) problems.push(`${tag}: MC but only ${q.options.length} options`);
  }
  if ((q.rationale || '').length < 100) problems.push(`${tag}: rationale too short (${(q.rationale||'').length}ch)`);
});

console.log('\n── Sanity ──');
if (problems.length === 0) console.log('✓ All questions parsed cleanly.');
else { console.log(`✗ ${problems.length} problems:`); problems.forEach((p) => console.log('  ' + p)); }

fs.writeFileSync(OUT, JSON.stringify(qs, null, 2));
console.log(`\nWrote ${qs.length} parsed questions → ${OUT}`);
