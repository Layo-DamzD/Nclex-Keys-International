/**
 * inspect-polluted-case-studies.js
 * Dumps the live DB records for the 2 polluted case studies so we can
 * see exactly what fields and section structure they currently have,
 * and design the scenario-split patch accurately.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

async function main() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const CaseStudy = require(path.resolve(__dirname, '../server/models/CaseStudy'));

  // Find both by title — use exact full-title regex
  const titles = [
    'NGN 6-Layered Case Study — The Client Who Becomes Short of Breath Three Days After Cardiac Surgery',
    'NGN Case Study — The Client With Persistent Bright-Red Urinary Drainage After TURP',
  ];

  for (const t of titles) {
    // Escape regex special chars and use start-anchored match
    const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cs = await CaseStudy.findOne({ title: { $regex: `^${escaped.substring(0, 50)}` } });
    if (!cs) {
      console.log(`\n=== NOT FOUND: ${t} ===`);
      continue;
    }
    console.log('\n═══════════════════════════════════════════════════════════════════');
    console.log(`TITLE: ${cs.title}`);
    console.log(`_id: ${cs._id}`);
    console.log(`category: ${cs.category}`);
    console.log(`clientNeed: ${cs.clientNeed}`);
    console.log(`type: ${cs.type}`);
    console.log(`linkedQuestionId: ${cs.linkedQuestionId}`);
    console.log(`═══════════════════════════════════════════════════════════════════`);
    console.log(`SCENARIO length: ${cs.scenario ? cs.scenario.length : 0} chars`);
    console.log(`SCENARIO preview (first 800 chars):`);
    console.log(cs.scenario ? cs.scenario.substring(0, 800) : '(empty)');
    console.log('---');
    console.log(`SCENARIO tail (last 800 chars):`);
    console.log(cs.scenario ? cs.scenario.substring(Math.max(0, cs.scenario.length - 800)) : '(empty)');
    console.log('---');
    console.log(`SECTIONS count: ${cs.sections.length}`);
    cs.sections.forEach((s, i) => {
      console.log(`  [${i}] sectionId=${s.sectionId}`);
      console.log(`      title=${s.title}`);
      console.log(`      content length=${s.content ? s.content.length : 0} chars`);
      if (s.versions && s.versions.length) {
        console.log(`      versions: ${s.versions.length} entries`);
        s.versions.forEach((v, j) => {
          console.log(`        [${j}] label=${v.label} updatedAt=${v.updatedAt} content length=${v.content ? v.content.length : 0}`);
        });
      }
      console.log(`      content preview (first 300 chars): ${s.content ? s.content.substring(0, 300) : '(empty)'}`);
    });
    console.log(`═══════════════════════════════════════════════════════════════════`);
  }

  await mongoose.disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });
