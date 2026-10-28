/**
 * testLinkTokenEndpoint.js — simulates what the server's createTelegramLinkToken
 * endpoint does. If this works locally, the issue is Vercel-specific (cold start,
 * env vars, function timeout).
 */
const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const crypto = require('crypto');
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));
const TelegramLinkToken = require(path.resolve(__dirname, '../server/models/TelegramLinkToken'));

(async () => {
  console.log('Connecting to MongoDB...');
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.error('✖ MONGO_URI not set in server/.env');
    process.exit(1);
  }
  console.log('URI:', uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
  await mongoose.connect(uri);
  console.log('✓ Connected');

  // Simulate what createTelegramLinkToken does
  console.log('\nSimulating TelegramLinkToken.create()...');
  try {
    const token = crypto.randomBytes(24).toString('hex');
    console.log('Generated token:', token.slice(0, 16) + '...');

    const doc = await TelegramLinkToken.create({
      userId: new mongoose.Types.ObjectId('69cc40acc4f0418f6491c2a6'), // oluwalayomi2211's _id
      token,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
    console.log('✓ TelegramLinkToken created successfully!');
    console.log('  _id:', doc._id);
    console.log('  token:', doc.token.slice(0, 16) + '...');
    console.log('  userId:', doc.userId);
    console.log('  expiresAt:', doc.expiresAt);

    // Clean up — delete the test token
    await TelegramLinkToken.deleteOne({ _id: doc._id });
    console.log('✓ Test token cleaned up');

    // Test the deep-link format
    const TELEGRAM_BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || 'Nclex_keysintlbot';
    const deepLink = `https://t.me/${TELEGRAM_BOT_USERNAME}?start=tk_${token}`;
    console.log('\nDeep link would be:', deepLink);
    console.log('\n✅ Everything works locally. The server endpoint failure is Vercel-specific.');
  } catch (err) {
    console.error('✖ TelegramLinkToken.create() FAILED:', err.message);
    console.error('  Full error:', err);
  }

  await mongoose.disconnect();
})().catch((err) => { console.error('Script failed:', err); process.exit(1); });
