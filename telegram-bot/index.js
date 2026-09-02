require('dotenv').config();

const TelegramBot = require('node-telegram-bot-api');
const cron = require('node-cron');
const { connectDB, getDB } = require('./services/db');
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
const MORNING_HOUR_WAT = parseInt(process.env.MORNING_HOUR_WAT, 10) || 7;
const SYNC_INTERVAL_MINUTES = parseInt(process.env.SYNC_INTERVAL_MINUTES, 10) || 30;
const ADMIN_TELEGRAM_ID = process.env.ADMIN_TELEGRAM_ID;

if (!BOT_TOKEN || !GROUP_CHAT_ID) {
  console.error('[FATAL] BOT_TOKEN and GROUP_CHAT_ID are required. Check your .env file.');
  process.exit(1);
}

// ── Helpers ──
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getDisplayName(msg) {
  const from = msg.from || msg.new_chat_member || (msg.new_chat_members && msg.new_chat_members[0]);
  if (!from) return 'Friend';
  return from.first_name || from.username || 'Friend';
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

// ── Connect to DB then start features ──
connectDB().then(async () => {
  console.log('[BOT] Database connected. Starting features...');

  // ════════════════════════════════════════
  // FEATURE 1: Morning Motivational Messages
  // ════════════════════════════════════════
  // WAT is UTC+1. If MORNING_HOUR_WAT=7, that's 06:00 UTC.
  const utcHour = MORNING_HOUR_WAT - 1;
  // cron format: minute hour day month weekday
  const cronExpr = `0 ${utcHour} * * *`;

  cron.schedule(cronExpr, async () => {
    try {
      const msg = pickRandom(morningMessages);
      await bot.sendMessage(GROUP_CHAT_ID, msg, { parse_mode: 'HTML' });
      console.log('[MORNING] Motivational message sent');
    } catch (err) {
      console.error('[MORNING] Failed to send:', err.message);
      await notifyAdmin(bot, `⚠️ Morning message failed: ${err.message}`);
    }
  });

  // Send one immediately on startup if between MORNING_HOUR and MORNING_HOUR+1 WAT
  const now = new Date();
  const currentWAT = new Date(now.getTime() + 1 * 60 * 60 * 1000); // UTC+1
  if (currentWAT.getHours() === MORNING_HOUR_WAT) {
    try {
      const msg = pickRandom(morningMessages);
      await bot.sendMessage(GROUP_CHAT_ID, msg);
      console.log('[MORNING] Startup message sent (within morning window)');
    } catch (err) {
      console.error('[MORNING] Startup message failed:', err.message);
    }
  }

  console.log(`[MORNING] Scheduled daily at ${MORNING_HOUR_WAT}:00 WAT (${utcHour}:00 UTC)`);

  // ════════════════════════════════════════
  // FEATURE 2: Welcome New Members
  // ════════════════════════════════════════
  bot.on('new_chat_members', async (msg) => {
    // Only respond in the target group
    if (String(msg.chat.id) !== String(GROUP_CHAT_ID)) return;

    const newMembers = msg.new_chat_members;
    for (const member of newMembers) {
      // Don't welcome the bot itself
      if (member.id === bot.botId) {
        await bot.sendMessage(GROUP_CHAT_ID,
          '🤖 NCLEX Keys Bot is now active in this group!\n\nI\'ll be posting daily motivation, welcoming new members, and managing group access based on your subscription.\n\n🔗 Students: Link your account with /link your@email.com'
        );
        continue;
      }

      const name = member.first_name || member.username || 'Friend';
      const welcomeFn = pickRandom(welcomeMessages);
      try {
        await bot.sendMessage(GROUP_CHAT_ID, welcomeFn(name));
        console.log(`[WELCOME] Welcomed ${name} (@${member.username || 'no-username'})`);
      } catch (err) {
        console.error(`[WELCOME] Failed for ${name}:`, err.message);
      }
    }
  });

  console.log('[WELCOME] Listening for new members...');

  // ════════════════════════════════════════
  // FEATURE 3 & 4: Subscription Sync
  //   - Remove expired students from group
  //   - Add back renewed students to group
  // ════════════════════════════════════════

  async function syncSubscriptions() {
    console.log('[SYNC] Starting subscription sync...');
    let removedCount = 0;
    let addedBackCount = 0;
    let errors = [];

    try {
      // Fetch all linked telegram accounts
      const links = await TelegramLink.find({});
      console.log(`[SYNC] Found ${links.length} linked accounts`);

      for (const link of links) {
        try {
          const user = await User.findById(link.userId).select('name email status subscriptionEndDate subscriptionExpiredAt role').lean();
          if (!user) {
            console.log(`[SYNC] User ${link.userId} not found, skipping link for TG user ${link.telegramUserId}`);
            continue;
          }

          // Skip admins/superadmins — they stay regardless
          if (user.role === 'admin' || user.role === 'superadmin') continue;

          const isExpired = user.status === 'inactive';
          const isActive = user.status === 'active';
          const wasRemoved = link.wasRemoved;

          // ── EXPIRED: Remove from group ──
          if (isExpired && !wasRemoved) {
            try {
              await bot.banChatMember(GROUP_CHAT_ID, link.telegramUserId);
              // Immediately unban so they can be re-added later
              await bot.unbanChatMember(GROUP_CHAT_ID, link.telegramUserId);

              link.wasRemoved = true;
              link.removedAt = new Date();
              link.lastSyncAt = new Date();
              await link.save();

              // Send removal notice to group
              const removeFn = pickRandom(removedMessages);
              await bot.sendMessage(GROUP_CHAT_ID, removeFn(user.name || 'Student'));

              removedCount++;
              console.log(`[SYNC] Removed ${user.name} (${user.email}) — subscription expired`);
            } catch (err) {
              const errMsg = `Failed to remove ${user.name}: ${err.message}`;
              console.error(`[SYNC] ${errMsg}`);
              errors.push(errMsg);
            }
          }

          // ── RENEWED: Add back to group ──
          if (isActive && wasRemoved) {
            try {
              // Use invite link to re-add — bot.unbanChatMember already called above
              // We need to actually invite them back. The cleanest way:
              // 1. Create an invite link
              // 2. Or if we have their username, we can't force-add them
              // Best approach: unban + notify them
              await bot.unbanChatMember(GROUP_CHAT_ID, link.telegramUserId);

              link.wasRemoved = false;
              link.removedAt = null;
              link.lastSyncAt = new Date();
              await link.save();

              // Send welcome-back message to group
              const welcomeBackFn = pickRandom(welcomeBackMessages);
              await bot.sendMessage(GROUP_CHAT_ID, welcomeBackFn(user.name || 'Student'));

              // Also DM the user with the group invite link
              try {
                const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
                  member_limit: 1,
                  expire_date: Math.floor(Date.now() / 1000) + 86400, // 24h
                });
                await bot.sendMessage(link.telegramUserId,
                  `🎉 Great news! Your NCLEX Keys subscription has been renewed!\n\n` +
                  `Welcome back to the group! Click here to rejoin:\n${invite.invite_link}\n\n` +
                  `See you inside! 💪🩺`
                );
              } catch (dmErr) {
                console.log(`[SYNC] Could not DM ${user.name} (they may have blocked the bot): ${dmErr.message}`);
              }

              addedBackCount++;
              console.log(`[SYNC] Re-added ${user.name} (${user.email}) — subscription renewed`);
            } catch (err) {
              const errMsg = `Failed to re-add ${user.name}: ${err.message}`;
              console.error(`[SYNC] ${errMsg}`);
              errors.push(errMsg);
            }
          }

          // Update lastSyncAt for active links
          if (!isExpired && !wasRemoved) {
            link.lastSyncAt = new Date();
            await link.save();
          }

        } catch (err) {
          console.error(`[SYNC] Error processing link ${link.telegramUserId}:`, err.message);
        }
      }

      console.log(`[SYNC] Complete. Removed: ${removedCount}, Re-added: ${addedBackCount}, Errors: ${errors.length}`);

      // Notify admin of sync results
      if (removedCount > 0 || addedBackCount > 0 || errors.length > 0) {
        let report = `📊 Subscription Sync Report\n`;
        report += `Removed (expired): ${removedCount}\n`;
        report += `Re-added (renewed): ${addedBackCount}\n`;
        if (errors.length > 0) {
          report += `\nErrors:\n${errors.join('\n')}`;
        }
        await notifyAdmin(bot, report);
      }

    } catch (err) {
      console.error('[SYNC] Fatal error:', err.message);
      await notifyAdmin(bot, `🚨 Subscription sync crashed: ${err.message}`);
    }
  }

  // Run sync immediately on startup
  await syncSubscriptions();

  // Schedule periodic sync
  const syncCronExpr = `*/${SYNC_INTERVAL_MINUTES} * * * *`;
  cron.schedule(syncCronExpr, async () => {
    await syncSubscriptions();
  });

  console.log(`[SYNC] Running every ${SYNC_INTERVAL_MINUTES} minutes (${syncCronExpr})`);

  // ════════════════════════════════════════
  // COMMAND: /link — Link Telegram to NCLEX account
  // ════════════════════════════════════════
  bot.onText(/\/link\s+(\S+)/, async (msg, match) => {
    const email = match[1].toLowerCase();
    const tgUser = msg.from;
    const chatId = msg.chat.id;

    // Only allow in private messages (DMs) or the group
    const isPrivate = msg.chat.type === 'private';

    try {
      // Find user by email
      const user = await User.findOne({ email }).select('name email status role subscriptionEndDate').lean();
      if (!user) {
        return bot.sendMessage(chatId,
          `❌ No NCLEX Keys account found with email: ${email}\n\n` +
          `Please make sure you\'re using the same email you signed up with.`,
          isPrivate ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      if (user.role === 'admin' || user.role === 'superadmin') {
        // Admins get linked without subscription check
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
        return bot.sendMessage(chatId,
          `✅ Admin account linked successfully!\n\nWelcome, ${user.name}! Your admin access is confirmed. 🛡️`,
          isPrivate ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      if (user.status !== 'active') {
        return bot.sendMessage(chatId,
          `⚠️ Hi ${user.name}! Your account is linked, but your subscription is currently inactive.\n\n` +
          `Please renew at nclexkeysintl.com to get full group access.\n\n` +
          `Once renewed, you\'ll be automatically added back here! 💪`,
          isPrivate ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      // Check if already linked to a DIFFERENT telegram account
      const existingLink = await TelegramLink.findOne({ userId: user._id });
      if (existingLink && existingLink.telegramUserId !== tgUser.id) {
        // Update the old link
        await TelegramLink.deleteOne({ _id: existingLink._id });
        console.log(`[LINK] Replaced old link for ${email} (was TG user ${existingLink.telegramUserId}, now ${tgUser.id})`);
      }

      // Create or update the link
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

      bot.sendMessage(chatId,
        `✅ Account linked successfully!\n\n` +
        `Name: ${user.name}\n` +
        `Email: ${user.email}\n` +
        `Program: ${user.program || 'N/A'}\n` +
        `Status: Active ✅\n\n` +
        `Welcome to the NCLEX Keys family! Your group access is confirmed. 🎉💪`,
        isPrivate ? {} : { reply_to_message_id: msg.message_id }
      );

      console.log(`[LINK] ${tgUser.first_name} (@${tgUser.username || '?'}) linked to ${user.email}`);

    } catch (err) {
      console.error('[LINK] Error:', err.message);
      bot.sendMessage(chatId,
        `❌ Something went wrong. Please try again or contact support.`,
        isPrivate ? {} : { reply_to_message_id: msg.message_id }
      );
    }
  });

  console.log('[LINK] /link command registered');

  // ════════════════════════════════════════
  // COMMAND: /status — Check your link & subscription status
  // ════════════════════════════════════════
  bot.onText(/\/status/, async (msg) => {
    const tgUser = msg.from;
    const chatId = msg.chat.id;

    try {
      const link = await TelegramLink.findOne({ telegramUserId: tgUser.id });
      if (!link) {
        return bot.sendMessage(chatId,
          '🔗 No account linked yet. Use /link your@email.com to connect your NCLEX Keys account.',
          msg.chat.type === 'private' ? {} : { reply_to_message_id: msg.message_id }
        );
      }

      const user = await User.findById(link.userId).select('name email status subscriptionEndDate program role').lean();
      if (!user) {
        return bot.sendMessage(chatId, '❌ Linked account not found. Please re-link with /link');
      }

      const expiryStr = user.subscriptionEndDate
        ? new Date(user.subscriptionEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
        : 'N/A';

      const statusEmoji = user.status === 'active' ? '✅' : '❌';
      const groupStatus = link.wasRemoved ? 'Removed (expired)' : 'In group';

      bot.sendMessage(chatId,
        `📋 Your NCLEX Keys Status\n\n` +
        `Name: ${user.name}\n` +
        `Email: ${user.email}\n` +
        `Program: ${user.program || 'N/A'}\n` +
        `Subscription: ${statusEmoji} ${user.status.toUpperCase()}\n` +
        `Expires: ${expiryStr}\n` +
        `Group Access: ${groupStatus}\n\n` +
        `${user.status === 'active' ? 'You\'re all set! Keep grinding! 💪' : 'Renew at nclexkeysintl.com to regain access.'}`,
        msg.chat.type === 'private' ? {} : { reply_to_message_id: msg.message_id }
      );
    } catch (err) {
      console.error('[STATUS] Error:', err.message);
    }
  });

  console.log('[STATUS] /status command registered');

  // ════════════════════════════════════════
  // COMMAND: /sync — Manual trigger for admin
  // ════════════════════════════════════════
  bot.onText(/\/sync/, async (msg) => {
    if (!ADMIN_TELEGRAM_ID || msg.from.id !== Number(ADMIN_TELEGRAM_ID)) {
      return; // Silently ignore non-admins
    }
    await bot.sendMessage(msg.chat.id, '🔄 Running manual subscription sync...');
    await syncSubscriptions();
    await bot.sendMessage(msg.chat.id, '✅ Sync complete!');
  });

  console.log('[SYNC CMD] /sync command registered (admin only)');

}).catch((err) => {
  console.error('[FATAL] Failed to start:', err.message);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n[SHUTDOWN] Stopping bot...');
  bot.stopPolling();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n[SHUTDOWN] Stopping bot...');
  bot.stopPolling();
  process.exit(0);
});
