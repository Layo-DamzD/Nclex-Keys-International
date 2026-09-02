require('dotenv').config();

const TelegramBot = require('node-telegram-bot-api');
const cron = require('node-cron');
const { connectDB } = require('./services/db');
const TelegramLink = require('./models/TelegramLink');
const User = require('./models/User');
const {
  morningMessages,
  welcomeMessages,
  removedMessages,
  welcomeBackMessages,
} = require('./data/messages');

// ── Config ──
const BOT_TOKEN = process.env.BOT_TOKEN;
const GROUP_CHAT_ID = process.env.GROUP_CHAT_ID;
const MORNING_HOUR_WAT = parseInt(process.env.MORNING_HOUR_WAT, 10) || 8;
const SYNC_INTERVAL_MINUTES = parseInt(process.env.SYNC_INTERVAL_MINUTES, 10) || 30;
const ADMIN_TELEGRAM_ID = process.env.ADMIN_TELEGRAM_ID;
const LINK_DEADLINE_HOURS = 24;

if (!BOT_TOKEN || !GROUP_CHAT_ID) {
  console.error('[FATAL] BOT_TOKEN and GROUP_CHAT_ID are required. Check your .env file.');
  process.exit(1);
}

// ── In-memory pending link tracker ──
// { telegramUserId: { joinedAt: Date, warned: Boolean } }
const pendingMembers = new Map();

// ── Helpers ──
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function notifyAdmin(bot, text) {
  if (!ADMIN_TELEGRAM_ID) return;
  try {
    await bot.sendMessage(Number(ADMIN_TELEGRAM_ID), text);
  } catch (e) {
    console.error('[ADMIN NOTIFY] Failed:', e.message);
  }
}

// ── Initialize Bot ──
const bot = new TelegramBot(BOT_TOKEN, { polling: true });

bot.on('polling_error', (err) => {
  console.error('[POLLING ERROR]', err.message);
});

console.log('[BOT] Polling started...');

// ════════════════════════════════════════
// Connect to DB then start all features
// ════════════════════════════════════════
connectDB().then(async () => {
  console.log('[BOT] Database connected. Starting features...');

  // ════════════════════════════════════════
  // FEATURE 1: Morning Motivational Messages
  // ════════════════════════════════════════
  // WAT is UTC+1. If MORNING_HOUR_WAT=8, that's 07:00 UTC.
  const utcHour = MORNING_HOUR_WAT - 1;
  const cronExpr = `0 ${utcHour} * * *`;

  cron.schedule(cronExpr, async () => {
    try {
      const msg = pickRandom(morningMessages);
      await bot.sendMessage(GROUP_CHAT_ID, msg);
      console.log('[MORNING] Motivational message sent');
    } catch (err) {
      console.error('[MORNING] Failed to send:', err.message);
      await notifyAdmin(bot, `Morning message failed: ${err.message}`);
    }
  });

  console.log(`[MORNING] Scheduled daily at ${MORNING_HOUR_WAT}:00 WAT (${utcHour}:00 UTC)`);

  // ════════════════════════════════════════
  // FEATURE 2: Welcome + Compulsory Linking
  // ════════════════════════════════════════
  bot.on('new_chat_members', async (msg) => {
    if (String(msg.chat.id) !== String(GROUP_CHAT_ID)) return;

    const newMembers = msg.new_chat_members;
    for (const member of newMembers) {
      if (member.id === bot.botId) {
        await bot.sendMessage(GROUP_CHAT_ID,
          '🤖 NCLEX Keys Bot is now active!\n\n' +
          'Daily motivation at ' + MORNING_HOUR_WAT + ':00 AM WAT\n' +
          'Subscription management: auto-kick expired, auto-add renewed\n' +
          'Students must link their account within ' + LINK_DEADLINE_HOURS + 'h or get removed.'
        );
        continue;
      }

      const name = member.first_name || member.username || 'Friend';

      // Check if already linked
      const existingLink = await TelegramLink.findOne({ telegramUserId: member.id });
      if (existingLink) {
        // Already linked — check subscription status
        const user = await User.findById(existingLink.userId).select('name status role').lean();
        if (user && (user.status === 'active' || user.role === 'admin' || user.role === 'superadmin')) {
          // All good, just welcome back quietly
          const welcomeBackFn = pickRandom(welcomeBackMessages);
          await bot.sendMessage(GROUP_CHAT_ID, welcomeBackFn(name));
          console.log(`[WELCOME] Already linked member rejoined: ${name}`);
          continue;
        }
        // Linked but expired — let them stay for now, sync will handle
        console.log(`[WELCOME] Linked but expired member rejoined: ${name}`);
        continue;
      }

      // NOT linked — DM them the welcome + compulsory link instructions
      pendingMembers.set(member.id, { joinedAt: new Date(), warned: false });

      // Send welcome in GROUP (short, just the greeting)
      try {
        await bot.sendMessage(GROUP_CHAT_ID,
          `🎉 Welcome to NCLEX Keys, ${name}!\n\n` +
          `🤖 I just sent you a DM with important instructions — please check your Telegram inbox!`
        );
      } catch (err) {
        console.error(`[WELCOME] Group msg failed for ${name}:`, err.message);
      }

      // Send full welcome + link instructions via DM
      const welcomeFn = pickRandom(welcomeMessages);
      try {
        await bot.sendMessage(member.id, welcomeFn(name));
        console.log(`[WELCOME] DM sent to ${name} (@${member.username || 'no-username'})`);
      } catch (dmErr) {
        // User hasn't started the bot — can't DM them
        console.log(`[WELCOME] Can't DM ${name} (bot not started). Sending in group instead.`);
        try {
          await bot.sendMessage(GROUP_CHAT_ID,
            `⚠️ ${name}, I couldn't DM you! Please:\n\n` +
            `1️⃣ Click the bot name above this message\n` +
            `2️⃣ Tap "Start" to activate the bot\n` +
            `3️⃣ Then send: /link your@email.com\n\n` +
            `⏰ You have ${LINK_DEADLINE_HOURS} hours to link your account or you'll be removed.`,
            { reply_to_message_id: msg.message_id }
          );
        } catch (e2) {
          console.error(`[WELCOME] Fallback group msg also failed:`, e2.message);
        }
      }
    }
  });

  console.log('[WELCOME] Listening for new members (compulsory linking enabled)...');

  // ── Pending member deadline checker (every 5 minutes) ──
  cron.schedule('*/5 * * * *', async () => {
    const now = new Date();
    const warningThreshold = LINK_DEADLINE_HOURS - 6; // Warning at 18h mark (6h left)
    let kicked = 0;
    let warned = 0;

    for (const [tgUserId, data] of pendingMembers.entries()) {
      const hoursSinceJoin = (now - data.joinedAt) / (1000 * 60 * 60);

      // Check if they linked in the meantime
      const link = await TelegramLink.findOne({ telegramUserId: tgUserId });
      if (link) {
        pendingMembers.delete(tgUserId);
        console.log(`[PENDING] ${tgUserId} linked their account — removed from pending list`);
        continue;
      }

      // Time to kick
      if (hoursSinceJoin >= LINK_DEADLINE_HOURS) {
        try {
          await bot.banChatMember(GROUP_CHAT_ID, tgUserId);
          await bot.unbanChatMember(GROUP_CHAT_ID, tgUserId); // Unban so they can rejoin if they link later

          // Try to DM them why
          try {
            await bot.sendMessage(tgUserId,
              `⏰ Your ${LINK_DEADLINE_HOURS}-hour link deadline has expired.\n\n` +
              `You've been removed from the NCLEX Keys group.\n\n` +
              `To rejoin:\n` +
              `1️⃣ Start this bot (tap Start)\n` +
              `2️⃣ Send: /link your@email.com\n` +
              `3️⃣ You'll get an invite link back\n\n` +
              `nclexkeysintl.com 💪`
            );
          } catch (dmErr) {
            // Can't DM, that's fine
          }

          pendingMembers.delete(tgUserId);
          kicked++;
          console.log(`[PENDING] Kicked ${tgUserId} — didn't link within ${LINK_DEADLINE_HOURS}h`);
          await notifyAdmin(bot, `Kicked user ${tgUserId} from group — didn't link within ${LINK_DEADLINE_HOURS}h`);
        } catch (err) {
          console.error(`[PENDING] Failed to kick ${tgUserId}:`, err.message);
        }
        continue;
      }

      // Warning at 6 hours remaining
      if (hoursSinceJoin >= warningThreshold && !data.warned) {
        try {
          await bot.sendMessage(tgUserId,
            `⏰ REMINDER: You have ${Math.ceil(LINK_DEADLINE_HOURS - hoursSinceJoin)} hours left to link your NCLEX Keys account!\n\n` +
            `Send: /link your@email.com\n\n` +
            `If you don't link, you'll be removed from the group.`
          );
          data.warned = true;
          warned++;
        } catch (dmErr) {
          console.log(`[PENDING] Can't warn ${tgUserId} (bot not started)`);
        }
      }
    }

    if (kicked > 0 || warned > 0) {
      console.log(`[PENDING] Check complete: ${warned} warned, ${kicked} kicked. Pending: ${pendingMembers.size}`);
    }
  });

  console.log(`[PENDING] Deadline checker running every 5 min (${LINK_DEADLINE_HOURS}h deadline)`);

  // ════════════════════════════════════════
  // FEATURE 3 & 4: Subscription Sync
  // ════════════════════════════════════════
  async function syncSubscriptions() {
    console.log('[SYNC] Starting subscription sync...');
    let removedCount = 0;
    let addedBackCount = 0;
    let errors = [];

    try {
      const links = await TelegramLink.find({});
      console.log(`[SYNC] Found ${links.length} linked accounts`);

      for (const link of links) {
        try {
          const user = await User.findById(link.userId).select('name email status role').lean();
          if (!user) continue;

          // Skip admins
          if (user.role === 'admin' || user.role === 'superadmin') continue;

          const isExpired = user.status === 'inactive';
          const isActive = user.status === 'active';

          // ── EXPIRED: Remove from group ──
          if (isExpired && !link.wasRemoved) {
            try {
              await bot.banChatMember(GROUP_CHAT_ID, link.telegramUserId);
              await bot.unbanChatMember(GROUP_CHAT_ID, link.telegramUserId);

              link.wasRemoved = true;
              link.removedAt = new Date();
              link.lastSyncAt = new Date();
              await link.save();

              const removeFn = pickRandom(removedMessages);
              await bot.sendMessage(GROUP_CHAT_ID, removeFn(user.name || 'Student'));

              removedCount++;
              console.log(`[SYNC] Removed ${user.name} (${user.email}) — expired`);
            } catch (err) {
              errors.push(`Remove ${user.name}: ${err.message}`);
            }
          }

          // ── RENEWED: Add back to group ──
          if (isActive && link.wasRemoved) {
            try {
              await bot.unbanChatMember(GROUP_CHAT_ID, link.telegramUserId);

              link.wasRemoved = false;
              link.removedAt = null;
              link.lastSyncAt = new Date();
              await link.save();

              // Welcome back in group
              const welcomeBackFn = pickRandom(welcomeBackMessages);
              await bot.sendMessage(GROUP_CHAT_ID, welcomeBackFn(user.name || 'Student'));

              // DM invite link
              try {
                const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
                  member_limit: 1,
                  expire_date: Math.floor(Date.now() / 1000) + 86400,
                });
                await bot.sendMessage(link.telegramUserId,
                  `🎉 Your NCLEX Keys subscription has been renewed!\n\n` +
                  `Welcome back! Click to rejoin the group:\n${invite.invite_link}\n\n` +
                  `See you inside! 💪🩺`
                );
              } catch (dmErr) {
                console.log(`[SYNC] Could not DM ${user.name}: ${dmErr.message}`);
              }

              addedBackCount++;
              console.log(`[SYNC] Re-added ${user.name} (${user.email}) — renewed`);
            } catch (err) {
              errors.push(`Re-add ${user.name}: ${err.message}`);
            }
          }

          // Update sync timestamp
          if (!isExpired && !link.wasRemoved) {
            link.lastSyncAt = new Date();
            await link.save();
          }

        } catch (err) {
          console.error(`[SYNC] Error for link ${link.telegramUserId}:`, err.message);
        }
      }

      console.log(`[SYNC] Done. Removed: ${removedCount}, Re-added: ${addedBackCount}`);

      if (removedCount > 0 || addedBackCount > 0 || errors.length > 0) {
        let report = `Sync Report\nRemoved: ${removedCount}\nRe-added: ${addedBackCount}`;
        if (errors.length > 0) report += '\nErrors:\n' + errors.join('\n');
        await notifyAdmin(bot, report);
      }

    } catch (err) {
      console.error('[SYNC] Fatal:', err.message);
      await notifyAdmin(bot, `Subscription sync crashed: ${err.message}`);
    }
  }

  await syncSubscriptions();
  cron.schedule(`*/${SYNC_INTERVAL_MINUTES} * * * *`, async () => { await syncSubscriptions(); });
  console.log(`[SYNC] Running every ${SYNC_INTERVAL_MINUTES} minutes`);

  // ════════════════════════════════════════
  // COMMAND: /link — Link Telegram to NCLEX account
  // ════════════════════════════════════════
  bot.onText(/\/link\s+(\S+)/, async (msg, match) => {
    const email = match[1].toLowerCase();
    const tgUser = msg.from;
    const chatId = msg.chat.id;
    const isPrivate = msg.chat.type === 'private';

    try {
      const user = await User.findOne({ email }).select('name email status role subscriptionEndDate program').lean();
      if (!user) {
        return bot.sendMessage(chatId,
          `No NCLEX Keys account found with email: ${email}\n\n` +
          `Make sure you're using the same email you signed up with on nclexkeysintl.com.`,
          isPrivate ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      // Admins — link without subscription check
      if (user.role === 'admin' || user.role === 'superadmin') {
        await TelegramLink.findOneAndUpdate(
          { telegramUserId: tgUser.id },
          {
            telegramUserId: tgUser.id,
            telegramUsername: tgUser.username || null,
            userId: user._id,
            email: user.email,
            name: user.name,
            wasRemoved: false,
            removedAt: null,
            linkedAt: new Date(),
            lastSyncAt: new Date(),
          },
          { upsert: true, new: true }
        );
        // Remove from pending if they were there
        pendingMembers.delete(tgUser.id);
        return bot.sendMessage(chatId,
          `Admin account linked successfully! Welcome, ${user.name}! 🛡️`,
          isPrivate ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      // Inactive subscription
      if (user.status !== 'active') {
        return bot.sendMessage(chatId,
          `Hi ${user.name}! We found your account but your subscription is currently inactive.\n\n` +
          `Please renew at nclexkeysintl.com — once active, you'll be automatically added back to the group! 💪`,
          isPrivate ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      // Replace old link if different TG account
      const existingLink = await TelegramLink.findOne({ userId: user._id });
      if (existingLink && existingLink.telegramUserId !== tgUser.id) {
        await TelegramLink.deleteOne({ _id: existingLink._id });
        console.log(`[LINK] Replaced old link for ${email}`);
      }

      // Create/update link
      await TelegramLink.findOneAndUpdate(
        { telegramUserId: tgUser.id },
        {
          telegramUserId: tgUser.id,
          telegramUsername: tgUser.username || null,
          userId: user._id,
          email: user.email,
          name: user.name,
          wasRemoved: false,
          removedAt: null,
          linkedAt: new Date(),
          lastSyncAt: new Date(),
        },
        { upsert: true, new: true }
      );

      // Remove from pending list!
      pendingMembers.delete(tgUser.id);

      bot.sendMessage(chatId,
        `Account linked successfully!\n\n` +
        `Name: ${user.name}\n` +
        `Email: ${user.email}\n` +
        `Program: ${user.program || 'N/A'}\n` +
        `Status: Active ✅\n\n` +
        `Welcome to NCLEX Keys! Your group access is confirmed. 🎉💪`,
        isPrivate ? {} : { reply_to_message_id: msg.message_id }
      );

      // If they were kicked before, send them a group invite
      if (existingLink && existingLink.wasRemoved) {
        try {
          const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
            member_limit: 1,
            expire_date: Math.floor(Date.now() / 1000) + 86400,
          });
          await bot.sendMessage(tgUser.id,
            `You're back in! Click to rejoin the NCLEX Keys group:\n${invite.invite_link}`
          );
        } catch (e) { /* ignore */ }
      }

      console.log(`[LINK] ${tgUser.first_name} linked to ${user.email}`);

    } catch (err) {
      console.error('[LINK] Error:', err.message);
      bot.sendMessage(chatId, 'Something went wrong. Please try again.',
        isPrivate ? {} : { reply_to_message_id: msg.message_id }
      );
    }
  });

  console.log('[CMD] /link registered');

  // ════════════════════════════════════════
  // COMMAND: /start — Handle bot start
  // ════════════════════════════════════════
  bot.onText(/\/start/, async (msg) => {
    if (msg.chat.type !== 'private') return;
    await bot.sendMessage(msg.chat.id,
      `Welcome to NCLEX Keys Bot! 👋\n\n` +
      `Here's what I can do:\n\n` +
      `🔗 /link your@email.com — Link your NCLEX Keys account\n` +
      `📋 /status — Check your subscription & group access\n\n` +
      `If you were just added to the NCLEX Keys group, you MUST link your account within ${LINK_DEADLINE_HOURS} hours using /link or you'll be removed.`
    );
  });

  // ════════════════════════════════════════
  // COMMAND: /status
  // ════════════════════════════════════════
  bot.onText(/\/status/, async (msg) => {
    const tgUser = msg.from;
    const chatId = msg.chat.id;

    try {
      const link = await TelegramLink.findOne({ telegramUserId: tgUser.id });
      if (!link) {
        return bot.sendMessage(chatId,
          'No account linked yet. Use /link your@email.com to connect.',
          msg.chat.type === 'private' ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      const user = await User.findById(link.userId).select('name email status subscriptionEndDate program role').lean();
      if (!user) {
        return bot.sendMessage(chatId, 'Linked account not found. Please re-link with /link');
      }

      const expiryStr = user.subscriptionEndDate
        ? new Date(user.subscriptionEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
        : 'N/A';

      bot.sendMessage(chatId,
        `Your NCLEX Keys Status\n\n` +
        `Name: ${user.name}\n` +
        `Email: ${user.email}\n` +
        `Program: ${user.program || 'N/A'}\n` +
        `Subscription: ${user.status === 'active' ? '✅' : '❌'} ${user.status.toUpperCase()}\n` +
        `Expires: ${expiryStr}\n` +
        `Group Access: ${link.wasRemoved ? 'Removed' : 'In group'}\n\n` +
        (user.status === 'active' ? 'All set! Keep grinding! 💪' : 'Renew at nclexkeysintl.com to regain access.'),
        msg.chat.type === 'private' ? {} : { reply_to_message_id: msg.message_id }
      );
    } catch (err) {
      console.error('[STATUS] Error:', err.message);
    }
  });

  console.log('[CMD] /status registered');

  // ════════════════════════════════════════
  // COMMAND: /sync — Admin manual trigger
  // ════════════════════════════════════════
  bot.onText(/\/sync/, async (msg) => {
    if (!ADMIN_TELEGRAM_ID || msg.from.id !== Number(ADMIN_TELEGRAM_ID)) return;
    await bot.sendMessage(msg.chat.id, 'Running manual subscription sync...');
    await syncSubscriptions();
    await bot.sendMessage(msg.chat.id, 'Sync complete!');
  });

  // ════════════════════════════════════════
  // COMMAND: /pending — Admin view pending members
  // ════════════════════════════════════════
  bot.onText(/\/pending/, async (msg) => {
    if (!ADMIN_TELEGRAM_ID || msg.from.id !== Number(ADMIN_TELEGRAM_ID)) return;
    if (pendingMembers.size === 0) {
      return bot.sendMessage(msg.chat.id, 'No pending members right now.');
    }
    let text = `Pending Members (${pendingMembers.size})\n\n`;
    const now = new Date();
    for (const [tgId, data] of pendingMembers.entries()) {
      const hoursLeft = Math.max(0, LINK_DEADLINE_HOURS - (now - data.joinedAt) / (1000 * 60 * 60));
      text += `TG User ${tgId}: ${hoursLeft.toFixed(1)}h remaining${data.warned ? ' (warned)' : ''}\n`;
    }
    await bot.sendMessage(msg.chat.id, text);
  });

  console.log('[CMD] /sync and /pending registered (admin only)');

}).catch((err) => {
  console.error('[FATAL] Failed to start:', err.message);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => { console.log('\n[SHUTDOWN]'); bot.stopPolling(); process.exit(0); });
process.on('SIGTERM', () => { console.log('\n[SHUTDOWN]'); bot.stopPolling(); process.exit(0); });
