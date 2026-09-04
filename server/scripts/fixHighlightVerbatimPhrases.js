/* Fix highlight questions: correctAnswer phrases must be VERBATIM substrings
 * of questionText so the tap-sentence / drag-select UI can match them.
 * Verifies every phrase after update; aborts (no writes) if any check fails. */
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

const FIXES = [
  {
    id: '69e29076a8901277b5314e15',
    label: 'Q0 preterm labor — rebuild from rationale (4 phrases)',
    correctAnswer: [
      'a persistent low back ache',
      'a sense of pressure',
      'contractions every 7 minutes',
      'the cervix is 2 cm dilated and 60% effaced',
    ],
  },
  {
    id: '6a90d0db24b480cdc20c8599',
    label: 'Q2 epiglottitis — SpO2 phrase verbatim',
    correctAnswer: [
      'Sitting upright and leaning forward with the neck extended',
      'SpO2 is 91% on room air',
      'Frequently spits saliva into a basin and appears unable to swallow secretions comfortably',
      'Voice is muffled',
      'A faint high-pitched inspiratory sound is audible',
      'Severe throat pain rated 9/10 but has only minimal visible redness',
      'Becomes increasingly restless when asked to recline',
    ],
  },
  {
    id: '6a910d53074800f4010d16b0',
    label: 'Q3 fat embolism — 4 phrases verbatim',
    correctAnswer: [
      'Thirty-six hours after sustaining a femoral shaft fracture',
      'new confusion and restlessness',
      'SpO2 has fallen to 84% on room air',
      'nonblanching pinpoint reddish-purple spots are present across the upper chest and axillae',
      'the platelet count has decreased from 224,000/mm³ to 116,000/mm³',
      'a PaO2 of 54 mmHg',
      'new diffuse bilateral pulmonary opacities',
    ],
  },
  // Q1 (6a90aecb...) and Q4 (6a910d9d...) phrases are already verbatim — untouched.
];

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  const qc = db.collection('questions');

  let ok = true;
  const planned = [];
  for (const fix of FIXES) {
    const q = await qc.findOne({ _id: new mongoose.Types.ObjectId(fix.id) });
    if (!q) { console.error(`MISSING question ${fix.id}`); ok = false; continue; }
    const text = norm(q.questionText);
    const missing = fix.correctAnswer.filter((p) => !text.includes(norm(p)));
    if (missing.length) {
      ok = false;
      console.error(`\n✗ ${fix.label} — phrases NOT verbatim in text:`);
      missing.forEach((p) => console.error(`   "${p}"`));
      continue;
    }
    planned.push({ fix, q });
    console.log(`✓ ${fix.label} — all ${fix.correctAnswer.length} phrases verbatim`);
  }

  if (!ok || process.argv.includes('--apply') === false) {
    console.log(`\n${ok ? 'DRY RUN PASS — re-run with --apply to write' : 'ABORTED — fix phrase mismatches first'}`);
    await mongoose.disconnect();
    return;
  }

  for (const { fix } of planned) {
    const joined = fix.correctAnswer.join('|');
    const r = await qc.updateOne(
      { _id: new mongoose.Types.ObjectId(fix.id) },
      { $set: { correctAnswer: joined } }
    );
    console.log(`APPLIED ${fix.id}: matched=${r.matchedCount} modified=${r.modifiedCount}`);
  }

  // Post-verify
  console.log('\nPOST-VERIFY:');
  for (const fix of FIXES) {
    const q = await qc.findOne({ _id: new mongoose.Types.ObjectId(fix.id) });
    const text = norm(q.questionText);
    const phrases = String(q.correctAnswer).split('|').map(norm);
    const bad = phrases.filter((p) => !text.includes(p));
    console.log(`${fix.id}: ${phrases.length} phrases, ${phrases.length - bad.length} verbatim${bad.length ? ' — BAD: ' + JSON.stringify(bad) : ' ✓'}`);
  }

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
