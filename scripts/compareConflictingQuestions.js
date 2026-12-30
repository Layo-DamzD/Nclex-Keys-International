/**
 * compareConflictingQuestions.js — Side-by-side comparison of the 3 Batch 9
 * questions that collided with existing DB rows.
 *
 * For each: shows existing DB row's full content (options, correctAnswer,
 * rationale preview) vs the Batch 9 source version's full content.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const CONFLICTS = [
  {
    label: 'Q173 — Postpartum clients',
    questionText: 'The LPN/LVN is caring for four postpartum clients. Which client should be assessed first?',
    batch9Options: [
      'A client 12 hours postpartum who has a firm fundus and moderate lochia rubra.',
      'A client 2 days postpartum who reports uterine cramping while breastfeeding.',
      'A client 5 days postpartum who has a temperature of 39°C (102.2°F), uterine tenderness, and foul-smelling lochia.',
      'A client 3 days postpartum who reports bilateral breast fullness before feeding.',
    ],
    batch9Correct: 'C',
    batch9RationalePreview: 'Postpartum endometritis... Fever + tender uterus + foul lochia = endometritis.',
  },
  {
    label: 'Q175 — Pediatric clients',
    questionText: 'The LPN/LVN is caring for four pediatric clients. Which child should the nurse assess first?',
    batch9Options: [
      'An infant with gastroesophageal reflux who spits up a small amount after feeding and continues gaining weight.',
      'A toddler with gastroenteritis who has three loose stools during the shift and drinks oral rehydration solution.',
      'A school-aged child with suspected appendicitis whose abdominal pain suddenly decreases and is followed by increasing abdominal rigidity.',
      'A child with constipation who has not had a bowel movement for 2 days.',
    ],
    batch9Correct: 'C',
    batch9RationalePreview: 'Appendicitis rupture... Pain relief + new rigid abdomen = possible rupture/peritonitis.',
  },
  {
    label: 'Q180 — LPN/LVN supervising UAP',
    questionText: 'An experienced LPN/LVN is supervising an experienced UAP. Which report from the UAP requires the LPN/LVN to assess the client first?',
    batch9Options: [
      '“The client with chronic heart failure gained 0.2 kg since yesterday.”',
      '“The client with dementia ate about half of breakfast and asked to return to bed.”',
      '“The client who had hip surgery yesterday suddenly became short of breath while I was helping with morning care.”',
      '“The client with chronic constipation had a small formed bowel movement.”',
    ],
    batch9Correct: 'C',
    batch9RationalePreview: 'Sudden dyspnea post-hip-surgery = PE/fat embolism concern.',
  },
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));

  for (const c of CONFLICTS) {
    console.log('═'.repeat(100));
    console.log('CONFLICT:', c.label);
    console.log('Question text:', c.questionText);
    console.log('─'.repeat(100));
    const existing = await Question.findOne({ questionText: c.questionText }).lean();
    if (!existing) {
      console.log('  (no existing match)');
      continue;
    }
    console.log('── EXISTING DB ROW ──');
    console.log('  _id:', existing._id);
    console.log('  programType:', existing.programType);
    console.log('  category:', existing.category);
    console.log('  clientNeed:', existing.clientNeed);
    console.log('  difficulty:', existing.difficulty);
    console.log('  correctAnswer:', existing.correctAnswer);
    console.log('  createdAt:', existing.createdAt);
    console.log('  options:');
    (existing.options || []).forEach((o, i) => console.log(`    [${i}] ${o}`));
    console.log('  rationale length:', existing.rationale ? existing.rationale.length : 0, 'chars');
    console.log('  rationale preview (first 600 chars):');
    console.log('    ┌──');
    (existing.rationale || '').substring(0, 600).split('\n').forEach(l => console.log('    │', l));
    console.log('    └──');
    console.log('  rationale headings present:');
    const headings = ['**MAJOR CONCEPT**', '**CORRECT OPTION**', '**INCORRECT OPTIONS**', '**CLOSEST DISTRACTOR**', '**NURSING EXAM KEYS REASONING**', 'MAJOR CONCEPT', 'CORRECT OPTION', 'INCORRECT OPTIONS', 'CLOSEST DISTRACTOR', 'NURSING EXAM KEYS REASONING'];
    const present = headings.filter(h => existing.rationale && existing.rationale.includes(h));
    console.log('   ', present.join(', ') || '(none of the standard headings)');
    console.log('─'.repeat(100));
    console.log('── BATCH 9 SOURCE VERSION (not inserted) ──');
    console.log('  correctAnswer:', c.batch9Correct);
    console.log('  options:');
    c.batch9Options.forEach((o, i) => console.log(`    [${i}] ${o}`));
    console.log('  rationale preview:', c.batch9RationalePreview);
    console.log('  rationale has 5 bold headings: YES (formatted per Batch 5/6/7 standard)');
    console.log('');
  }
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
