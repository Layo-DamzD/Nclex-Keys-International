/**
 * insertTA_SIC_Batch.js
 *
 * Inserts 40 parsed questions (Take Actions Q1–30 + Safety & Infection Control
 * Q1–10) from scripts/_parsed_ta_sic_batch.json into the Nursing Exam Keys bank.
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertTA_SIC_Batch.js          # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertTA_SIC_Batch.js --apply   # insert
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

const PARSED = path.resolve(__dirname, '_parsed_ta_sic_batch.json');

(async () => {
  const parsed = JSON.parse(fs.readFileSync(PARSED, 'utf8'));
  console.log(`Loaded ${parsed.length} parsed questions from ${PARSED}`);

  console.log('Connecting to MongoDB…');
  await mongoose.connect(MONGO_URI);

  const admin = await User.findOne({ email: SUPERADMIN_EMAIL }).select('_id email');
  if (!admin) { console.error('✖ Superadmin not found:', SUPERADMIN_EMAIL); process.exit(1); }
  console.log('Admin:', admin.email, '(' + admin._id + ')\n');

  let inserted = 0;
  let skipped = 0;
  const insertedIds = [];

  for (let i = 0; i < parsed.length; i++) {
    const q = parsed[i];
    const label = `${q.series}${q.qNum}`;

    const existing = await Question.findOne({ questionText: q.questionText, type: q.type });
    if (existing) {
      console.log(`${label}: SKIPPED (dupe) ${existing._id}`);
      skipped++;
      continue;
    }

    if (!APPLY) {
      console.log(`${label} [DRY]: ${q.type} | ${q.category} | ${q.clientNeed} | ans=${Array.isArray(q.correctAnswer) ? q.correctAnswer.join(',') : q.correctAnswer} | opts=${q.options.length} | rat=${q.rationale.length}ch`);
      continue;
    }

    const payload = {
      type: q.type,
      programType: 'NCLEX-RN',
      category: q.category,
      clientNeed: q.clientNeed,
      difficulty: q.difficulty,
      isNextGen: true,
      isDraft: false,
      reviewed: true,
      reviewedAt: new Date(),
      reviewedBy: admin._id,
      uploadedBy: admin._id,
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      rationale: q.rationale,
    };

    try {
      const doc = await Question.create(payload);
      console.log(`${label}: INSERTED ${doc._id} (${q.type})`);
      insertedIds.push(doc._id);
      inserted++;
    } catch (err) {
      console.log(`${label}: ✖ INSERT FAILED — ${err.message}`);
      if (err.errors) for (const k of Object.keys(err.errors)) console.log(`     ${k}: ${err.errors[k].message}`);
    }
  }

  console.log(`\nTotal: ${parsed.length} | Inserted: ${inserted} | Skipped (dupes): ${skipped}`);

  if (APPLY && inserted > 0) {
    const r = await User.updateOne({ _id: admin._id }, { $inc: { questionsUploaded: inserted } });
    console.log(`Admin question count incremented by ${inserted}. (matched=${r.matchedCount})`);
    fs.writeFileSync(path.resolve(__dirname, '_inserted_ta_sic_ids.json'), JSON.stringify(insertedIds, null, 2));
    console.log(`Wrote ${insertedIds.length} inserted IDs → scripts/_inserted_ta_sic_ids.json`);
  }

  await mongoose.disconnect();
  console.log('Done.');
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
