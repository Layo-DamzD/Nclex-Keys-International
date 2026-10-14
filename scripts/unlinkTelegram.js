/**
 * unlinkTelegram.js
 *
 * Deletes the TelegramLink document for a student, so they're treated as
 * unlinked. Used to test the hard-gate / link-required flow on a real
 * student account without having to mess with the bot itself.
 *
 * Usage:
 *   node scripts/unlinkTelegram.js <email>
 *
 * Example:
 *   node scripts/unlinkTelegram.js oluwalayomi2211@gmail.com
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));

(async () => {
  const email = process.argv[2];
  if (!email) {
    console.error('Usage: node scripts/unlinkTelegram.js <email>');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const usersCollection = mongoose.connection.collection('users');

  // Find the server User first
  const user = await usersCollection.findOne({
    email: { $regex: new RegExp('^' + email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') }
  });
  if (!user) {
    console.error(`✖ No User found with email ${email}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`✔ Found User: ${user.name} (${user.email}) — _id: ${user._id}`);

  // Find + delete the TelegramLink document(s)
  const existing = await TelegramLink.find({ userId: user._id }).lean();
  if (existing.length === 0) {
    console.log('ℹ No TelegramLink document exists for this user. They are already unlinked.');
  } else {
    for (const l of existing) {
      console.log(`  Found link: tg ${l.telegramUserId} (linked at ${l.linkedAt}, wasRemoved=${l.wasRemoved})`);
    }
    const res = await TelegramLink.deleteMany({ userId: user._id });
    console.log(`✓ Deleted ${res.deletedCount} TelegramLink document(s).`);
  }

  // Also clear any PendingMember records (just in case)
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));
  // PendingMember doesn't have userId, only telegramUserId — but we have the
  // telegram ids from the links we just deleted. If we found any, clear them.
  const tgIds = existing.map((l) => l.telegramUserId);
  if (tgIds.length > 0) {
    const pendRes = await PendingMember.deleteMany({ telegramUserId: { $in: tgIds } });
    if (pendRes.deletedCount > 0) {
      console.log(`✓ Cleared ${pendRes.deletedCount} PendingMember record(s).`);
    }
  }

  console.log('\n── Done ──');
  console.log(`User: ${user.name} (${user.email})`);
  console.log('TelegramLink: DELETED');
  console.log('PendingMember: CLEARED');
  console.log('\nNext time this user logs in, /api/auth/me will return hasTelegramLink=false');
  console.log('and the client will redirect them to /link-required.');

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
