/**
 * deleteAllHighlightQuestions.js
 * Wipes EVERY highlight question from the live DB:
 *   1) Standalone highlight Questions (type='highlight', no caseStudyId).
 *   2) Highlight sub-questions nested inside CaseStudy documents — pulled
 *      from the questions[] array via $pull, the case study itself stays.
 *
 * Test results that already reference these questions are NOT touched —
 * they store a full snapshot of the question text + answer in the answer
 * doc, so the review page still renders correctly for past attempts.
 *
 * Irreversible. Run with intent.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

(async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error('✖ MONGO_URI not set. Put it in server/.env first.');
    process.exit(1);
  }
  console.log('Connecting to MongoDB…');
  await mongoose.connect(uri);
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const CaseStudy = require(path.resolve(__dirname, '../server/models/CaseStudy'));

  // ─── 1) Standalone highlight questions ────────────────────────────────
  const standaloneMatch = {
    type: 'highlight',
    isDraft: { $ne: true },
    caseStudyId: { $exists: false },
  };
  const standaloneCount = await Question.countDocuments(standaloneMatch);
  console.log(`\n── Standalone highlight questions ──`);
  console.log(`Found: ${standaloneCount}`);

  if (standaloneCount > 0) {
    // Sample preview
    const sample = await Question.find(standaloneMatch)
      .select('_id programType category questionText createdAt')
      .sort({ createdAt: -1 })
      .limit(5);
    console.log('\nMost recent 5 (sanity check):');
    for (const q of sample) {
      const preview = String(q.questionText || '').replace(/\s+/g, ' ').slice(0, 80);
      console.log(`  ${q._id} | ${q.programType} | ${q.category} | "${preview}…"`);
    }

    const res = await Question.deleteMany(standaloneMatch);
    console.log(`\n✔ Deleted ${res.deletedCount} standalone highlight questions.`);
  }

  // Also catch any DRAFT standalone highlight questions (just in case).
  const draftMatch = { type: 'highlight', isDraft: true };
  const draftCount = await Question.countDocuments(draftMatch);
  if (draftCount > 0) {
    const res = await Question.deleteMany(draftMatch);
    console.log(`✔ Deleted ${res.deletedCount} DRAFT highlight questions.`);
  }

  // ─── 2) Highlight sub-questions inside case studies ──────────────────
  console.log(`\n── Case-study highlight sub-questions ──`);
  const caseStudiesWithHighlight = await CaseStudy.find({
    'questions.type': 'highlight',
  })
    .select('_id scenario questions.type questions.questionText')
    .lean();

  console.log(`Found ${caseStudiesWithHighlight.length} case stud${
    caseStudiesWithHighlight.length === 1 ? 'y' : 'ies'
  } containing highlight sub-questions.`);

  let totalSubQsRemoved = 0;
  for (const cs of caseStudiesWithHighlight) {
    const highlightCount = (cs.questions || []).filter(q => q.type === 'highlight').length;
    const scenarioPreview = String(cs.scenario || '').replace(/\s+/g, ' ').slice(0, 80);
    console.log(`  CaseStudy ${cs._id} — ${highlightCount} highlight sub-Q${
      highlightCount === 1 ? '' : 's'
    } — "${scenarioPreview}…"`);

    const pullResult = await CaseStudy.updateOne(
      { _id: cs._id },
      { $pull: { questions: { type: 'highlight' } } }
    );
    const removed = pullResult.modifiedCount > 0 ? highlightCount : 0;
    totalSubQsRemoved += removed;
    console.log(`    → removed ${removed} highlight sub-question${removed === 1 ? '' : 's'} (case study kept).`);
  }
  console.log(`\n✔ Removed ${totalSubQsRemoved} highlight sub-questions from case studies.`);

  // ─── 3) Post-flight ───────────────────────────────────────────────────
  const remainingStandalone = await Question.countDocuments({
    type: 'highlight',
    caseStudyId: { $exists: false },
  });
  const remainingInCases = await CaseStudy.countDocuments({ 'questions.type': 'highlight' });
  const totalPublished = await Question.countDocuments({ isDraft: { $ne: true } });

  console.log(`\n── Post-flight ──`);
  console.log(`Remaining standalone highlight questions: ${remainingStandalone}`);
  console.log(`Remaining case studies with highlight sub-questions: ${remainingInCases}`);
  console.log(`Total published questions (all types): ${totalPublished}`);

  await mongoose.disconnect();
  console.log('\nDone.');
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
