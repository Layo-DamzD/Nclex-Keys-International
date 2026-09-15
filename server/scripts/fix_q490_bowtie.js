// Task 27 Fix: convert flattened Q490 (sata) back to a proper NGN bowtie.
// Source: upload/nclex_typed_q481_500.txt QUESTION 490 — NGN STANDALONE: BOW-TIE
// Client expects: bowtieCondition[], bowtieActions[], bowtieParameters[],
//                 correctAnswer = { condition, actionLeft, actionRight, parameterLeft, parameterRight } (full strings)
// Q490 is a 3-point bowtie (condition + 2 supporting findings, no actions) —
// findings map to the parameter slots, actions stay empty (client patch hides empty lobes).
const fs = require('fs');
const mongoose = require('mongoose');
const uri = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys';

const Q490_ID = '6aa95f94194774eb235e0e19';
const SNAPSHOT = '/home/z/my-project/download/q490_bowtie_restore_snapshot.json';

async function main() {
  await mongoose.connect(uri, { dbName: 'nclexkeys' });
  const Q = mongoose.connection.collection('questions');

  const doc = await Q.findOne({ _id: new mongoose.Types.ObjectId(Q490_ID) });
  if (!doc) { console.error('Q490 not found!'); process.exit(1); }

  // --- safety checks against the expected flattened shape ---
  const conditions = [
    'Immune-mediated heparin-induced thrombocytopenia',
    'Immune thrombocytopenia',
    'Iron-deficiency anemia',
    'Hemophilia',
  ];
  const findings = [
    'Platelet decrease greater than 50% from baseline',
    'New unilateral calf swelling during heparin exposure',
    'Hemoglobin 13.2 g/dL',
    'Mild bruising at an old IV site',
    'Normal temperature',
  ];
  const optChecks = [...conditions, ...findings];
  if (doc.type !== 'sata') { console.error('Unexpected type:', doc.type); process.exit(1); }
  if (!doc.options || doc.options.length !== 9 || doc.options.some((o, i) => o !== optChecks[i])) {
    console.error('Options do not match expected 9 (4 conditions + 5 findings). Aborting.');
    console.error(JSON.stringify(doc.options, null, 1));
    process.exit(1);
  }
  const ca = Array.isArray(doc.correctAnswer) ? doc.correctAnswer.join(',') : String(doc.correctAnswer);
  if (ca !== 'A,E,F') { console.error('Unexpected correctAnswer:', ca); process.exit(1); }

  // --- snapshot for rollback ---
  fs.writeFileSync(SNAPSHOT, JSON.stringify({ note: 'Flattened Q490 (sata) state before bowtie restore — Task 27', capturedAt: new Date().toISOString(), original: doc }, null, 2));
  console.log('Snapshot saved:', SNAPSHOT);

  // --- build bowtie document ---
  let stem = String(doc.questionText || '').replace(/\s+/g, ' ').trim();
  // drop the flattening helper note "(The first four options are potential conditions; ...)"
  stem = stem.replace(/\s*\(The first four options[^)]*\)\s*$/, ' ').replace(/\s+/g, ' ').trim();
  stem = stem.replace(/Select the most likely condition and the 2 findings that most strongly support it\.\s*$/,
    'Complete the bow-tie by selecting the most likely condition and the 2 findings that most strongly support it.');
  if (!/Complete the bow-tie/i.test(stem)) {
    stem += ' Complete the bow-tie by selecting the most likely condition and the 2 findings that most strongly support it.';
  }

  const update = {
    $set: {
      type: 'bowtie',
      questionText: stem,
      options: [],
      correctAnswer: {
        condition: conditions[0],
        actionLeft: '',
        actionRight: '',
        parameterLeft: findings[0],
        parameterRight: findings[1],
      },
      bowtieCondition: conditions,
      bowtieActions: [],
      bowtieParameters: findings,
      updatedAt: new Date(),
    },
  };

  const res = await Q.updateOne({ _id: new mongoose.Types.ObjectId(Q490_ID) }, update);
  console.log('Updated:', res.modifiedCount, 'doc(s)');

  // --- read back + verify ---
  const after = await Q.findOne({ _id: new mongoose.Types.ObjectId(Q490_ID) });
  console.log('\n=== AFTER ===');
  console.log('type:', after.type);
  console.log('stem:', after.questionText);
  console.log('bowtieCondition:', JSON.stringify(after.bowtieCondition));
  console.log('bowtieActions:', JSON.stringify(after.bowtieActions));
  console.log('bowtieParameters:', JSON.stringify(after.bowtieParameters));
  console.log('correctAnswer:', JSON.stringify(after.correctAnswer));
  const c = after.correctAnswer || {};
  const ok =
    after.type === 'bowtie' &&
    Array.isArray(after.bowtieCondition) && after.bowtieCondition.length === 4 &&
    Array.isArray(after.bowtieParameters) && after.bowtieParameters.length === 5 &&
    Array.isArray(after.bowtieActions) && after.bowtieActions.length === 0 &&
    c.condition === conditions[0] &&
    c.parameterLeft === findings[0] && c.parameterRight === findings[1] &&
    !c.actionLeft && !c.actionRight;
  console.log(ok ? '\nVERIFICATION PASSED' : '\nVERIFICATION FAILED');

  await mongoose.disconnect();
  process.exit(ok ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });
