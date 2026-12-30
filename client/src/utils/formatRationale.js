/**
 * formatRationale — restructures an existing rationale text into the standard
 * Nursing Exam Keys section format:
 *
 *   **MAJOR CONCEPT** → **CORRECT OPTION** → **INCORRECT OPTIONS** →
 *   **CLOSEST DISTRACTOR** → **NURSING EXAM KEYS REASONING**
 *
 * with option lines ("A. text", "b) text") converted to bold bullets.
 * Used by the "Format" button on the rationale toolbar.
 *
 * buildRationaleTemplate(questionContext) — inserts the standard skeleton,
 * prefilled with the question's REAL options and correct answer when available
 * (so the admin edits their own options instead of generic placeholder text).
 */

const SECTION_PATTERNS = [
  { key: 'major', heading: 'MAJOR CONCEPT', re: /^(?:major\s*concepts?|key\s*concepts?|overview)\s*[:\-–—]?\s*/i },
  { key: 'correct', heading: 'CORRECT OPTION', re: /^(?:correct(?:\s*(?:option|answer|choice)s?)?|answer)\s*[:\-–—]?\s*/i },
  {
    key: 'incorrect',
    heading: 'INCORRECT OPTIONS',
    re: /^(?:incorrect(?:\s*(?:options?|answers?|choices?))?|wrong\s*(?:options?|answers?|choices?)|why\s+(?:the\s+)?(?:other|remaining|incorrect|wrong)\s+(?:options?|answers?|choices?)(?:\s+are\s+wrong)?|other\s+options?|distractors?)\s*[:\-–—]?\s*/i,
  },
  { key: 'distractor', heading: 'CLOSEST DISTRACTOR', re: /^(?:closest\s*distractor|best\s*distractor|second\s*best|most\s*tempting)\s*[:\-–—]?\s*/i },
  {
    key: 'keys',
    heading: 'NURSING EXAM KEYS REASONING',
    re: /^(?:nursing\s*exam\s*keys?\s*(?:reasoning|rationale|insight|tips?)?|nekil\s*(?:reasoning|rationale|insight|tips?)?|nclex\s*keys?\s*(?:reasoning|rationale|insight|tips?)?|keys?\s*reasoning|test[-\s]?taking\s*(?:tips?|strategy)?|final\s*(?:rationale|thoughts?)|nclex\s*insight)\s*[:\-–—]?\s*/i,
  },
];

// A bare answer letter rest ("Correct Answer: C") — dropped, not body text
const BARE_LETTER = /^\(?\s*[A-Fa-f]\s*[.):,]?\s*$/;
// "A. text", "b) text", "(C) text"
const OPTION_LINE = /^\(?\s*([A-Fa-f])\s*[.):]\s*(.+)$/;

const normalizeOptionLine = (line, sectionKey) => {
  if (sectionKey !== 'correct' && sectionKey !== 'incorrect' && sectionKey !== 'distractor') return line;
  const m = line.match(OPTION_LINE);
  if (!m) return line;
  const letter = m[1].toUpperCase();
  let body = m[2].trim();
  // Clean duplicated letter prefixes from older rationales ("A. A) text" → "A. text")
  body = body.replace(new RegExp(`^${letter}\\s*[):]\\s*`), '');
  // Move a trailing em-dash explanation OUTSIDE the bold markers
  const parts = body.split(' — ');
  if (parts.length > 1) {
    const opt = parts[0].trim();
    const why = parts.slice(1).join(' — ').trim();
    return `- **${letter}. ${opt}** — ${why}`;
  }
  return `- **${letter}. ${body}**`;
};

/**
 * Restructure `raw` into the standard section format.
 * Returns the formatted string, or null when no standard section keyword was
 * detected (caller leaves the text untouched and informs the admin).
 */
function formatRationale(raw) {
  const text = String(raw || '');
  if (!text.trim()) return null;

  const sections = { major: [], correct: [], incorrect: [], distractor: [], keys: [] };
  let current = null;
  let foundAny = false; // did ANY standard section keyword appear?
  const orphan = [];

  for (const rawLine of text.replace(/\r\n/g, '\n').split('\n')) {
    let line = rawLine.trim();
    if (!line) {
      (current ? sections[current] : orphan).push('');
      continue;
    }
    // Strip existing markers so the structure is rebuilt cleanly
    line = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '').replace(/^[-•]\s+/, '').trim();
    if (!line) continue;

    // Section heading detection: keyword must START the line, and the line
    // must be heading-sized (not a full prose sentence)
    let matched = null;
    for (const def of SECTION_PATTERNS) {
      const m = line.match(def.re);
      if (!m) continue;
      const rest = line.slice(m[0].length).trim();
      // Bare keywords ("Correct", "Incorrect", "Answer") only head a section
      // when nothing meaningful follows — "Correct technique prevents..."
      // is prose, not a heading.
      const kw = m[0].replace(/[\s:\-–—]+$/, '').trim().toLowerCase();
      if (['correct', 'incorrect', 'answer', 'distractor', 'distractors'].includes(kw)
        && rest !== '' && !BARE_LETTER.test(rest)) continue;
      if (line.length <= 90 && rest.length <= 100) {
        matched = { def, rest };
        break;
      }
    }
    if (matched) {
      current = matched.def.key;
      foundAny = true;
      if (matched.rest && !BARE_LETTER.test(matched.rest)) {
        sections[current].push(normalizeOptionLine(matched.rest, current));
      }
      continue;
    }
    (current ? sections[current] : orphan).push(normalizeOptionLine(line, current || 'major'));
  }

  // Un-headed intro text becomes the MAJOR CONCEPT body
  if (orphan.some(l => l.trim())) {
    sections.major = [...orphan, ...sections.major];
  }

  const out = [];
  if (!foundAny) return null; // no standard sections detected → leave text untouched
  for (const { key, heading } of SECTION_PATTERNS) {
    const body = sections[key].join('\n').replace(/\n{3,}/g, '\n\n').trim();
    if (body) out.push(`**${heading}**\n\n${body}`);
  }
  return out.length ? out.join('\n\n') + '\n' : null;
}

const GENERIC_RATIONALE_TEMPLATE = [
  '**MAJOR CONCEPT**',
  '',
  'The key concept this question tests and why it matters...',
  '',
  '**CORRECT OPTION**',
  '- **A. correct option text** — why it is correct',
  '',
  '**INCORRECT OPTIONS**',
  '- **B. incorrect option text** — why it is wrong',
  '- **C. incorrect option text** — why it is wrong',
  '- **D. incorrect option text** — why it is wrong',
  '',
  '**CLOSEST DISTRACTOR**',
  'The wrong option that tempts students the most, and why it is still wrong...',
  '',
  '**NURSING EXAM KEYS REASONING**',
  'The Nursing Exam Keys test-taking insight for this question...',
].join('\n');

/**
 * Build the insertion template. When the question's options + correct answer
 * are available they are prefilled, so the skeleton contains the REAL options
 * and the admin only writes the "why" parts.
 *
 * questionContext: { options: string[], correctAnswer: 'C' | ['A','C'] | ... }
 */
function buildRationaleTemplate(questionContext) {
  const opts = (Array.isArray(questionContext?.options) ? questionContext.options : [])
    .map(o => String(o || '').trim())
    .filter(Boolean);
  if (opts.length === 0) return GENERIC_RATIONALE_TEMPLATE;

  const ca = questionContext.correctAnswer;
  const correctLetters = (Array.isArray(ca) ? ca : [ca]).map(x => String(x || '').trim().toUpperCase());
  const correctOpts = [];
  const incorrectOpts = [];
  opts.forEach((text, i) => {
    const letter = String.fromCharCode(65 + i);
    (correctLetters.includes(letter) ? correctOpts : incorrectOpts).push({ letter, text });
  });

  const lines = ['**MAJOR CONCEPT**', '', 'The key concept this question tests and why it matters...', '', '**CORRECT OPTION**'];
  (correctOpts.length ? correctOpts : [{ letter: 'A', text: 'correct option text' }])
    .forEach(o => lines.push(`- **${o.letter}. ${o.text}** — why it is correct`));
  lines.push('', '**INCORRECT OPTIONS**');
  (incorrectOpts.length ? incorrectOpts : [{ letter: 'B', text: 'incorrect option text' }])
    .forEach(o => lines.push(`- **${o.letter}. ${o.text}** — why it is wrong`));
  lines.push(
    '', '**CLOSEST DISTRACTOR**',
    'The wrong option that tempts students the most, and why it is still wrong...',
    '', '**NURSING EXAM KEYS REASONING**',
    'The Nursing Exam Keys test-taking insight for this question...',
  );
  return lines.join('\n');
}

export { formatRationale, buildRationaleTemplate, GENERIC_RATIONALE_TEMPLATE };
