/**
 * parseEO_AC_Batch.js
 *
 * Parses scripts/_source_EO_AC.txt into 20 NCLEX Question payloads:
 *   • Evaluate Outcomes Q21–Q30 (10 multiple-choice)
 *   • Analyze Cues Q1–Q10 (10 multiple-choice)
 *
 * Same source format as the GS/PH/TA/SIC batches. The only difference from
 * the TA/SIC parser: here the `category` is derived from the TOPIC PREFIX
 * (the comma-separated first field of the "Topic:" line) rather than fixed
 * per series, because EO/AC questions rotate across adult health, pediatrics,
 * maternity, pharmacology, and mental health.
 *
 * Mapping (confirmed against the existing bank — see GS/PH batches):
 *   clientNeed  = the CJ step name ("Evaluate Outcomes" | "Analyze Cues")
 *   category    = topic-prefix → bank category enum:
 *                   "Adult Health"  → "Adult Health"
 *                   "Maternity"      → "Maternal & Newborn Health"
 *                   "Pediatrics"     → "Pediatrics"
 *                   "Pharmacology"   → "Pharmacology"
 *                   "Mental Health"  → "Mental Health"
 *   questionText = "<TopicSuffix> — <CJStep>\n\n<stem>"  (matches GS/PH format)
 *
 * Output: prints a summary table (dry-run) AND writes
 *   scripts/_parsed_eo_ac_batch.json  for the inserter to consume.
 */

const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '_source_EO_AC.txt');
const OUT = path.resolve(__dirname, '_parsed_eo_ac_batch.json');

const SERIES_RULES = {
  'Evaluate Outcomes': { series: 'EO', clientNeed: 'Evaluate Outcomes' },
  'Analyze Cues':      { series: 'AC', clientNeed: 'Analyze Cues' },
};

const TOPIC_PREFIX_TO_CATEGORY = {
  'Adult Health':  'Adult Health',
  'Maternity':     'Maternal & Newborn Health',
  'Pediatrics':    'Pediatrics',
  'Pharmacology':  'Pharmacology',
  'Mental Health': 'Mental Health',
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

  // questionText: "TopicSuffix — CJStep\n\nStem"  (matches GS/PH format)
  const topicTail = (cur.topic || '').split(',').slice(1).join(',').trim();
  const title = topicTail ? `${topicTail} — ${cur.cjStep}` : cur.cjStep;
  const questionText = `${title}\n\n${stem}`.trim();

  const rule = SERIES_RULES[cur.cjStep] || { series: '?', clientNeed: cur.cjStep };
  const category = TOPIC_PREFIX_TO_CATEGORY[cur.topicPrefix] || 'Adult Health';

  return {
    series: rule.series,
    qNum: cur.qNum,
    cjStep: cur.cjStep,
    topic: cur.topic,
    topicPrefix: cur.topicPrefix,
    clientNeed: rule.clientNeed,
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

console.log(`Parsed ${qs.length} questions.\n`);
console.log('#   | Series | Q#  | Type | topicPrefix   | clientNeed          | category                    | diff   | opts | answer');
console.log('----|--------|-----|------|---------------|---------------------|-----------------------------|--------|-------|-------');
qs.forEach((q, idx) => {
  const ans = Array.isArray(q.correctAnswer) ? q.correctAnswer.join(',') : q.correctAnswer;
  console.log(
    String(idx + 1).padStart(3) +
    ' | ' + q.series.padEnd(6) +
    ' | ' + String(q.qNum).padStart(3) +
    ' | ' + (q.type === 'sata' ? 'SATA' : 'MC  ') +
    ' | ' + (q.topicPrefix || '').padEnd(13) +
    ' | ' + (q.clientNeed || '').padEnd(19) +
    ' | ' + (q.category || '').padEnd(27) +
    ' | ' + (q.difficulty || '').padEnd(6) +
    ' | ' + String(q.options.length).padStart(3) +
    ' | ' + ans
  );
});

const problems = [];
qs.forEach((q, idx) => {
  const tag = `Q${idx + 1} (${q.series} ${q.qNum})`;
  if (!q.cjStep) problems.push(`${tag}: missing cjStep`);
  if (!q.topic) problems.push(`${tag}: missing topic`);
  if (!q.topicPrefix) problems.push(`${tag}: missing topicPrefix`);
  if (!TOPIC_PREFIX_TO_CATEGORY[q.topicPrefix]) problems.push(`${tag}: unknown topicPrefix "${q.topicPrefix}"`);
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
