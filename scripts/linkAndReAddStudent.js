/**
 * linkAndReAddStudent.js
 *
 * Manually links a student's telegram account to their server User record
 * AND lifts any ban on them in the main group, so the bot stops auto-kicking
 * them. Used when a student keeps getting banned because they can't figure
 * out how to link their account via the website.
 *
 * Uses ONLY the telegram-bot's mongoose (v7) to avoid BSON version
 * conflicts with the server's mongoose (v9). The server's User collection
 * is queried directly via the native MongoDB driver (no Mongoose User model
 * needed).
 *
 * Usage:
 *   node scripts/linkAndReAddStudent.js <telegramUserId> <email>
 *
 * Example:
 *   node scripts/linkAndReAddStudent.js 6957520718 eeyongmarilyn@gmail.com
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  const tgUserId = Number(process.argv[2]);
  const email = process.argv[3];
  if (!Number.isFinite(tgUserId) || tgUserId <= 0 || !email) {
    console.error('Usage: node scripts/linkAndReAddStudent.js <telegramUserId> <email>');
    console.error('Example: node scripts/linkAndReAddStudent.js 6957520718 eeyongmarilyn@gmail.com');
    process.exit(1);
  }

  const GROUP_CHAT_ID = Number(process.env.GROUP_CHAT_ID);
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);

  // Require AFTER mongoose connects
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });
  const usersCollection = mongoose.connection.collection('users');

  console.log(`\n── Linking tg ${tgUserId} ↔ ${email} ──`);

  // 1) Look up the server User by email (native query)
  const user = await usersCollection.findOne({
    email: { $regex: new RegExp('^' + email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') }
  });
  if (!user) {
    console.error(`✖ No User found with email ${email}`);
    console.error('  (Check spelling — and confirm the student has actually signed up on the website.)');
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`✔ Found User: ${user.name} (${user.email}) — role=${user.role}, status=${user.status}`);

  // 2) Check current group status BEFORE
  let beforeStatus = 'UNKNOWN';
  try {
    const m = await bot.getChatMember(GROUP_CHAT_ID, tgUserId);
    beforeStatus = m.status;
  } catch (e) {
    beforeStatus = `CHECK_FAILED: ${e.message}`;
  }
  console.log(`Group status BEFORE: ${beforeStatus}`);

  // 3) Lift the ban (idempotent)
  try {
    await bot.unbanChatMember(GROUP_CHAT_ID, tgUserId, { only_if_banned: true });
    console.log('✓ unbanChatMember succeeded');
  } catch (e) {
    console.log(`unban: ${e.message}`);
  }

  // 4) Try to fetch their Telegram username
  let tgUsername = null;
  try {
    const chatInfo = await bot.getChat(tgUserId);
    tgUsername = chatInfo.username || null;
    if (tgUsername) console.log(`✔ Telegram username: @${tgUsername}`);
    else console.log('ℹ Telegram user has no @username (private account) — link still works');
  } catch (e) {
    console.log(`ℹ Couldn't fetch Telegram username (${e.message}) — proceeding without it`);
  }

  // 5) Replace any existing TelegramLink for the same userId (so we don't
  //    end up with two links for one student)
  const oldLinkForUser = await TelegramLink.findOne({ userId: user._id, telegramUserId: { $ne: tgUserId } });
  if (oldLinkForUser) {
    await TelegramLink.deleteOne({ _id: oldLinkForUser._id });
    console.log(`✔ Removed stale TelegramLink for ${user.email} (was pointing at tg ${oldLinkForUser.telegramUserId})`);
  }

  // 6) Create / update the TelegramLink
  await TelegramLink.findOneAndUpdate(
    { telegramUserId: tgUserId },
    {
      $set: {
        telegramUserId: tgUserId,
        telegramUsername: tgUsername,
        userId: user._id,
        email: user.email,
        name: user.name,
        wasRemoved: false,
        removedAt: null,
        linkedAt: new Date(),
        lastSyncAt: new Date(),
        lastRenewNudgeAt: null,
      },
    },
    { upsert: true }
  );
  console.log(`✔ TelegramLink created/updated: tg ${tgUserId} ↔ ${user.email}`);

  // 7) Clear any PendingMember record (so the pending-checker doesn't re-flag them)
  const pendRes = await PendingMember.deleteMany({ telegramUserId: tgUserId });
  if (pendRes.deletedCount > 0) {
    console.log(`✔ Cleared ${pendRes.deletedCount} PendingMember record(s) for tg ${tgUserId}`);
  }

  // 8) Generate a fresh rejoin link + DM the user
  try {
    const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
      member_limit: 1,
      expire_date: Math.floor(Date.now() / 1000) + 86400, // 24h
    });
    const dmText =
      `🎉 Welcome to Nursing Exam Keys, ${user.name}! 🩺\n\n` +
      `✅ Your account is now connected: ${user.email}\n\n` +
      `👉 Tap this link to (re)join the Telegram group:\n${invite.invite_link}\n\n` +
      `Your spot in the group is now locked in — no further action needed. 💪`;
    await bot.sendMessage(tgUserId, dmText);
    console.log(`✓ DM with rejoin link sent to tg ${tgUserId}`);
    console.log(`  Rejoin link: ${invite.invite_link}`);
  } catch (e) {
    console.log(`✗ DM failed: ${e.message}`);
    console.log('  (Link is still created — user just needs to tap the website Join button to get back in.)');
  }

  // 9) Verify status AFTER
  let afterStatus = 'UNKNOWN';
  try {
    const m = await bot.getChatMember(GROUP_CHAT_ID, tgUserId);
    afterStatus = m.status;
  } catch (e) {
    afterStatus = `CHECK_FAILED: ${e.message}`;
  }
  console.log(`\nGroup status AFTER:  ${afterStatus}`);

  console.log(`\n── Done ──`);
  console.log(`User:    ${user.name} (${user.email})`);
  console.log(`TG id:   ${tgUserId}`);
  console.log(`Linked:  ✓ (TelegramLink document created)`);
  console.log(`Banned:  ${beforeStatus === 'kicked' ? 'lifted' : 'was not banned'}`);
  console.log(`In group: ${afterStatus === 'member' ? 'YES ✓' : 'NO (she needs to tap the rejoin link DM\u2019d to her)'}`);

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
