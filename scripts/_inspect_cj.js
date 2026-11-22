/**
 * _inspect_cj.js — Inspect existing bank for the four CJ-step clientNeeds.
 *
 * Goal: confirm whether the "CJ step → clientNeed + category" mapping already
 * established in the bank (from the GS/PH batches) is consistent, so I can
 * reuse the same rules for the new EO and AC batches.
 *
 * The four CJ steps map to four distinct clientNeed enum values (confirmed by
 * prior batches):
 *   "Generate Solutions"  → clientNeed="Generate Solutions"
 *   "Prioritize Hypotheses" → clientNeed="Prioritize Hypotheses"
 *   "Evaluate Outcomes"   → clientNeed="Evaluate Outcomes"
 *   "Analyze Cues"        → clientNeed="Analyze Cues"
 *
 * For category, I'll group by topic-prefix (the comma-separated prefix in
 * the Topic line, e.g. "Adult Health", "Pediatrics", "Maternity",
 * "Pharmacology", "Mental Health") and print the category distribution.
 */
const path = require('path');
const mongoose = require('mongoose');
const Question = require('../server/models/Question');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

const CJ_STEPS = ['Generate Solutions', 'Prioritize Hypotheses', 'Evaluate Outcomes', 'Analyze Cues'];

(async () => {
  await mongoose.connect(MONGO_URI);

  console.log('=== Existing CJ-step questions by clientNeed ===');
  for (const step of CJ_STEPS) {
    const total = await Question.countDocuments({ clientNeed: step });
    console.log(`\n--- ${step} (n=${total}) ---`);
    if (total === 0) continue;
    // Group by category
    const byCat = await Question.aggregate([
      { $match: { clientNeed: step } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    console.log('  By category:');
    byCat.forEach((b) => console.log(`    ${b._id}: ${b.count}`));

    // Sample a few questionTexts to see how topic prefix is encoded in the text
    const sample = await Question.find({ clientNeed: step })
      .limit(4)
      .select('questionText category')
      .lean();
    console.log('  Sample questionText (first 90 chars, shows topic prefix line):');
    sample.forEach((s) => console.log(`    [${s.category}] ${(s.questionText || '').split('\n')[0].slice(0, 90)}`));
  }

  // Sanity: also print overall bank totals
  console.log('\n=== Bank totals ===');
  const total = await Question.countDocuments({});
  console.log(`Total questions: ${total}`);
  const byType = await Question.aggregate([
    { $group: { _id: '$type', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  byType.forEach((b) => console.log(`  ${b._id}: ${b.count}`));

  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
