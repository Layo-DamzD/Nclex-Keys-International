const mongoose = require('mongoose');

/**
 * PublicTestQuestion — dedicated collection for the PUBLIC knowledge test
 * (the free "Test Your Knowledge" exam on the landing page).
 *
 * These questions are NOT part of the normal student question bank:
 *   - students never receive them in practice/mock/assessment sessions
 *   - the public test page serves its own client copy
 *     (client/src/data/publicTestQuestions.js); this collection is the
 *   - server-side record of the public-test bank, attributed per admin so the
 *     upload counter reflects public-test uploads.
 */
const publicTestQuestionSchema = new mongoose.Schema(
  {
    number: { type: Number }, // position in the source content drop (1-85)
    type: {
      type: String,
      enum: ['multiple-choice', 'sata', 'bow-tie', 'cloze-dropdown'],
      default: 'multiple-choice',
    },
    programType: { type: String, default: 'NCLEX-RN' },
    // 13-enum subject category (same mapping as the bank)
    category: { type: String, default: '' },
    // category exactly as written in the content drop (e.g. "Cardiovascular")
    categoryRaw: { type: String, default: '' },
    subcategory: { type: String, default: '' },
    clientNeed: { type: String, default: '' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard', ''], default: '' },
    questionText: { type: String, required: true },
    // NGN case-study update text ("New Information" box)
    newInformation: { type: String, default: '' },
    // flat options for multiple-choice / sata
    options: { type: [String], default: [] },
    // bow-tie groups (condition / actions / parameters)
    bowtieGroups: [
      {
        label: String,
        task: String,
        select: { type: String, enum: ['single', 'multi'], default: 'single' },
        options: [String],
      },
    ],
    // cloze drop-down template + blanks
    clozeInstruction: { type: String, default: '' },
    clozeTemplate: { type: String, default: '' },
    clozeBlanks: [
      {
        key: String,
        label: String,
        options: [String],
      },
    ],
    // text (MC) | ';'-joined texts (SATA) | { groupLabel: [...] } (bow-tie) | { blankKey: text } (cloze)
    correctAnswer: mongoose.Schema.Types.Mixed,
    // house rationale format (**MAJOR CONCEPT** / **CORRECT OPTION: X** / ...)
    rationale: { type: String, default: '' },
    // layered NGN case-study grouping
    caseStudy: {
      id: String,
      title: String,
      part: Number,
      totalParts: Number,
      intro: String,
    },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PublicTestQuestion', publicTestQuestionSchema);
