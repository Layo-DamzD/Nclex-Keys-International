/* Regression test: getUploadCounts must return 200 (perAdminStats TDZ crash fix) */
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const { getUploadCounts } = require('../controllers/adminController');

async function main() {
  await mongoose.connect(MONGO_URI);
  await new Promise((resolve, reject) => {
    const res = {
      json: (data) => {
        console.log('\n=== SUCCESS (200) ===');
        console.log(
          'today:', data.today,
          '| thisMonth:', data.thisMonth,
          '| thisYear:', data.thisYear,
          '| totalPublished:', data.totalPublished,
          '| totalDrafts:', data.totalDrafts
        );
        console.log('dailyBreakdown entries:', data.dailyBreakdown.length);
        const nonZero = data.dailyBreakdown.filter((d) => d.count > 0);
        console.log('non-zero days:', nonZero.map((d) => `${d.label}=${d.count}`).join(', ') || '(none)');
        console.log('perAdminStats:');
        Object.entries(data.perAdminStats || {}).forEach(([id, s]) => console.log('  ', id, JSON.stringify(s)));
        resolve();
      },
      status: (code) => ({
        json: (data) => {
          console.error(`=== ERROR (${code}) ===`, data);
          reject(new Error('endpoint returned ' + code));
        },
      }),
    };
    getUploadCounts({}, res).catch(reject);
  });
  await mongoose.disconnect();
}

main()
  .then(() => { console.log('\nVERIFY PASS'); process.exit(0); })
  .catch((e) => { console.error('VERIFY FAIL:', e.message); process.exit(1); });
