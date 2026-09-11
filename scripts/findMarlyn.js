/**
 * findMarlyn.js — searches TelegramLink + PendingMember + server User for
 * anyone matching "merilyn" / "merlin" / "mers" / "kitchens" / "kitches"
 * (loose match — name OR email OR telegram username), then checks their
 * current group membership status.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
// Two separate mongoose instances (telegram-bot uses its own, server uses
// its own) — open BOTH so models bound to each work. They share the same
// MongoDB connection string, just different connection pools.
const serverMongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));
const botMongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  await Promise.all([
    serverMongoose.connect(uri),
    botMongoose.connect(uri),
  ]);
  // Require AFTER connect so models bind to their respective active connection
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));
  const User = require(path.resolve(__dirname, '../server/models/user'));
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });

  // Search terms — match ANY of these substrings (case-insensitive)
  const terms = ['merilyn', 'merlin', 'mers', 'kitchens', 'kitches', 'merlynn', 'maryln', 'merly'];
  // (build the OR clause properly for each model)
  const buildOr = (extra = []) => {
    const ors = [];
    for (const t of terms) {
      const re = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      ors.push({ name: re });
      ors.push({ email: re });
      ors.push({ telegramUsername: re });
      if (extra.length) for (const e of extra) ors.push({ [e]: re });
    }
    return ors;
  };

  console.log(`Searching for name/email/username matching any of: ${terms.join(', ')}\n`);

  const links = await TelegramLink.find({ $or: buildOr() }).lean();
  const pendings = await PendingMember.find({ $or: buildOr(['firstName']) }).lean();
  const users = await User.find({ $or: buildOr() }).select('name email role status program').lean();

  console.log('── TelegramLink matches ──');
  if (links.length === 0) console.log('(none)');
  for (const l of links) {
    console.log(`  ${l.name || '(no name)'}  |  ${l.email}  |  tg ${l.telegramUserId}  |  tgUsername=${l.telegramUsername || '—'}  |  wasRemoved=${l.wasRemoved}`);
  }

  console.log('\n── PendingMember matches ──');
  if (pendings.length === 0) console.log('(none)');
  for (const p of pendings) {
    console.log(`  ${p.firstName || '(no name)'}  |  tg ${p.telegramUserId}  |  tgUsername=${p.telegramUsername || '—'}  |  warned=${p.warned}  |  reminders=${p.reminderCount}`);
  }

  console.log('\n── User (server) matches ──');
  if (users.length === 0) console.log('(none)');
  for (const u of users) {
    console.log(`  ${u.name}  |  ${u.email}  |  role=${u.role}  |  status=${u.status}  |  program=${u.program || '—'}`);
  }

  // Now check group membership for every linked tgUserId found
  const allTgIds = [...new Set([
    ...links.map((l) => l.telegramUserId),
    ...pendings.map((p) => p.telegramUserId),
  ])].filter(Boolean).map(Number).filter((n) => n > 0);

  if (allTgIds.length > 0) {
    console.log('\n── Current group membership status ──');
    for (const tg of allTgIds) {
      let status = 'UNKNOWN';
      try {
        const m = await bot.getChatMember(Number(process.env.GROUP_CHAT_ID), tg);
        status = m.status;
      } catch (e) {
        status = 'CHECK_FAILED: ' + e.message;
      }
      const linked = links.find((l) => Number(l.telegramUserId) === tg);
      const name = (linked && (linked.name || linked.email)) || 'unknown';
      console.log(`  ${name}  |  tg ${tg}  →  ${status}`);
      await new Promise((r) => setTimeout(r, 100));
    }
  } else {
    console.log('\nNo telegramUserIds found for matched users — cannot check membership.');
  }

  // Helpful: dump ALL students if nothing matched, so user can spot the
  // name themselves
  if (links.length === 0 && pendings.length === 0 && users.length === 0) {
    console.log('\n── NO MATCHES FOUND. Dumping all TelegramLink records so you can spot her: ──');
    const all = await TelegramLink.find({}).lean();
    for (const l of all) {
      console.log(`  ${l.name || '(no name)'}  |  ${l.email}  |  tg ${l.telegramUserId}  |  tgUsername=${l.telegramUsername || '—'}`);
    }
  }

  await Promise.all([
    serverMongoose.disconnect(),
    botMongoose.disconnect(),
  ]);
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
