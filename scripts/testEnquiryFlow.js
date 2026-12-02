/**
 * testEnquiryFlow.js — end-to-end test of the WhatsApp enquiry system.
 *
 * Exercises the REAL controller functions (createEnquiry / listEnquiries /
 * getEnquiry / updateEnquiry) against the live MongoDB, with a mocked
 * req/res (no HTTP server needed), then DELETES the test records.
 *
 * Verifies:
 *   1. createEnquiry locks the SERVER-resolved country → bucket → price
 *      (GB → europe → GBP; NG → nigeria → NGN), format NK-YYYYMMDD-NNN.
 *   2. Invalid package → 400.
 *   3. listEnquiries / getEnquiry / updateEnquiry work.
 *   4. Cleanup: all created test enquiries are removed afterwards.
 */

const mongoose = require('mongoose');
const Enquiry = require('../server/models/Enquiry');
const enquiryController = require('../server/controllers/enquiryController');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

const makeRes = () => {
  const res = {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
  return res;
};

// Module-level so the failure cleanup can always reach it
const createdIds = [];

async function cleanup() {
  if (createdIds.length === 0) return;
  const del = await Enquiry.deleteMany({ enquiryId: { $in: createdIds } });
  console.log(`Cleanup: deleted ${del.deletedCount} test enquiries`);
}

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to DB');

  const before = await Enquiry.countDocuments({});
  console.log(`Existing enquiries: ${before}`);

  // ── 1. GB student, general_plus_one → europe bucket, £60 ──
  let res = makeRes();
  await enquiryController.createEnquiry(
    { body: { package: 'general_plus_one', channel: 'signup', detected_country: 'GB' }, headers: {}, socket: {} },
    res
  );
  if (res.statusCode !== 201) throw new Error(`create GB failed: ${res.statusCode} ${JSON.stringify(res.body)}`);
  const gb = res.body;
  console.log('GB enquiry:', JSON.stringify({
    enquiryId: gb.enquiryId, country: gb.country, bucket: gb.bucket,
    formattedPrice: gb.formattedPrice, packageLabel: gb.packageLabel
  }, null, 2));
  if (!/^NK-\d{8}-\d{3,}$/.test(gb.enquiryId)) throw new Error(`Bad enquiryId format: ${gb.enquiryId}`);
  createdIds.push(gb.enquiryId);
  if (gb.country !== 'GB') throw new Error(`Expected GB, got ${gb.country}`);
  if (gb.bucket !== 'europe') throw new Error(`Expected europe bucket, got ${gb.bucket}`);
  if (gb.amount !== 60 || gb.currency !== 'GBP') throw new Error(`Expected 60 GBP, got ${gb.amount} ${gb.currency}`);
  if (gb.packageLabel !== 'General Class Plus a Personal Tutor') throw new Error(`Bad label: ${gb.packageLabel}`);

  // ── 2. NG student, general → nigeria bucket, ₦30,000 (client sends GB but... no — detected NG) ──
  res = makeRes();
  await enquiryController.createEnquiry(
    { body: { package: 'general', channel: 'renewal', detected_country: 'NG' }, headers: {}, socket: {} },
    res
  );
  if (res.statusCode !== 201) throw new Error(`create NG failed: ${res.statusCode} ${JSON.stringify(res.body)}`);
  const ng = res.body;
  console.log('NG enquiry:', ng.enquiryId, '|', ng.bucket, '|', ng.formattedPrice);
  if (ng.bucket !== 'nigeria' || ng.amount !== 30000 || ng.currency !== 'NGN') {
    throw new Error(`Expected nigeria/30000/NGN, got ${ng.bucket}/${ng.amount}/${ng.currency}`);
  }
  if (ng.enquiryId === gb.enquiryId) throw new Error('Enquiry IDs must be unique');
  createdIds.push(ng.enquiryId);

  // ── 3. Invalid package → 400 ──
  res = makeRes();
  await enquiryController.createEnquiry(
    { body: { package: 'premium', channel: 'signup' }, headers: {}, socket: {} },
    res
  );
  if (res.statusCode !== 400) throw new Error(`Expected 400 for invalid package, got ${res.statusCode}`);
  console.log('Invalid package rejected with 400 ✓');

  // ── 4. Admin: list / get / update ──
  res = makeRes();
  await enquiryController.listEnquiries({ query: { page: '1', limit: '10' } }, res);
  if (res.statusCode !== 200 || !Array.isArray(res.body.items)) throw new Error(`list failed: ${res.statusCode}`);
  console.log(`listEnquiries: ${res.body.total} total (limit ${res.body.items.length}) ✓`);

  res = makeRes();
  await enquiryController.getEnquiry({ params: { enquiryId: gb.enquiryId } }, res);
  if (res.statusCode !== 200 || res.body.enquiryId !== gb.enquiryId) throw new Error('getEnquiry failed');
  if (res.body.countrySource !== 'client-ipinfo') {
    throw new Error(`Expected countrySource client-ipinfo, got ${res.body.countrySource}`);
  }
  console.log(`getEnquiry: ${res.body.enquiryId} → ${res.body.country}, ${res.body.formattedPrice} (source: ${res.body.countrySource}) ✓`);

  res = makeRes();
  await enquiryController.getEnquiry({ params: { enquiryId: 'NK-00000000-999' } }, res);
  if (res.statusCode !== 404) throw new Error(`Expected 404 for unknown ID, got ${res.statusCode}`);
  console.log('Unknown enquiry ID → 404 ✓');

  res = makeRes();
  await enquiryController.updateEnquiry(
    { params: { enquiryId: ng.enquiryId }, body: { status: 'contacted', notes: 'Called back — asked about tutor sessions.' } },
    res
  );
  if (res.statusCode !== 200 || res.body.status !== 'contacted') throw new Error('updateEnquiry failed');
  console.log('updateEnquiry: status → contacted, notes saved ✓');

  // ── 5. Cleanup: remove the test records ──
  await cleanup();
  const after = await Enquiry.countDocuments({});
  console.log(`DB now has ${after} enquiries (was ${before})`);
  if (after !== before) throw new Error('Cleanup mismatch — test records left behind!');

  await mongoose.disconnect();
  console.log('\n═══ ALL ENQUIRY FLOW TESTS PASSED ═══');
}

main().catch(async (err) => {
  console.error('TEST FAILED:', err.message);
  try {
    await cleanup();
  } catch { /* best-effort cleanup */ }
  await mongoose.disconnect();
  process.exit(1);
});
