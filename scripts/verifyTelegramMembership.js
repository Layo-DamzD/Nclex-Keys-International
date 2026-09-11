/**
 * verifyTelegramMembership.js — one-off check of the 8 students' group status.
 * Reports whether each is currently 'member', 'left', 'kicked', or 'administrator'.
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });

  const links = await TelegramLink.find({}, 'telegramUserId name email wasRemoved').lean();
  console.log(`Verifying ${links.length} linked students' membership in group ${process.env.GROUP_CHAT_ID}:`);
  console.log('─'.repeat(80));
  for (const l of links) {
    if (!l.telegramUserId) continue;
    let status = 'UNKNOWN';
    try {
      const m = await bot.getChatMember(Number(process.env.GROUP_CHAT_ID), Number(l.telegramUserId));
      status = m.status;
    } catch (e) {
      status = 'CHECK_FAILED: ' + e.message;
    }
    const name = (l.name || l.email || 'unnamed').slice(0, 28).padEnd(28);
    const tg = String(l.telegramUserId).padEnd(12);
    const flag = l.wasRemoved ? ' [wasRemoved=true]' : '';
    console.log(`  ${name}  tg ${tg}  →  ${status}${flag}`);
    await new Promise((r) => setTimeout(r, 80));
  }
  console.log('─'.repeat(80));
  console.log('Legend:  member=in group now  | left=left voluntarily  | kicked=still banned/removed');
  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
