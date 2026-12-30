/**
 * reAddTelegramStudents.js
 *
 * Re-adds every previously-banned student back into the main Telegram group.
 * Run AFTER unbanAllTelegramUsers.js (which lifted the ban). This script
 * then attempts to physically put them back in the chat.
 *
 * Two strategies per user, in order:
 *
 *   1) bot.addChatMember(GROUP_CHAT_ID, userId)
 *      — Bot API 7.2+ method. Works on supergroups. Directly re-adds the
 *        user IF (a) they were previously a member AND (b) they haven't
 *        blocked the bot. The cleanest "they're back" path — no DM, no
 *        invite link, they just appear in the group.
 *
 *   2) Fallback: createChatInviteLink (1-use, 24h) + DM it to the user
 *      with a short "you were unbanned — tap to rejoin" message.
 *      This is the existing pattern the bot uses for renewal re-adds.
 *
 * After the re-add pass:
 *   - TelegramLink.wasRemoved = false (so the status watcher doesn't re-kick)
 *   - PendingMember records cleared (so the pending-checker doesn't flag
 *     them as overdue the moment they rejoin without linking)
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

  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));

  const bot = new TelegramBot(BOT_TOKEN, { polling: false });

  // Verify bot can reach the group before doing anything
  try {
    const me = await bot.getMe();
    console.log(`Bot identity: @${me.username} (id ${me.id})`);
    const chat = await bot.getChat(GROUP_CHAT_ID);
    console.log(`Target group: "${chat.title}" (type: ${chat.type}, id: ${chat.id})`);
    if (chat.type !== 'supergroup') {
      console.error(`✖ Group is a "${chat.type}", not a supergroup. addChatMember only works on supergroups.`);
      console.error('  Convert the group to a supergroup in Telegram (Group → Manage → Upgrade) and re-run.');
      await mongoose.disconnect();
      process.exit(1);
    }
  } catch (e) {
    console.error('✖ Bot cannot reach the group. Check BOT_TOKEN + GROUP_CHAT_ID + that the bot is an ADMIN with "Add users" right.');
    console.error('  Telegram error:', e.message);
    await mongoose.disconnect();
    process.exit(1);
  }

  // ── Collect every telegramUserId we know about ─────────────────────
  const links = await TelegramLink.find({}, 'telegramUserId telegramUsername email name wasRemoved').lean();
  const pendings = await PendingMember.find({}, 'telegramUserId telegramUsername firstName').lean();

  const linkIds = links.map((l) => l.telegramUserId).filter(Boolean);
  const pendingIds = pendings.map((p) => p.telegramUserId).filter(Boolean);
  const allIds = [...new Set([...linkIds.map(String), ...pendingIds.map(String)])]
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0);

  console.log(`\nFound ${links.length} linked students + ${pendings.length} pending members.`);
  console.log(`Unique telegramUserIds to re-add: ${allIds.length}\n`);

  if (allIds.length === 0) {
    console.log('Nothing to re-add. Exiting.');
    await mongoose.disconnect();
    return;
  }

  // ── Re-add each user ────────────────────────────────────────────────
  let directAdded = 0;
  let inviteSent = 0;
  let failed = 0;
  const failures = [];

  for (const tgUserId of allIds) {
    const linked = links.find((l) => String(l.telegramUserId) === String(tgUserId));
    const pending = pendings.find((p) => String(p.telegramUserId) === String(tgUserId));
    const displayName = (linked && (linked.name || linked.email)) ||
                        (pending && pending.firstName) ||
                        `User ${tgUserId}`;

    // Strategy 1: direct addChatMember
    try {
      // node-telegram-bot-api v0.66+ supports addChatMember. If older
      // version doesn't expose it, fall through to the catch block and use
      // the invite-link fallback.
      const result = await bot.addChatMember(GROUP_CHAT_ID, tgUserId);
      if (result === true) {
        console.log(`✓ Direct re-add OK — ${displayName} (tg ${tgUserId})`);
        directAdded++;
      } else {
        // Telegram returned false — user can't be force-added (blocked bot,
        // privacy settings, etc.). Fall back to invite link.
        throw new Error('addChatMember returned false');
      }
    } catch (addErr) {
      const addMsg = String(addErr.message || addErr);

      // Strategy 2: invite link + DM
      try {
        const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
          member_limit: 1,
          expire_date: Math.floor(Date.now() / 1000) + 86400, // 24h
        });
        const dmText =
          `🎉 Good news! You've been unbanned from the Nursing Exam Keys International Institute Telegram group.\n\n` +
          `👉 Tap this link to rejoin right now:\n${invite.invite_link}\n\n` +
          `Welcome back! 💪🩺`;
        await bot.sendMessage(tgUserId, dmText);
        console.log(`✉️ Invite link DM'd to ${displayName} (tg ${tgUserId}) — ${addMsg.length < 60 ? addMsg : 'user cannot be force-added'}`);
        inviteSent++;
      } catch (dmErr) {
        const dmMsg = String(dmErr.message || dmErr);
        console.log(`✗ ${displayName} (tg ${tgUserId}) — couldn't force-add AND couldn't DM: ${dmMsg}`);
        failed++;
        failures.push({ tgUserId, displayName, addMsg, dmMsg });
      }
    }

    // Tiny pause to avoid Telegram rate-limits
    await new Promise((r) => setTimeout(r, 80));
  }

  // ── Clean up state ────────────────────────────────────────────────
  const clearRes = await TelegramLink.updateMany(
    { wasRemoved: true },
    { $set: { wasRemoved: false, removedAt: null } }
  );
  console.log(`\nCleared wasRemoved flag on ${clearRes.modifiedCount} TelegramLink records.`);

  const pendRes = await PendingMember.deleteMany({});
  console.log(`Cleared ${pendRes.deletedCount} PendingMember records.`);

  console.log('\n── Summary ──');
  console.log(`Directly re-added:   ${directAdded}`);
  console.log(`Invite link DM'd:   ${inviteSent}`);
  console.log(`Failed entirely:   ${failed}`);
  if (failures.length > 0) {
    console.log('\nFailures:');
    for (const f of failures) {
      console.log(`  ${f.displayName} (tg ${f.tgUserId})`);
      console.log(`    add: ${f.addMsg}`);
      console.log(`    dm:  ${f.dmMsg}`);
    }
  }

  await mongoose.disconnect();
  console.log('\nDone.');
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
