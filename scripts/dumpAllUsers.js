/**
 * dumpAllUsers.js — dump every student User (server-side) + every TelegramLink
 * so the admin can spot "Marlyn / Mers / Kitchens" by name or email by hand
 * (the regex search didn't catch her — her name might be spelled differently).
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const serverMongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));
const botMongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));

(async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  await Promise.all([serverMongoose.connect(uri), botMongoose.connect(uri)]);
  const User = require(path.resolve(__dirname, '../server/models/user'));
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));

  console.log('═══ ALL STUDENT USERS (server side) ═══');
  const students = await User.find({ role: { $in: ['student'] }, status: 'active' })
    .select('name email program subscriptionEndDate createdAt')
    .sort({ createdAt: -1 })
    .lean();
  console.log(`Total active students: ${students.length}\n`);
  for (const s of students) {
    console.log(`  ${String(s.name || '(no name)').slice(0, 30).padEnd(30)}  ${s.email}`);
  }

  console.log('\n═══ ALL TELEGRAM LINKS ═══');
  const links = await TelegramLink.find({}).lean();
  console.log(`Total linked: ${links.length}\n`);
  for (const l of links) {
    console.log(`  ${String(l.name || '(no name)').slice(0, 30).padEnd(30)}  ${l.email}  | tg ${l.telegramUserId}  | wasRemoved=${l.wasRemoved}`);
  }

  console.log('\n═══ ALL PENDING MEMBERS ═══');
  const pendings = await PendingMember.find({}).lean();
  console.log(`Total pending: ${pendings.length}\n`);
  for (const p of pendings) {
    console.log(`  ${String(p.firstName || '(no name)').slice(0, 30).padEnd(30)}  tg ${p.telegramUserId}  | username=${p.telegramUsername || '—'}`);
  }

  await Promise.all([serverMongoose.disconnect(), botMongoose.disconnect()]);
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
