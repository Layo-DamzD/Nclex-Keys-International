/**
 * reAddSpecificStudent.js — re-add a single student by telegramUserId.
 *
 * 1) Verify the user exists + can be reached (try getChatMember to see status)
 * 2) Lift any ban (idempotent — no-op if not banned)
 * 3) Try to DM them a fresh one-time rejoin link
 * 4) Print membership status before + after
 *
 * Usage:  node scripts/reAddSpecificStudent.js <telegramUserId>
 * Example: node scripts/reAddSpecificStudent.js 6957520718
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const botMongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  const tgUserId = Number(process.argv[2]);
  if (!Number.isFinite(tgUserId) || tgUserId <= 0) {
    console.error('Usage: node scripts/reAddSpecificStudent.js <telegramUserId>');
    process.exit(1);
  }
  const GROUP_CHAT_ID = Number(process.env.GROUP_CHAT_ID);
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });

  await botMongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));

  console.log(`\n── Target user: tg ${tgUserId} ──`);

  // 1) Check current status in the group
  let beforeStatus = 'UNKNOWN';
  try {
    const m = await bot.getChatMember(GROUP_CHAT_ID, tgUserId);
    beforeStatus = m.status;
  } catch (e) {
    beforeStatus = `CHECK_FAILED: ${e.message}`;
  }
  console.log(`Status BEFORE:    ${beforeStatus}`);

  // 2) Lift any ban (idempotent)
  try {
    await bot.unbanChatMember(GROUP_CHAT_ID, tgUserId, { only_if_banned: true });
    console.log('✓ Unban call succeeded');
  } catch (e) {
    console.log(`Unban: ${e.message}`);
  }

  // 3) Try to DM the user a fresh rejoin link
  let inviteLink = null;
  try {
    const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
      member_limit: 1,
      expire_date: Math.floor(Date.now() / 1000) + 86400, // 24h
    });
    inviteLink = invite.invite_link;
    const dmText =
      `🎉 Good news! You've been unbanned from the Nursing Exam Keys International Institute Telegram group.\n\n` +
      `👉 Tap this link to rejoin right now:\n${inviteLink}\n\n` +
      `After you rejoin, please tap the "✅ TAP HERE TO CONNECT" button to link your student account so you don't get removed again. 💪🩺`;
    await bot.sendMessage(tgUserId, dmText);
    console.log(`✓ DM with rejoin link sent to tg ${tgUserId}`);
    console.log(`  Link: ${inviteLink}`);
  } catch (e) {
    console.log(`✗ DM failed: ${e.message}`);
    if (inviteLink) {
      console.log(`  (Rejoin link is still valid — send it manually: ${inviteLink})`);
    }
  }

  // 4) Status after
  let afterStatus = 'UNKNOWN';
  try {
    const m = await bot.getChatMember(GROUP_CHAT_ID, tgUserId);
    afterStatus = m.status;
  } catch (e) {
    afterStatus = `CHECK_FAILED: ${e.message}`;
  }
  console.log(`Status AFTER:     ${afterStatus}`);
  console.log(`\nIf she's 'left', she needs to tap the rejoin link DM'd to her.`);
  console.log(`If she's 'member', she's already back in the group.`);

  await botMongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
