/* Inspect: (1) brainiac landing config (dark card source), (2) PublicTestQuestion 85 structure, (3) highlight questions in bank */
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  // ── 1. Brainiac landing config ──
  const cfg = await db.collection('landingpageconfigs').findOne({ pageKey: 'brainiac' });
  console.log('════ BRAINIAC LANDING CONFIG ════');
  if (!cfg) {
    console.log('NO saved config for brainiac');
  } else {
    const c = cfg.config || {};
    console.log('mode:', c.mode);
    console.log('canvas:', JSON.stringify(c.canvas));
    if (c.mode === 'structured') {
      console.log('header:', JSON.stringify(c.sections?.header || c.header || {}, null, 1).slice(0, 800));
      const tutors = c.sections?.tutors || c.tutors || [];
      console.log('tutors count:', Array.isArray(tutors) ? tutors.length : typeof tutors);
      if (Array.isArray(tutors) && tutors[0]) console.log('tutor[0]:', JSON.stringify(tutors[0], null, 1).slice(0, 1200));
      // dump any style-ish keys anywhere
      const dumpKeys = (obj, path) => {
        if (!obj || typeof obj !== 'object') return;
        for (const [k, v] of Object.entries(obj)) {
          if (/style|background|color|theme/i.test(k) && typeof v !== 'object') {
            console.log(`  ${path}.${k} =`, v);
          }
          if (typeof v === 'object') dumpKeys(v, `${path}.${k}`);
        }
      };
      dumpKeys(c, 'config');
    } else {
      const blocks = c.blocks || [];
      console.log('blocks:', blocks.length);
      blocks.slice(0, 40).forEach((b, i) => {
        console.log(`block[${i}] type=${b.type} x=${b.x} y=${b.y} w=${b.width} h=${b.height}`,
          b.style ? `style=${JSON.stringify(b.style)}` : '',
          b.title ? `title="${String(b.title).slice(0, 40)}"` : '',
          b.text ? `text="${String(b.text).slice(0, 40)}"` : '');
      });
    }
  }

  // ── 2. PublicTestQuestion structure ──
  console.log('\n════ PUBLIC TEST QUESTION COLLECTION ════');
  const ptc = db.collection('publictestquestions');
  const total = await ptc.countDocuments({});
  console.log('total docs:', total);
  const byType = await ptc.aggregate([{ $group: { _id: '$type', n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray();
  console.log('by type:', JSON.stringify(byType));
  const byCs = await ptc.aggregate([
    { $group: { _id: '$caseStudy.id', n: { $sum: 1 }, title: { $first: '$caseStudy.title' } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  console.log('by caseStudy id:', JSON.stringify(byCs, null, 1));
  const standalone = await ptc.countDocuments({ $or: [{ caseStudy: { $exists: false } }, { caseStudy: null }, { 'caseStudy.id': null }] });
  console.log('standalone (no caseStudy):', standalone);

  // ── 3. Highlight questions in normal bank ──
  console.log('\n════ HIGHLIGHT QUESTIONS IN BANK ════');
  const qc = db.collection('questions');
  const hTotal = await qc.countDocuments({ type: 'highlight' });
  console.log('highlight questions in Question collection:', hTotal);
  const hSample = await qc.find({ type: 'highlight' }).limit(3).project({ question: 1, highlightStart: 1, highlightEnd: 1, highlightSelectableWords: 1, highlightCorrectWords: 1, options: 1 }).toArray();
  hSample.forEach((q, i) => {
    console.log(`\nhighlight[${i}]: _id=${q._id}`);
    console.log('  stem:', String(q.question).slice(0, 150));
    console.log('  highlightStart:', q.highlightStart, 'highlightEnd:', q.highlightEnd);
    console.log('  selectable:', JSON.stringify(q.highlightSelectableWords));
    console.log('  correct:', JSON.stringify(q.highlightCorrectWords));
  });

  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
