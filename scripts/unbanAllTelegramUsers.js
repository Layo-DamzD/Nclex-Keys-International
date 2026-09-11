/**
 * unbanAllTelegramUsers.js
 *
 * Lifts every chat-member ban the bot has ever issued in the main student
 * group. Safe to re-run — calling unbanChatMember on a user who isn't
 * banned is a no-op on Telegram's side.
 *
 * Sources of telegramUserId to unban:
 *   1) TelegramLink collection (every linked student — includes those
 *      previously kicked via ban+unban when their subscription expired)
 *   2) PendingMember collection (students who joined the group but never
 *      linked their account within the deadline and were removed)
 *
 * After the unban pass, the script also clears each TelegramLink's
 * `wasRemoved` flag so the status watcher doesn't try to re-kick them on
 * the next sync cycle (they get a clean slate and can rejoin by tapping
 * the connect button).
 *
 * Env: reads BOT_TOKEN + GROUP_CHAT_ID + MONGO_URI from telegram-bot/.env
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  const BOT_TOKEN = process.env.BOT_TOKEN;
  const GROUP_CHAT_ID = Number(process.env.GROUP_CHAT_ID);
  const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!BOT_TOKEN || !GROUP_CHAT_ID || !MONGO_URI) {
    console.error('✖ Missing env — need BOT_TOKEN, GROUP_CHAT_ID, MONGO_URI in telegram-bot/.env');
    process.exit(1);
  }

  console.log('Connecting to MongoDB…');
  await mongoose.connect(MONGO_URI);

  // Load models from the telegram-bot directory (they use the same DB)
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));

  const bot = new TelegramBot(BOT_TOKEN, { polling: false });

  // ── Collect every telegramUserId we know about ─────────────────────
  const linkIds = await TelegramLink.distinct('telegramUserId');
  const pendingIds = await PendingMember.distinct('telegramUserId');
  const allIds = [...new Set([...linkIds.map(String), ...pendingIds.map(String)])]
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0);

  console.log(`\nFound ${linkIds.length} linked students, ${pendingIds.length} pending members.`);
  console.log(`Total unique telegramUserIds to unban: ${allIds.length}`);

  if (allIds.length === 0) {
    console.log('Nothing to unban. Exiting.');
    await mongoose.disconnect();
    return;
  }

  // ── Unban each user ────────────────────────────────────────────────
  let ok = 0;
  let alreadyOk = 0;
  let failed = 0;
  const failures = [];

  for (const tgUserId of allIds) {
    try {
      // Telegram: unbanChatMember lifts the ban. If user_only_if_banned
      // isn't supported on the bot lib version, calling unban on a non-
      // banned user still returns 200 (no-op).
      await bot.unbanChatMember(GROUP_CHAT_ID, tgUserId, { only_if_banned: true });
      ok++;
      process.stdout.write('.');
    } catch (err) {
      const msg = String(err.message || err);
      // Telegram returns 400 "user is not a member" or "user not found"
      // when there's nothing to unban — treat as success (already clear).
      if (/not a member|not found|user is not a member|USER_NOT_PARTICIPANT|CHAT_ADMIN_REQUIRED/i.test(msg)) {
        alreadyOk++;
        process.stdout.write('o');
      } else {
        failed++;
        failures.push({ tgUserId, msg });
        process.stdout.write('x');
      }
    }
    // Tiny pause to avoid Telegram rate-limits (30 req/sec is the limit,
    // but bulk unban ops can trip flood control on big groups).
    await new Promise((r) => setTimeout(r, 50));
  }
  console.log('');

  // ── Clear wasRemoved flags so the status watcher doesn't re-kick ──
  const clearRes = await TelegramLink.updateMany(
    { wasRemoved: true },
    { $set: { wasRemoved: false, removedAt: null } }
  );
  console.log(`Cleared wasRemoved flag on ${clearRes.modifiedCount} TelegramLink records.`);

  // ── Clear pending reminders so the pending-checker doesn't immediately
  // re-flag them as overdue. They'll be re-added to PendingMember cleanly
  // if they rejoin without linking.
  const pendRes = await PendingMember.deleteMany({});
  console.log(`Cleared ${pendRes.deletedCount} PendingMember records.`);

  console.log('\n── Summary ──');
  console.log(`Unbanned successfully:    ${ok}`);
  console.log(`Already not banned:      ${alreadyOk}`);
  console.log(`Failed:                   ${failed}`);
  if (failures.length > 0) {
    console.log('\nFailures:');
    for (const f of failures.slice(0, 20)) {
      console.log(`  ${f.tgUserId}: ${f.msg}`);
    }
    if (failures.length > 20) console.log(`  ... and ${failures.length - 20} more`);
  }

  await mongoose.disconnect();
  console.log('\nDone.');
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
