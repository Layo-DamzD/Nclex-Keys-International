const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));
(async () => {
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });
  // No member_limit + no expire_date = PERMANENT + UNLIMITED uses
  const invite = await bot.createChatInviteLink(Number(process.env.GROUP_CHAT_ID), {});
  console.log(invite.invite_link);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
