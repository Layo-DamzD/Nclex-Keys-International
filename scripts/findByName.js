/**
 * findByName.js — search User + TelegramLink by name (case-insensitive,
 * matches any substring). Used to find email of a student the admin only
 * knows by name.
 *
 * Usage: node scripts/findByName.js <name1> [name2] [name3] ...
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));

(async () => {
  const names = process.argv.slice(2);
  if (names.length === 0) {
    console.error('Usage: node scripts/findByName.js <name1> [name2] ...');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const usersCollection = mongoose.connection.collection('users');

  for (const name of names) {
    console.log(`\n══════════════════════════════════════════════════════════════════`);
    console.log(`  SEARCH: "${name}"`);
    console.log(`══════════════════════════════════════════════════════════════════`);
    const re = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    // Users collection
    const users = await usersCollection.find({
      $or: [{ name: re }, { email: re }],
    }).toArray();
    console.log(`  Users matching "${name}" (${users.length}):`);
    for (const u of users) {
      console.log(`    ${u.name}  |  ${u.email}  |  role=${u.role}  |  status=${u.status}`);
    }

    // TelegramLink (already linked)
    const links = await TelegramLink.find({
      $or: [{ name: re }, { email: re }],
    }).lean();
    console.log(`  TelegramLink matching "${name}" (${links.length}):`);
    for (const l of links) {
      console.log(`    ${l.name}  |  ${l.email}  |  tg ${l.telegramUserId}  |  wasRemoved=${l.wasRemoved}`);
    }
  }

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
