/**
 * simulateHighlightEligibility.js
 * Replays the HighlightQuestionBox eligibility logic against a real
 * standalone highlight question so we can SEE exactly which sentences
 * become selectable (dashed) and which become static.
 *
 * Reproduces the exact code from client/src/components/HighlightQuestionBox.jsx.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

// ── Mirror of HighlightQuestionBox logic ───────────────────────────────
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

const splitSegments = (text) => {
  const out = [];
  const raw = String(text || '');
  const re = /(?:[^.!?\n]|\.(?=\d))+((?!\.\d)[.!?…])+["')\]]*|\n+|(?:[^.!?\n]|\.(?=\d))+(?=\n|$)/g;
  let last = 0;
  let m;
  while ((m = re.exec(raw)) !== null) {
    if (m.index > last) out.push({ type: 'gap', text: raw.slice(last, m.index) });
    const seg = m[0];
    if (/^\n+$/.test(seg)) {
      out.push({ type: 'gap', text: seg });
    } else if (seg.trim()) {
      out.push({ type: 'sentence', text: seg });
    } else {
      out.push({ type: 'gap', text: seg });
    }
    last = m.index + seg.length;
    if (re.lastIndex === m.index) re.lastIndex++;
  }
  if (last < raw.length) out.push({ type: 'gap', text: raw.slice(last) });
  return out;
};

const computeEligibility = (text, correctAnswer) => {
  const rawPhrases = Array.isArray(correctAnswer)
    ? correctAnswer
    : String(correctAnswer || '').split('|');
  const phrases = rawPhrases.map(norm).filter(Boolean).map((p) => p.toLowerCase());

  const blocks = String(text || '').split(/\n{2,}/).map((part) => splitSegments(part));

  const anchorBlocks = new Set();
  const anchorMatrix = blocks.map((block) =>
    block.map((seg) => {
      if (seg.type !== 'sentence') return false;
      const t = norm(seg.text).toLowerCase();
      if (!t) return false;
      return phrases.some((p) => t.includes(p) || (p.includes(t) && t.length >= 8));
    })
  );
  anchorMatrix.forEach((row, bi) => {
    if (row.some(Boolean)) anchorBlocks.add(bi);
  });
  const eligibility = anchorBlocks.size === 0
    ? blocks.map((block) => block.map((seg) => seg.type === 'sentence'))
    : anchorMatrix.map((row, bi) => (anchorBlocks.has(bi) ? row.map(() => true) : row));

  return { blocks, eligibility, phrases, anchorBlocks: [...anchorBlocks] };
};
// ──────────────────────────────────────────────────────────────────────

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  const q = await Question.findOne({
    type: 'highlight',
    isDraft: { $ne: true },
    caseStudyId: { $exists: false },
  }).sort({ createdAt: -1 }).lean();

  if (!q) {
    console.log('No standalone highlight questions found.');
    await mongoose.disconnect();
    return;
  }

  console.log('Question _id:', q._id);
  console.log('correctAnswer (raw):', JSON.stringify(q.correctAnswer));
  console.log('\n========================================\n');

  const { blocks, eligibility, phrases, anchorBlocks } = computeEligibility(q.questionText, q.correctAnswer);

  console.log('Phrases (normalized, lowercased):');
  phrases.forEach((p, i) => console.log(`  [${i}] "${p}"`));
  console.log(`\nAnchor blocks (indices): ${JSON.stringify(anchorBlocks)}`);
  console.log(`Total blocks: ${blocks.length}\n`);

  blocks.forEach((block, bi) => {
    console.log(`── Block ${bi} ${anchorBlocks.includes(bi) ? '[ANCHOR — all sentences selectable]' : '[static — no dashes]'} ──`);
    block.forEach((seg, si) => {
      if (seg.type === 'gap') {
        const preview = JSON.stringify(seg.text).slice(0, 50);
        console.log(`  ${bi}.${si}  GAP     ${preview}`);
      } else {
        const eligible = eligibility[bi][si];
        const preview = seg.text.replace(/\s+/g, ' ').slice(0, 100);
        console.log(`  ${bi}.${si}  SENT    [${eligible ? 'SELECTABLE' : 'STATIC    '}]  "${preview}${seg.text.length > 100 ? '…' : ''}"`);
      }
    });
    console.log('');
  });

  await mongoose.disconnect();
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
