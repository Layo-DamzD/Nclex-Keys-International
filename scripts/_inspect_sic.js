// Inspect existing bank categorization for Safety/Infection Control questions.
const path = require('path');
const mongoose = require('mongoose');
const Question = require('../server/models/Question');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

(async () => {
  await mongoose.connect(MONGO_URI);
  const agg = await Question.aggregate([
    { $match: { clientNeed: 'Safety and Infection Control' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);
  console.log('clientNeed="Safety and Infection Control" → category distribution:');
  agg.forEach(a => console.log(`  ${a._id}: ${a.count}`));

  // Also check what Fundamentals-category questions look like
  const fundCount = await Question.countDocuments({ category: 'Fundamentals' });
  console.log(`\nFundamentals-category questions in bank: ${fundCount}`);

  const sample = await Question.find({ clientNeed: 'Safety and Infection Control' })
    .limit(5)
    .select('category clientNeed questionText')
    .lean();
  console.log('\nSample existing SIC-clientNeed questions:');
  sample.forEach(s => console.log(`  [${s.category}] ${(s.questionText||'').slice(0,100).replace(/\n/g,' ')}`));

  await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });
