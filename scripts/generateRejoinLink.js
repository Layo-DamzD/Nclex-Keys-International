/**
 * generateRejoinLink.js — generates a fresh single-use 24h invite link to the
 * main student group, prints it. Useful for sending to a specific student
 * the bot can't DM (because she never linked her account).
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });
  const invite = await bot.createChatInviteLink(Number(process.env.GROUP_CHAT_ID), {
    member_limit: 1, // single-use
    expire_date: Math.floor(Date.now() / 1000) + 86400, // 24h
  });
  console.log(invite.invite_link);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
