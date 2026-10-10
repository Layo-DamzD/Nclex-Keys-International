/**
 * diagnoseStudent.js
 *
 * Diagnoses why the bot might be removing a specific student.
 * Pass a telegram user ID, get a full report:
 *   1. TelegramLink record (if any) — link status, wasRemoved, etc.
 *   2. PendingMember record (if any) — joined at, reminder count
 *   3. Server User record (if linked) — status, role, subscriptionEndDate
 *   4. Group membership status (member / left / kicked / admin)
 *
 * Identifies the most likely reason the bot keeps removing them.
 *
 * Usage:
 *   node scripts/diagnoseStudent.js <telegramUserId>
 */
const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../telegram-bot/node_modules/mongoose'));
const TelegramBot = require(path.resolve(__dirname, '../telegram-bot/node_modules/node-telegram-bot-api'));

(async () => {
  const tgUserId = Number(process.argv[2]);
  if (!Number.isFinite(tgUserId) || tgUserId <= 0) {
    console.error('Usage: node scripts/diagnoseStudent.js <telegramUserId>');
    console.error('Example: node scripts/diagnoseStudent.js 1602987527');
    process.exit(1);
  }

  const GROUP_CHAT_ID = Number(process.env.GROUP_CHAT_ID);
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const TelegramLink = require(path.resolve(__dirname, '../telegram-bot/models/TelegramLink'));
  const PendingMember = require(path.resolve(__dirname, '../telegram-bot/models/PendingMember'));
  const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: false });
  const usersCollection = mongoose.connection.collection('users');

  console.log(`\n═══════════════════════════════════════════════════════════════════`);
  console.log(`  DIAGNOSTIC REPORT — telegram user id ${tgUserId}`);
  console.log(`═══════════════════════════════════════════════════════════════════\n`);

  // 1) TelegramLink
  console.log('── 1. TelegramLink record ──');
  const link = await TelegramLink.findOne({ telegramUserId: tgUserId }).lean();
  if (!link) {
    console.log('  ✗ NOT FOUND in TelegramLink collection.');
    console.log('  → This means the student has NEVER successfully linked her account.');
    console.log('  → She probably joined the group but never tapped the Connect button.');
    console.log('  → The 24h connect deadline kicked in and the bot auto-removed her.');
  } else {
    console.log(`  ✓ Found:        ${link.name || '(no name)'}  <${link.email}>`);
    console.log(`  userId:         ${link.userId}`);
    console.log(`  wasRemoved:     ${link.wasRemoved}`);
    console.log(`  removedAt:      ${link.removedAt || '—'}`);
    console.log(`  linkedAt:       ${link.linkedAt}`);
    console.log(`  lastSyncAt:     ${link.lastSyncAt || '—'}`);
    console.log(`  telegramUsername: ${link.telegramUsername || '(no @username)'}`);
  }

  // 2) PendingMember
  console.log('\n── 2. PendingMember record ──');
  const pending = await PendingMember.findOne({ telegramUserId: tgUserId }).lean();
  if (!pending) {
    console.log('  ✗ NOT FOUND in PendingMember.');
    console.log('  → Either she never joined the group as a "pending" member, OR');
    console.log('  → she joined + linked, OR she was kicked + PendingMember cleared.');
  } else {
    const joinedAt = new Date(pending.joinedAt);
    const hoursSince = (Date.now() - joinedAt.getTime()) / (1000 * 60 * 60);
    console.log(`  ✓ Found`);
    console.log(`  joinedAt:           ${pending.joinedAt}  (${hoursSince.toFixed(1)}h ago)`);
    console.log(`  warned:            ${pending.warned}`);
    console.log(`  reminderCount:     ${pending.reminderCount}`);
    console.log(`  lastRemindedAt:    ${pending.lastRemindedAt || '—'}`);
    console.log(`  firstName:         ${pending.firstName || '—'}`);
    console.log(`  tgUsername:         ${pending.telegramUsername || '—'}`);
    if (hoursSince > 24) {
      console.log(`  ⚠ DEADLINE PASSED — bot will kick her on next pending-check cycle.`);
    }
  }

  // 3) Server User (only if linked)
  console.log('\n── 3. Server User record ──');
  if (link && link.userId) {
    const user = await usersCollection.findOne({ _id: link.userId });
    if (!user) {
      console.log('  ✗ User referenced by TelegramLink.userId does NOT exist!');
      console.log('  → This is a serious data integrity problem. The TelegramLink document');
      console.log('  → points at a User._id that has been deleted.');
    } else {
      console.log(`  ✓ Found:        ${user.name}  <${user.email}>`);
      console.log(`  role:           ${user.role}`);
      console.log(`  status:         ${user.status}`);
      console.log(`  program:        ${user.program || '—'}`);
      console.log(`  subscriptionEndDate: ${user.subscriptionEndDate || '—'}`);
      console.log(`  subscriptionExpiredAt: ${user.subscriptionExpiredAt || '—'}`);
      console.log(`  paymentStatus:  ${user.paymentStatus}`);
      const daysToExpiry = user.subscriptionEndDate
        ? Math.ceil((new Date(user.subscriptionEndDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : null;
      if (daysToExpiry !== null) {
        if (daysToExpiry < 0) console.log(`  ⚠ SUBSCRIPTION EXPIRED ${-daysToExpiry} days ago — bot will kick her.`);
        else if (daysToExpiry <= 3) console.log(`  ⏳ Subscription expires in ${daysToExpiry} day(s).`);
        else console.log(`  ✓ Subscription valid for ${daysToExpiry} more day(s).`);
      }
    }
  } else if (link) {
    console.log('  (TelegramLink has no userId — incomplete link record)');
  } else {
    console.log('  (Cannot look up — student has no TelegramLink record)');
  }

  // 4) Group membership
  console.log('\n── 4. Group membership status ──');
  let status = 'UNKNOWN';
  try {
    const m = await bot.getChatMember(GROUP_CHAT_ID, tgUserId);
    status = m.status;
  } catch (e) {
    status = `CHECK_FAILED: ${e.message}`;
  }
  console.log(`  Current status in "${(await bot.getChat(GROUP_CHAT_ID)).title}": ${status}`);

  // 5) Diagnosis
  console.log('\n── 5. Diagnosis ──');
  let diagnosis = 'Cannot determine — incomplete data.';
  if (!link && pending) {
    diagnosis = 'Student joined the group but never tapped the Connect button to link her account. ' +
               'Bot will auto-remove her after 24h. SOLUTION: tap "✅ TAP HERE TO CONNECT" in her DM from the bot, or log into nclexkeysintl.com and tap the green "Join Telegram Group" button.';
  } else if (!link && !pending) {
    diagnosis = 'Student has NO record in our DB at all — she either hasn\'t joined the group yet, or she joined before the bot was watching. Need her email to manually link her.';
  } else if (link && link.wasRemoved) {
    diagnosis = 'Student IS linked but her wasRemoved flag is still true. Bot may try to re-kick her. SOLUTION: clear the wasRemoved flag + unban her (use scripts/linkAndReAddStudent.js).';
  } else if (link) {
    const user = link.userId ? await usersCollection.findOne({ _id: link.userId }) : null;
    if (user && user.status === 'inactive') {
      diagnosis = 'Student IS linked but her server-side status is "inactive" (subscription expired or account deactivated). Bot\'s status watcher will keep kicking her until she renews. SOLUTION: renew her subscription at nclexkeysintl.com, then run scripts/linkAndReAddStudent.js to clear the flag + re-add her.';
    } else if (status === 'kicked') {
      diagnosis = 'Student is linked but currently BANNED in the group (kicked). SOLUTION: run scripts/linkAndReAddStudent.js <tg> <email> to lift the ban + DM her a rejoin link.';
    } else if (status === 'left') {
      diagnosis = 'Student is linked but has LEFT the group (not banned — she left voluntarily OR was unbanned and hasn\'t rejoined). SOLUTION: run scripts/linkAndReAddStudent.js <tg> <email> to DM her a rejoin link.';
    } else if (status === 'member') {
      diagnosis = '✓ Student is linked AND in the group. No action needed.';
    } else {
      diagnosis = `Linked but group status is "${status}" — investigate.`;
    }
  }
  console.log(`  ${diagnosis}\n`);

  await mongoose.disconnect();
})().catch((err) => { console.error('✖ Script failed:', err); process.exit(1); });
