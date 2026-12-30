// Task 28: Import Q561-577 — NGN EXTENSION (Recognize Cues)
// Types: NGN STANDALONE: MULTIPLE RESPONSE → sata, STANDALONE → multiple-choice
//        (+ future-proof CLOZE / MATRIX / BOW-TIE / HIGHLIGHT support)
// Template: recognize_cues_import_q501_560.js + all prior lessons:
//   full-stem dedupe (internal + ^-anchored DB regex), artifact tails stripped,
//   header-style rationale sections, colon/header answer formats.
// Usage: node recognize_cues_import_q561_577.js          (dry-run)
//        node recognize_cues_import_q561_577.js --apply
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';
const APPLY = process.argv.includes('--apply');
const UPLOADED_BY = '6a637d044a78a94a3e73aeb0'; // Layo
const FILES = [
  '/home/z/my-project/upload/Pasted Content_1789550785850.txt', // 561-577
];
const SNAPSHOT = '/home/z/my-project/download/rn_recognize_cues_q561_577_import_snapshot.json';

const CATEGORY_MAP = {
  'Maternity': 'Maternal & Newborn Health',
  'Newborn': 'Maternal & Newborn Health',
  'Med-Surg': 'Adult Health',
  // Q566-571 use ECG spelling; client SUBJECT_CATEGORIES canonical is EKG/Cardiac Monitoring
  'ECG/Cardiac Monitoring': 'EKG/Cardiac Monitoring',
};
const KNOWN_CATEGORIES = new Set([
  'Adult Health', 'Critical Care', 'EKG/Cardiac Monitoring', 'Emergency Nursing', 'Fundamentals',
  'Health Promotion & Maintenance', 'Lab Values & Diagnostics',
  'Leadership & Management', 'Maternal & Newborn Health', 'Mental Health',
  'Pediatrics', 'Pharmacology',
]);

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── artifact stripping ────────────────────────────────────────────────
function stripArtifacts(text) {
  let t = String(text || '');
  // chat tails → truncate to EOF
  t = t.replace(/\nEND OF SET[\s\S]*$/i, '');
  t = t.replace(/\nEND OF QUESTIONS[\s\S]*$/i, '');
  t = t.replace(/\nEND OF BATCH[\s\S]*$/i, '');
  t = t.replace(/\nNext set:[\s\S]*$/i, '');
  t = t.replace(/\nNext in sequence[\s\S]*$/i, '');
  // stray chat lines
  t = t.replace(/^Worked for .*$/gm, '');
  t = t.replace(/^Bank integrity note:.*$/gm, '');
  return t;
}

// ── block splitting ───────────────────────────────────────────────────
function splitBlocks(text) {
  const out = [];
  const parts = text.split(/^QUESTION (\d+) — (.+)$/gm);
  for (let i = 1; i + 2 < parts.length + 1; i += 3) {
    const num = parseInt(parts[i], 10);
    const typeMarker = norm(parts[i + 1]);
    const body = parts[i + 2] || '';
    if (!Number.isFinite(num)) continue;
    out.push({ num, typeMarker, body });
  }
  return out;
}

// ── section splitting (plain-header format) ───────────────────────────
const SECTION_HEADERS = ['CORRECT ANSWER', 'MAJOR CONCEPT', 'CORRECT OPTION', 'CORRECT OPTIONS',
  'INCORRECT OPTIONS', 'CLOSEST DISTRACTOR', 'NURSING EXAM KEYS REASONING'];
const HEADER_RE = new RegExp('^(' + SECTION_HEADERS.map(escRe).join('|') + ')$');

function splitSections(body) {
  // returns { meta: [], sections: { NAME: [lines] } } — meta = lines before first header
  const lines = body.split('\n');
  const meta = [];
  const sections = {};
  let mode = 'meta';
  for (const raw of lines) {
    const line = raw.trim();
    if (/^-{3,}$/.test(line)) continue; // block separator artifact
    if (HEADER_RE.test(line)) { mode = line; sections[mode] = []; continue; }
    (mode === 'meta' ? meta : sections[mode]).push(raw);
  }
  return { meta, sections };
}

function parseMeta(metaLines) {
  const get = (k) => {
    const l = metaLines.find((x) => new RegExp('^' + k + ':', 'i').test(x.trim()));
    return l ? norm(l.split(':').slice(1).join(':')) : '';
  };
  return {
    category: get('Category'),
    topic: get('Topic'),
    clientNeed: get('Client Need'),
    difficulty: get('Difficulty').toLowerCase(),
  };
}

// ── bullet formatting for rationale sections ──────────────────────────
const BULLET_RE = /^(?:(?:[A-F])\.\s+)?(.+?)\s+[—–]\s+(.*)$/; // [lead] — expl (optional letter kept in lead)
const LETTER_ONLY_RE = /^([A-F])\.\s+(.+)$/;

function bulletize(lines) {
  // returns markdown: "- **lead** — expl" blocks; prose fallback = single paragraph
  const bullets = [];
  let cur = null;
  let sawBullet = false;
  for (const raw of lines) {
    const line = norm(raw);
    if (!line) { cur = null; continue; }
    const m = line.match(BULLET_RE);
    const lm = !m && line.match(LETTER_ONLY_RE);
    const isBulletStart = (m && m[1].length <= 95) || lm;
    if (isBulletStart) {
      sawBullet = true;
      cur = { lead: lm ? `${lm[1]}. ${lm[2]}` : m[1], expl: lm ? '' : (m[2] || '') };
      bullets.push(cur);
    } else if (cur) {
      cur.expl = (cur.expl ? cur.expl + ' ' : '') + line;
    } else {
      // prose before any bullet — keep as its own pseudo-bullet without bold lead
      bullets.push({ lead: '', expl: line });
      sawBullet = false;
    }
  }
  if (!bullets.length) return '';
  if (!bullets.some((b) => b.lead)) return bullets.map((b) => b.expl).join(' '); // pure prose
  return bullets.map((b) => (b.lead ? `- **${b.lead}**${b.expl ? ' — ' + b.expl : ''}` : b.expl)).join('\n\n');
}

function proseize(lines) {
  return norm(lines.join(' '));
}

function buildRationale(sections) {
  const parts = [];
  const push = (header, content) => { if (content) parts.push(`**${header}**\n\n${content}`); };
  if (sections['MAJOR CONCEPT']) push('MAJOR CONCEPT', proseize(sections['MAJOR CONCEPT']));
  const co = sections['CORRECT OPTION'] || sections['CORRECT OPTIONS'];
  if (co) push(sections['CORRECT OPTION'] ? 'CORRECT OPTION' : 'CORRECT OPTIONS', bulletize(co));
  if (sections['INCORRECT OPTIONS']) push('INCORRECT OPTIONS', bulletize(sections['INCORRECT OPTIONS']));
  if (sections['CLOSEST DISTRACTOR']) push('CLOSEST DISTRACTOR', bulletize(sections['CLOSEST DISTRACTOR']));
  if (sections['NURSING EXAM KEYS REASONING']) push('NURSING EXAM KEYS REASONING', proseize(sections['NURSING EXAM KEYS REASONING']));
  return parts.join('\n\n');
}

function bulletLeads(lines) {
  // extract distractor leads ("Text — explanation" / "A. Text — explanation") in order
  const leads = [];
  for (const raw of lines) {
    const line = norm(raw);
    if (!line) continue;
    const m = line.match(BULLET_RE);
    if (m && m[1].length <= 95) leads.push(norm(m[1]).replace(/^[A-F]\.\s+/, ''));
  }
  return leads;
}

// ── stem/option helpers ───────────────────────────────────────────────
function splitStemOptions(stemLines) {
  // options start at first "A. " line; stem = lines before it; continuation lines append to last option
  const stem = [];
  const options = [];
  let cur = null;
  let started = false;
  for (const raw of stemLines) {
    const line = raw.trim();
    const m = line.match(/^([A-F])\.\s+(.*)$/);
    if (m && !/\.\d/.test(line.slice(0, 4))) {
      started = true;
      if (cur) options.push(cur);
      cur = { letter: m[1], text: norm(m[2]) };
      continue;
    }
    if (!line) continue;
    if (!started) stem.push(line);
    else if (cur) cur.text += ' ' + norm(line);
  }
  if (cur) options.push(cur);
  return { stem: norm(stem.join(' ')), options };
}

function parseAnswerLines(sectionLines) {
  return sectionLines.map((s) => norm(s)).filter(Boolean);
}

function lettersInRange(letters, nOptions) {
  return letters.every((L) => L >= 'A' && L.charCodeAt(0) < 65 + nOptions);
}

// ── type parsers ──────────────────────────────────────────────────────
function parseQuestion(b, warnings) {
  const { meta, sections } = splitSections(b.body);
  const m = parseMeta(meta);
  const q = {
    num: b.num, typeMarker: b.typeMarker, meta: m,
    category: CATEGORY_MAP[m.category] || m.category,
    difficulty: ['easy', 'medium', 'hard'].includes(m.difficulty) ? m.difficulty : 'medium',
    warnings: [],
  };
  if (!KNOWN_CATEGORIES.has(q.category)) q.warnings.push(`unknown category "${q.category}"`);
  if (!sections['CORRECT ANSWER']) { q.warnings.push('no CORRECT ANSWER section'); }
  if (!sections['MAJOR CONCEPT']) q.warnings.push('no MAJOR CONCEPT section');

  const type = b.typeMarker;
  const stemRegion = () => {
    // lines before first section header were captured in `meta` after meta key:values? No —
    // splitSections puts everything before first header into meta. Meta key:lines are first 4;
    // stem = meta lines after the Difficulty: line (and any blank/topic lines).
    const idx = meta.findIndex((l) => /^Difficulty:/i.test(l));
    return meta.slice(idx + 1).map((l) => l.trim()).filter((l) => l && !/^-{3,}$/.test(l));
  };

  if (/^STANDALONE$/.test(type)) {
    q.type = 'multiple-choice';
    const { stem, options } = splitStemOptions(stemRegion());
    q.questionText = stem;
    q.options = options.map((o) => o.text);
    const ansLines = parseAnswerLines(sections['CORRECT ANSWER'] || []);
    const am = (ansLines[0] || '').match(/^([A-F])\b/);
    if (!am) { q.warnings.push('cannot parse MC answer: ' + JSON.stringify(ansLines[0])); q.correctAnswer = ''; }
    else q.correctAnswer = am[1];
    if (!lettersInRange([q.correctAnswer].filter(Boolean), q.options.length) && q.correctAnswer) {
      q.warnings.push('MC answer out of range');
    }
  } else if (/MULTIPLE RESPONSE/i.test(type)) {
    q.type = 'sata';
    const { stem, options } = splitStemOptions(stemRegion());
    q.questionText = stem;
    q.options = options.map((o) => o.text);
    const ansLines = parseAnswerLines(sections['CORRECT ANSWER'] || []);
    const joined = ansLines.join(' ');
    const letters = (joined.match(/\b[A-F]\b/g) || []);
    if (!letters.length) q.warnings.push('cannot parse SATA answer');
    else if (!lettersInRange(letters, q.options.length)) q.warnings.push('SATA answer out of range: ' + letters.join(','));
    if (letters.length && letters.length < 2) q.warnings.push('SATA with <2 correct? letters=' + letters.join(','));
    q.correctAnswer = letters;
  } else if (/CLOZE DROP-DOWN/i.test(type)) {
    q.type = 'cloze-dropdown';
    const region = stemRegion();
    const instr = region.filter((l) => /^Complete the statement/i.test(l));
    const tmplLines = region.filter((l) => /\[[^\]]+\]/.test(l));
    q.questionText = norm(instr.join(' ')) || 'Complete the statement.';
    if (!tmplLines.length) q.warnings.push('no bracketed template lines');
    let bi = 0;
    q.clozeTemplate = tmplLines.map((l) => norm(l).replace(/\[[^\]]+\]/g, () => `{{blank${++bi}}}`)).join(' ');
    const nBlanks = bi;
    const corrects = parseAnswerLines(sections['CORRECT ANSWER'] || []);
    if (corrects.length !== nBlanks) {
      q.warnings.push(`cloze blanks=${nBlanks} but CORRECT ANSWER lines=${corrects.length}`);
    }
    const leads = bulletLeads(sections['INCORRECT OPTIONS'] || []);
    // chunk distractors in order: 2 per blank when available, else balanced
    const per = [];
    {
      let li = 0;
      const base = Math.min(2, Math.floor(leads.length / Math.max(nBlanks, 1)));
      for (let i = 0; i < nBlanks; i++) {
        const take = Math.max(base, 1);
        per.push(leads.slice(li, li + take));
        li += take;
      }
      if (li < leads.length) per[per.length - 1] = per[per.length - 1].concat(leads.slice(li));
    }
    q.clozeBlanks = [];
    const ca = {};
    for (let i = 0; i < nBlanks; i++) {
      const correct = norm(corrects[i] || '');
      const ds = per[i] || [];
      // pool: rotate correct position by blank index (deterministic, avoids always-same spot)
      const pos = i % (ds.length + 1);
      const pool = ds.slice();
      pool.splice(pos, 0, correct);
      const key = `blank${i + 1}`;
      q.clozeBlanks.push({ key, options: pool, correctAnswer: correct });
      ca[key] = correct;
    }
    q.correctAnswer = ca;
    q._poolReport = q.clozeBlanks.map((b2) => `${b2.key}:${b2.options.length}opts`).join(' ');
  } else if (/^MATRIX$/.test(type)) {
    q.type = 'matrix';
    const region = stemRegion();
    const instrIdx = region.findIndex((l) => /^For each\b/i.test(l));
    if (instrIdx === -1) q.warnings.push('no "For each ..." instruction line');
    const stemLines = instrIdx === -1 ? region : region.slice(0, instrIdx);
    const instr = instrIdx === -1 ? '' : region[instrIdx];
    const tableLines = (instrIdx === -1 ? region : region.slice(instrIdx + 1)).filter((l) => l.includes('|'));
    // header = first table line whose first cell is "Finding"
    let headerFound = false;
    const rows = [];
    for (const l of tableLines) {
      const cells = l.split('|').map((c) => c.trim());
      if (!headerFound && /^Finding$/i.test(cells[0])) {
        q.matrixColumns = cells.slice(1).filter(Boolean);
        headerFound = true;
        continue;
      }
      const rm = cells[0].match(/^([A-F])\.\s*(.+)$/);
      if (!rm) { if (cells.join('').length) q.warnings.push('unparsed matrix line: ' + l.slice(0, 60)); continue; }
      const rowText = norm(rm[2]);
      const marks = cells.slice(1).map((c) => /X/i.test(c));
      const correct = marks.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      // >=1 mark is valid — NGN matrices allow a finding consistent with BOTH columns
      if (correct.length === 0) q.warnings.push(`matrix row "${rowText.slice(0, 40)}" has no marks`);
      rows.push({ rowText, columns: [], correctColumns: correct });
    }
    if (!headerFound) q.warnings.push('no matrix header row (Finding|Col|Col)');
    q.matrixRows = rows;
    q.correctAnswer = [];
    q.questionText = norm(stemLines.concat([instr]).join(' '));
    if (q.matrixColumns && q.matrixColumns.length !== 2) q.warnings.push(`matrix columns=${q.matrixColumns.length} (expected 2)`);
  } else if (/BOW-TIE/i.test(type)) {
    q.type = 'bowtie';
    const region = stemRegion();
    // stem = lines until "Complete the bow-tie" instruction (inclusive), before Potential Conditions
    const condIdx = region.findIndex((l) => /^Potential Conditions?\s*$/i.test(l));
    const findIdx = region.findIndex((l) => /^Supporting Findings?\s*$/i.test(l));
    if (condIdx === -1 || findIdx === -1) { q.warnings.push('bowtie sections not found'); }
    const stemLines = region.slice(0, Math.min(condIdx === -1 ? region.length : condIdx, region.length));
    q.questionText = norm(stemLines.join(' '));
    const listAfter = (start, end) => {
      const seg = region.slice(start + 1, end === -1 ? region.length : end);
      return seg.map((l) => { const mm = l.match(/^([A-F])\.\s+(.*)$/); return mm ? norm(mm[2]) : ''; }).filter(Boolean);
    };
    q.bowtieCondition = condIdx >= 0 ? listAfter(condIdx, findIdx) : [];
    q.bowtieParameters = findIdx >= 0 ? listAfter(findIdx, -1) : [];
    q.bowtieActions = [];
    const ansLines = parseAnswerLines(sections['CORRECT ANSWER'] || []);
    const condLine = ansLines.find((l) => /^Condition:/i.test(l));
    const findLine = ansLines.find((l) => /^Supporting Findings?:/i.test(l));
    const pickCond = condLine ? norm(condLine.replace(/^Condition:/i, '')).replace(/^[A-F]\.\s+/, '') : '';
    const pickFinds = findLine ? (findLine.replace(/^Supporting Findings?:/i, '').match(/\b[A-F]\b/g) || []) : [];
    const condLetter = condLine ? (condLine.match(/^Condition:\s*([A-F])\b/i) || [])[1] : null;
    const condition = condLetter && q.bowtieCondition[condLetter.charCodeAt(0) - 65] ? q.bowtieCondition[condLetter.charCodeAt(0) - 65] : pickCond;
    const params = pickFinds.map((L) => q.bowtieParameters[L.charCodeAt(0) - 65]).filter(Boolean);
    q.correctAnswer = {
      condition,
      actionLeft: '', actionRight: '',
      parameterLeft: params[0] || '', parameterRight: params[1] || '',
    };
    if (!condition) q.warnings.push('bowtie condition empty');
    if (params.length !== 2) q.warnings.push(`bowtie supporting findings=${params.length} (expected 2)`);
  } else if (/HIGHLIGHT/i.test(type)) {
    q.type = 'highlight';
    const region = stemRegion();
    q.questionText = norm(region.join(' '));
    const ansLines = parseAnswerLines(sections['CORRECT ANSWER'] || []);
    const hlIdx = ansLines.findIndex((l) => /^Highlight:?$/i.test(l));
    const phrases = (hlIdx === -1 ? ansLines : ansLines.slice(hlIdx + 1)).filter((l) => !/^Highlight:?$/i.test(l));
    q.correctAnswer = phrases.join('|');
    q.options = [];
    if (!phrases.length) q.warnings.push('no highlight phrases');
  } else {
    q.type = null;
    q.warnings.push('UNHANDLED type marker: ' + type);
    return q;
  }

  q.rationale = buildRationale(sections);
  if (!q.rationale || q.rationale.length < 80) q.warnings.push('rationale suspiciously short');
  if (/\bEND OF\b|\bNext set:/i.test(q.rationale + q.questionText)) q.warnings.push('artifact text leaked');
  if (/---\s*$/.test(q.rationale)) q.warnings.push('trailing --- in rationale');
  return q;
}

// ── main ──────────────────────────────────────────────────────────────
async function main() {
  // load + strip + split
  const allBlocks = [];
  for (const f of FILES) {
    const raw = fs.readFileSync(f, 'utf8');
    const cleaned = stripArtifacts(raw);
    allBlocks.push(...splitBlocks(cleaned));
  }
  console.log('Parsed blocks:', allBlocks.length);
  const nums = allBlocks.map((b) => b.num).sort((a, b2) => a - b2);
  const expected = Array.from({ length: allBlocks.length }, (_, i) => 561 + i);
  const missing = expected.filter((n) => !nums.includes(n));
  const dups = nums.filter((n, i) => nums.indexOf(n) !== i);
  if (missing.length) console.log('MISSING NUMBERS:', missing.join(', '));
  if (dups.length) console.log('DUPLICATE NUMBERS:', dups.join(', '));
  if (!missing.length && !dups.length && nums[0] === 561 && nums[nums.length - 1] === 561 + allBlocks.length - 1) {
    console.log('Number range complete:', nums[0], '-', nums[nums.length - 1]);
  }

  const warnings0 = [];
  const questions = allBlocks.map((b) => {
    const q = parseQuestion(b, warnings0);
    return q;
  });

  // dry-run report
  const typeCounts = {};
  questions.forEach((q) => { typeCounts[q.type || 'UNHANDLED'] = (typeCounts[q.type || 'UNHANDLED'] || 0) + 1; });
  console.log('\nType counts:', JSON.stringify(typeCounts));
  const catCounts = {};
  questions.forEach((q) => { catCounts[q.category] = (catCounts[q.category] || 0) + 1; });
  console.log('Category counts:', JSON.stringify(catCounts));
  const diffCounts = {};
  questions.forEach((q) => { diffCounts[q.difficulty] = (diffCounts[q.difficulty] || 0) + 1; });
  console.log('Difficulty counts:', JSON.stringify(diffCounts));

  console.log('\nPer-question:');
  for (const q of questions) {
    const shape = q.type === 'multiple-choice' || q.type === 'sata'
      ? `${q.options.length}opts ans=${Array.isArray(q.correctAnswer) ? q.correctAnswer.join('') : q.correctAnswer}`
      : q.type === 'cloze-dropdown' ? `blanks=${q.clozeBlanks.length} [${q._poolReport}]`
      : q.type === 'matrix' ? `rows=${q.matrixRows.length} cols=${JSON.stringify(q.matrixColumns)}`
      : q.type === 'bowtie' ? `cond=${q.bowtieCondition.length} find=${q.bowtieParameters.length}`
      : q.type === 'highlight' ? `phrases=${String(q.correctAnswer).split('|').length}`
      : '';
    const w = q.warnings.length ? ' ⚠ ' + q.warnings.join(' | ') : '';
    console.log(`  Q${q.num} [${q.type}] ${q.category}/${q.difficulty} — ${shape}${w}`);
  }

  if (process.argv.includes('--dump')) {
    for (const n of [561, 562, 563, 576]) {
      const q = questions.find((x) => x.num === n);
      console.log('\n================ Q' + n, '[' + q.type + '] ================');
      console.log('questionText:', q.questionText);
      if (q.clozeTemplate) console.log('clozeTemplate:', q.clozeTemplate);
      if (q.clozeBlanks) console.log('clozeBlanks:', JSON.stringify(q.clozeBlanks, null, 1));
      if (q.matrixRows) { console.log('matrixColumns:', JSON.stringify(q.matrixColumns)); console.log('matrixRows:', JSON.stringify(q.matrixRows, null, 1)); }
      if (q.options) console.log('options:', JSON.stringify(q.options, null, 1));
      console.log('correctAnswer:', JSON.stringify(q.correctAnswer));
      console.log('rationale:\n' + q.rationale);
    }
    return;
  }

  const bad = questions.filter((q) => q.warnings.length);
  console.log(`\nQuestions with warnings: ${bad.length}/${questions.length}`);

  // artifact-leak bank check across all built docs
  const leak = questions.filter((q) => /END OF SET|Next set:|END OF QUESTIONS|END OF BATCH|Bank integrity note/.test((q.rationale || '') + (q.questionText || '')));
  console.log('Artifact leakage:', leak.length ? leak.map((q) => q.num).join(',') : 'none');
  const trail = questions.filter((q) => /(-{3,})\s*$/.test(q.rationale || ''));
  console.log('Trailing --- in rationale:', trail.length ? trail.map((q) => q.num).join(',') : 'none');

  if (!APPLY) {
    console.log('\nDRY-RUN ONLY (re-run with --apply to insert)');
    return;
  }
  if (bad.length || missing.length || dups.length) {
    console.log('\nRefusing to apply: warnings/gaps present. Fix first.');
    process.exit(1);
  }

  // ── DB: content dedupe (internal + anchored) — per-type keys ──
  // cloze questions share questionText ("Complete the statement.") — key them on clozeTemplate
  const contentKey = (q) => {
    if (q.type === 'cloze-dropdown') return 'cloze|' + norm(q.clozeTemplate).toLowerCase();
    if (q.type === 'matrix') return 'matrix|' + norm(q.questionText).toLowerCase() + '|' + norm((q.matrixRows || []).map((r) => r.rowText).join('~')).toLowerCase();
    return norm(q.type + '|' + q.questionText).toLowerCase();
  };
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');
  const seen = new Set();
  const toInsert = [];
  for (const q of questions) {
    const key = contentKey(q);
    if (seen.has(key)) { console.log(`internal dup: Q${q.num} skipped`); continue; }
    seen.add(key);
    const guard = q.type === 'cloze-dropdown'
      ? { clozeTemplate: new RegExp('^' + escRe(norm(q.clozeTemplate)) + '$', 'i') }
      : { questionText: new RegExp('^' + escRe(norm(q.questionText)) + '$', 'i') };
    const n = await Q.countDocuments(guard);
    if (n > 0) { console.log(`DB dup: Q${q.num} skipped (existing doc)`); continue; }
    toInsert.push(q);
  }
  console.log(`\nTo insert: ${toInsert.length}/${questions.length}`);

  const now = new Date();
  const docs = toInsert.map((q) => {
    const d = {
      type: q.type,
      programType: 'NCLEX-RN',
      category: q.category,
      clientNeed: q.meta.clientNeed || 'Recognize Cues',
      isNextGen: true,
      difficulty: q.difficulty,
      questionText: q.questionText,
      options: q.options || [],
      correctAnswer: q.correctAnswer,
      rationale: q.rationale,
      isDraft: false,
      uploadedBy: UPLOADED_BY,
      timesUsed: 0, correctAttempts: 0, incorrectAttempts: 0, // raw insertMany bypasses schema defaults
      createdAt: now,
      updatedAt: now,
    };
    if (q.type === 'matrix') { d.matrixRows = q.matrixRows; d.matrixColumns = q.matrixColumns; }
    if (q.type === 'cloze-dropdown') { d.clozeTemplate = q.clozeTemplate; d.clozeBlanks = q.clozeBlanks; }
    if (q.type === 'bowtie') { d.bowtieCondition = q.bowtieCondition; d.bowtieActions = q.bowtieActions; d.bowtieParameters = q.bowtieParameters; }
    return d;
  });

  const res = await Q.insertMany(docs);
  const insertedCount = res.insertedCount != null ? res.insertedCount : docs.length;
  console.log('Inserted:', insertedCount);

  // Snapshot: read back ALL 60 docs (covers any previously-inserted docs from a
  // crashed earlier apply of this script) keyed per type.
  const allIds = [];
  const allStems = [];
  for (const q of questions) {
    const guard = q.type === 'cloze-dropdown'
      ? { clozeTemplate: new RegExp('^' + escRe(norm(q.clozeTemplate)) + '$', 'i'), isDraft: false }
      : { questionText: new RegExp('^' + escRe(norm(q.questionText)) + '$', 'i'), isDraft: false };
    const doc = await Q.findOne(guard, { projection: { _id: 1, questionText: 1 } });
    if (doc) { allIds.push(String(doc._id)); allStems.push(doc.questionText); }
  }
  fs.writeFileSync(SNAPSHOT, JSON.stringify({
    note: 'Task 28 import snapshot Q561-577 (Recognize Cues, NGN Extension)',
    appliedAt: new Date().toISOString(),
    insertedIds: allIds,
    stems: allStems,
  }, null, 2));
  console.log('Snapshot:', SNAPSHOT, '| ids captured:', allIds.length);

  // quick post-counts
  const total = await Q.countDocuments({});
  const series = await Q.countDocuments({ clientNeed: 'Recognize Cues' });
  console.log(`\nDB totals: ${total} docs | Recognize Cues series: ${series}`);
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
