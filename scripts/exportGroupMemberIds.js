/**
 * exportGroupMemberIds.js
 *
 * Exports every Telegram user ID currently in the main student group.
 *
 * Telegram Bot API does NOT have a clean "list all members" endpoint —
 * this is deliberate, to protect group member privacy. There are 3 ways
 * a bot can discover member IDs:
 *
 *   1) getChatAdministrators — only returns admins (small set)
 *   2) getChatMembersCount — returns just the COUNT, not the IDs
 *   3) The official "list all members" route: use the MTProto API (userbot)
 *      — requires a user account, NOT a bot account. Big hassle.
 *
 * What we DO have on the bot's side (and what this script uses):
 *   - Every student who has EVER interacted with the bot (started it, sent
 *     /link, /status, etc.) is logged in the TelegramLink + PendingMember
 *     collections. That's our actual "known students" list.
 *   - getChatMember(chatId, userId) can verify whether each known user is
 *     currently in the group (member/left/kicked/administrator).
 *
 * So this script does the following:
 *   1. Pulls every telegramUserId from TelegramLink + PendingMember
 *   2. For each, calls getChatMember to check their current status
 *   3. Writes the result to a CSV at scripts/group-members-export.csv
 *      with columns: telegramUserId, name, email, status, telegramUsername
 *
 * Output: a CSV file you can open in Excel / Google Sheets.
 *
 * Usage:
 *   node scripts/exportGroupMemberIds.js
 */
const path = require('node:path');
const fs = require('node:fs');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  const GROUP_CHAT_ID = Number(process.env.GROUP_CHAT_ID);
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);

  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });

  // 1) Get the bot's identity + group info
  const me = await bot.getMe();
  console.log(`Bot: @${me.username} (id ${me.id})`);

  const chat = await bot.getChat(GROUP_CHAT_ID);
  console.log(`Group: "${chat.title}" (id ${chat.id}, type: ${chat.type})`);

  let memberCount;
  try {
    memberCount = await bot.getChatMemberCount(GROUP_CHAT_ID);
    console.log(`Telegram reports ${memberCount} total members in the group (including bots + admins).\n`);
  } catch (e) {
    console.log(`Couldn't get member count: ${e.message}\n`);
  }

  // 2) Collect every telegramUserId the bot knows about (from DB)
  const links = await TelegramLink.find({}).lean();
  const pendings = await PendingMember.find({}).lean();

  const linkIds = links.map((l) => l.telegramUserId).filter(Boolean);
  const pendingIds = pendings.map((p) => p.telegramUserId).filter(Boolean);
  const allIds = [...new Set([...linkIds.map(String), ...pendingIds.map(String)])]
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0);

  console.log(`Found ${links.length} linked students + ${pendings.length} pending members in DB.`);
  console.log(`Unique telegramUserIds to verify: ${allIds.length}\n`);
  console.log('Checking group membership for each (this may take a few seconds)…\n');

  // 3) For each user, check their actual current status in the group
  const results = [];
  let inGroup = 0, notInGroup = 0, unknown = 0;
  for (const tgUserId of allIds) {
    const linked = links.find((l) => Number(l.telegramUserId) === tgUserId);
    const pending = pendings.find((p) => Number(p.telegramUserId) === tgUserId);

    const name = (linked && (linked.name || linked.email)) ||
                 (pending && pending.firstName) ||
                 'unknown';
    const email = (linked && linked.email) || '';
    const tgUsername = (linked && linked.telegramUsername) ||
                       (pending && pending.telegramUsername) || '';

    let status = 'UNKNOWN';
    try {
      const m = await bot.getChatMember(GROUP_CHAT_ID, tgUserId);
      status = m.status; // member | administrator | creator | left | kicked | restricted
    } catch (e) {
      status = 'CHECK_FAILED';
      unknown++;
    }

    if (status === 'member' || status === 'administrator' || status === 'creator') inGroup++;
    else notInGroup++;

    results.push({ tgUserId, name, email, status, tgUsername });
    process.stdout.write('.');
  }
  console.log('');

  // 4) Write to CSV
  const csvPath = path.resolve(__dirname, 'group-members-export.csv');
  const csvLines = ['telegramUserId,name,email,groupStatus,telegramUsername'];
  for (const r of results) {
    // Escape any commas in name/email by wrapping in quotes
    const safe = (s) => `"${String(s || '').replace(/"/g, '""')}"`;
    csvLines.push([
      r.tgUserId,
      safe(r.name),
      safe(r.email),
      r.status,
      safe(r.tgUsername),
    ].join(','));
  }
  fs.writeFileSync(csvPath, csvLines.join('\n') + '\n');

  // 5) Print summary
  console.log('\n── Summary ──');
  console.log(`In group now (member/admin):   ${inGroup}`);
  console.log(`Not in group (left/kicked):    ${notInGroup}`);
  if (unknown > 0) console.log(`Status check failed:           ${unknown}`);
  console.log(`\n✓ CSV exported to: ${csvPath}`);
  console.log('   Open it in Excel / Google Sheets / Numbers.');

  // 6) Also print the IDs of everyone currently in the group (for quick copy/paste)
  const inGroupIds = results
    .filter((r) => r.status === 'member' || r.status === 'administrator' || r.status === 'creator')
    .map((r) => r.tgUserId);
  console.log(`\n── Telegram IDs of all users currently in the group ──`);
  console.log(inGroupIds.join('\n'));

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
