require('dotenv').config();

const http = require('http');
const TelegramBot = require('node-telegram-bot-api');
const cron = require('node-cron');
const { connectDB } = require('./services/db');
const TelegramLink = require('./models/TelegramLink');
const PendingMember = require('./models/PendingMember');
const TelegramLinkToken = require('./models/TelegramLinkToken');
const AnnounceState = require('./models/AnnounceState');
const User = require('./models/User');
const {
  morningMessages,
  officialWelcome,
  connectStep,
  welcomeMessages,
  removedMessages,
  welcomeBackMessages,
  connectReminderMessages,
  finalWarningMessages,
  renewNudgeMessage,
  groupAddedAnnouncement,
  announceConnectedDM,
  announceNotConnectedDM,
  connectGuideMessage,
} = require('./data/messages');

// ── Config ──
const BOT_TOKEN = process.env.BOT_TOKEN;
const GROUP_CHAT_ID = process.env.GROUP_CHAT_ID;
const MORNING_HOUR_WAT = parseInt(process.env.MORNING_HOUR_WAT, 10) || 8;
// Status watcher: how often the bot re-checks every linked student's DB status.
// Kicks deactivated/expired accounts and re-adds reactivated ones at this pace.
const STATUS_WATCH_SECONDS = parseInt(process.env.STATUS_WATCH_SECONDS, 10) || 60;
const ANNOUNCE_COOLDOWN_HOURS = parseInt(process.env.ANNOUNCE_COOLDOWN_HOURS, 10) || 12;
const ADMIN_TELEGRAM_ID = process.env.ADMIN_TELEGRAM_ID;
const LINK_DEADLINE_HOURS = 24;
// Persistent connect-reminder cadence: an unlinked group member gets reminder
// #1 at REMINDER_EVERY_HOURS, #2 at 2×, #3 at 3×… until the 24h deadline.
// Each reminder tries the student's DM first; if the bot can't DM them (they
// never started it), a TARGETED group nudge with a one-tap Connect button is
// posted instead — replacing the previous nudge so the group stays clean.
const REMINDER_EVERY_HOURS = parseFloat(process.env.REMINDER_EVERY_HOURS) || 6;
// Active students whose subscription ends within this many days get a
// once-a-day "renew now" DM — the reminder arrives BEFORE the kick, not after.
const RENEW_NUDGE_DAYS = parseInt(process.env.RENEW_NUDGE_DAYS, 10) || 5;
const TZ = 'Africa/Lagos'; // pinned so crons never depend on the server's clock
const WEBSITE_URL = (process.env.WEBSITE_URL || 'https://nclexkeysintl.com').replace(/\/+$/, '');
let botUsername = process.env.TELEGRAM_BOT_USERNAME || null; // resolved via getMe at boot

// One-tap button that opens the bot with Start PRE-FIRED — the user never
// types /start, never types /link, never even thinks "bot". One tap = bot started.
//
// TWO buttons are shown stacked:
//   Row 1 — "✅ TAP HERE TO CONNECT" → deep-links into the Telegram bot
//   Row 2 — "🌐 Or log in at nclexkeysintl.com" → opens the website dashboard
//
// Why two? iPhone users sometimes can't see / tap the inline t.me deep-link
// (Telegram's iOS client occasionally swallows it). The website button is a
// guaranteed fallback that opens the dashboard where the green
// "Join Telegram Group" button auto-links them with zero typing.
const connectButton = () => ({
  reply_markup: {
    inline_keyboard: [
      [{ text: '✅ TAP HERE TO CONNECT', url: `https://t.me/${botUsername}?start=link` }],
      [{ text: '🌐 Or log in at nclexkeysintl.com', url: `${WEBSITE_URL}/dashboard` }],
    ],
  },
});

// Button that opens the website dashboard (where the green
// "Join Telegram Group" button auto-links them with ZERO typing)
const websiteButton = (text) => ({
  reply_markup: {
    inline_keyboard: [[
      { text: text || '🔗 CONNECT MY ACCOUNT NOW', url: `${WEBSITE_URL}/dashboard` },
    ]],
  },
});

if (!BOT_TOKEN || !GROUP_CHAT_ID) {
  console.error('[FATAL] BOT_TOKEN and GROUP_CHAT_ID are required. Check your environment variables.');
  process.exit(1);
}

// ── Boot diagnostics (no secrets logged) ──
console.log('[BOOT] Environment check:', {
  BOT_TOKEN: 'set',
  GROUP_CHAT_ID: GROUP_CHAT_ID,
  MONGO_URI: process.env.MONGO_URI ? 'set' : 'MISSING',
  ADMIN_TELEGRAM_ID: ADMIN_TELEGRAM_ID ? 'set' : 'not set (admin DMs disabled)',
  NODE_ENV: process.env.NODE_ENV || 'not set',
  PORT: process.env.PORT || 'default',
});

// ── In-memory pending link cache (mirrored to MongoDB) ──
// { telegramUserId: { joinedAt: Date, warned: Boolean } }
// Backed by the PendingMember collection so the 24h deadline survives restarts.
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

async function persistPendingAdd(tgUser) {
  pendingMembers.set(tgUser.id, {
    joinedAt: new Date(),
    warned: false,
    reminderCount: 0,
    lastRemindedAt: null,
    groupReminderMessageId: null,
    firstName: tgUser.first_name || null,
    telegramUsername: tgUser.username || null,
  });
  try {
    await PendingMember.updateOne(
      { telegramUserId: tgUser.id },
      { $setOnInsert: { telegramUserId: tgUser.id, joinedAt: new Date(), warned: false, telegramUsername: tgUser.username || null, firstName: tgUser.first_name || null } },
      { upsert: true }
    );
    // If an announcement is pinned in the main group, remember that new
    // members still have to connect — enables the auto-unpin later.
    await AnnounceState.updateOne(
      { chatId: String(GROUP_CHAT_ID), pinnedMessageId: { $ne: null } },
      { hadPendingSinceAnnounce: true }
    );
  } catch (e) {
    console.error('[PENDING DB] Save failed:', e.message);
  }
}

async function persistPendingRemove(tgUserId) {
  const data = pendingMembers.get(tgUserId);
  pendingMembers.delete(tgUserId);
  try {
    await PendingMember.deleteOne({ telegramUserId: tgUserId });
  } catch (e) {
    console.error('[PENDING DB] Delete failed:', e.message);
  }
  // Clean up any outstanding "connect your account" nudge we posted in the
  // group — once they've linked (or left) the group stays quiet. The bot may
  // always delete its OWN messages, so this needs no special rights.
  if (data && data.groupReminderMessageId) {
    try {
      await bot.deleteMessage(GROUP_CHAT_ID, data.groupReminderMessageId);
      console.log(`[PENDING] Cleared group reminder message ${data.groupReminderMessageId} for ${tgUserId}`);
    } catch (e) { /* already gone — fine */ }
  }
}

function isMemberInGroup(chatMember) {
  return ['creator', 'administrator', 'member', 'restricted'].includes(chatMember.status);
}

// ════════════════════════════════════════
// GROUP ARRIVAL ANNOUNCEMENT — when the bot is added to the main group it
// tells EVERYONE what they must do: a post in the group + a DM blast to
// every student the bot knows (connected → "all set", not connected →
// "kindly connect NOW" with a one-tap button). DB-backed cooldown so
// re-adding the bot or redeploying never spams the group or the DMs.
// ════════════════════════════════════════
async function shouldAnnounce(chatId) {
  try {
    const state = await AnnounceState.findOne({ chatId: String(chatId) }).lean();
    if (!state || !state.lastAnnouncedAt) return true;
    return (Date.now() - new Date(state.lastAnnouncedAt).getTime()) > ANNOUNCE_COOLDOWN_HOURS * 60 * 60 * 1000;
  } catch (e) {
    console.error('[ANNOUNCE] Cooldown check failed:', e.message);
    return true; // fail open — better to announce than stay silent
  }
}

async function markAnnounced(chatId) {
  try {
    await AnnounceState.findOneAndUpdate(
      { chatId: String(chatId) },
      { lastAnnouncedAt: new Date() },
      { upsert: true }
    );
  } catch (e) {
    console.error('[ANNOUNCE] Failed to save cooldown:', e.message);
  }
}

// DMs every student the bot knows. Returns a human summary for the admin.
async function dmBlast(textForConnected, textForPending, pendingButton) {
  let connected = 0, connectedSent = 0, pending = 0, pendingSent = 0, failed = 0;

  const links = await TelegramLink.find({}).select('telegramUserId name').lean();
  for (const l of links) {
    connected++;
    try {
      await bot.sendMessage(l.telegramUserId, textForConnected(l.name || 'Student'));
      connectedSent++;
    } catch (e) { failed++; }
  }

  const pend = await PendingMember.find({}).select('telegramUserId telegramUsername').lean();
  for (const p of pend) {
    // They may have linked between snapshot and blast — skip those
    const alreadyLinked = await TelegramLink.exists({ telegramUserId: p.telegramUserId });
    if (alreadyLinked) continue;
    pending++;
    try {
      await bot.sendMessage(p.telegramUserId, textForPending(p.telegramUsername || 'Student'), pendingButton);
      pendingSent++;
    } catch (e) { failed++; }
  }

  return `connected students: ${connectedSent}/${connected} delivered, ` +
    `not-yet-connected: ${pendingSent}/${pending} delivered, ` +
    `undeliverable: ${failed} (never pressed Start or blocked the bot — the group post covers them).`;
}

async function announceBotArrival(chat, { force = false } = {}) {
  const chatId = chat.id;
  if (!force && !(await shouldAnnounce(chatId))) {
    console.log(`[ANNOUNCE] Cooldown active for chat ${chatId} — skipped`);
    return;
  }
  // Mark FIRST so two simultaneous events (my_chat_member + new_chat_members)
  // can't both pass the cooldown check and double-post.
  await markAnnounced(chatId);
  try {
    // 1. Post in the group itself — and PIN it until everyone has connected
    const sent = await bot.sendMessage(chatId, groupAddedAnnouncement(LINK_DEADLINE_HOURS), connectButton());
    console.log(`[ANNOUNCE] Group post sent to chat ${chatId} (${chat.title || 'group'})`);
    try {
      await bot.pinChatMessage(chatId, sent.message_id, { disable_notification: false });
      await AnnounceState.findOneAndUpdate({ chatId: String(chatId) }, { pinnedMessageId: sent.message_id });
      console.log(`[ANNOUNCE] Announcement pinned in chat ${chatId} (message ${sent.message_id})`);
    } catch (pinErr) {
      console.error('[ANNOUNCE] Could not pin (bot needs can_pin_messages admin right):', pinErr.message);
      await notifyAdmin(bot, `⚠️ Could not pin the announcement in "${chat.title || chatId}" — make the bot an ADMIN with the "Pin Messages" right, then run /unpin + re-add it, or just ask me to pin manually.`);
    }

    // 2. DM blast to every known student — ONLY for the configured main group,
    //    not for random test groups the bot may get added to.
    if (String(chatId) === String(GROUP_CHAT_ID)) {
      const summary = await dmBlast(
        (n) => announceConnectedDM(n),
        (n) => announceNotConnectedDM(n, LINK_DEADLINE_HOURS),
        connectButton()
      );
      console.log('[ANNOUNCE]', summary);
      await notifyAdmin(bot, `📢 Bot announced in the MAIN group (${chat.title || chatId}).\n${summary}`);
    } else {
      await notifyAdmin(bot, `🤖 Bot was added to group "${chat.title || 'unnamed'}" (${chatId}).\n` +
        `If this is your new MAIN student group: set GROUP_CHAT_ID to ${chatId} in Render and redeploy — the arrival announcement + student DM blast will follow automatically.`);
    }
  } catch (e) {
    console.error('[ANNOUNCE] Failed:', e.message);
    await notifyAdmin(bot, `Announcement in chat ${chatId} failed: ${e.message}`);
  }
}

// ════════════════════════════════════════
// Initialize Bot (polling disabled until stale webhooks are cleared)
// ════════════════════════════════════════
const bot = new TelegramBot(BOT_TOKEN, { polling: false });

// 401 = the bot token is invalid or was revoked in BotFather. Fail LOUDLY so
// Render shows a crashed deploy instead of a "live" service that ignores everyone.
let polling401Seen = false;
bot.on('polling_error', (err) => {
  const is401 = err.response?.statusCode === 401 || /401 Unauthorized/.test(err.message || '');
  if (is401) {
    if (!polling401Seen) {
      polling401Seen = true;
      console.error('[FATAL] BOT TOKEN IS INVALID OR REVOKED (401 Unauthorized).');
      console.error('[FATAL] Check BOT_TOKEN in Render environment variables — if you regenerated the token in BotFather, update it there too.');
      setTimeout(() => process.exit(1), 1500); // let logs flush first
    }
    return;
  }
  console.error('[POLLING ERROR]', err.code, '-', err.message);
});

// Never let an async error crash the process on Render
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

// ── Clear any stale webhook left over from earlier experiments.
// A leftover webhook makes every getUpdates call fail with 409 Conflict —
// the #1 cause of "the bot ignores /start". ──
(async () => {
  try {
    const me = await bot.getMe();
    botUsername = botUsername || me.username;
    bot.botId = me.id; // the library does NOT set this itself — new_chat_members /
                       // left_chat_member handlers compare member.id against it
    console.log(`[BOT] Connected as @${botUsername} (id ${bot.botId})`);
  } catch (e) {
    console.error('[BOT] getMe failed:', e.message);
  }
  try {
    const hook = await bot.getWebHookInfo();
    if (hook.url && hook.url.length > 0) {
      console.log('[BOT] Found stale webhook:', hook.url, '— deleting it...');
    }
    await bot.deleteWebHook({ drop_pending_updates: false });
    console.log('[BOT] Webhook cleared. Polling mode ready.');
  } catch (e) {
    console.error('[BOT] Webhook cleanup failed:', e.message);
  }
  try {
    await bot.startPolling();
    console.log('[BOT] Polling started...');
  } catch (e) {
    console.error('[BOT] startPolling failed:', e.message);
  }
  // Keep the command menu EMPTY so students never see "/start" or any other
  // command in the bot's menu — the bot stays invisible. (If you ever want a
  // visible menu, delete this block.)
  try {
    await bot.setMyCommands([]);
    console.log('[BOT] Command menu kept empty (invisible-bot mode)');
  } catch (e) {
    console.error('[BOT] Could not clear command menu:', e.message);
  }
})();

// ════════════════════════════════════════
// Health server (required for Render Web Service)
// Keeps the instance awake & passes health checks.
// ════════════════════════════════════════
const PORT = process.env.PORT || 10000;
const ALERT_TOKEN = process.env.PAIRING_ALERT_TOKEN || '';
http.createServer((req, res) => {
  // v1.4.101 relay: the WhatsApp bot POSTs here when a deploy boots WITHOUT
  // its session — the news reaches the admin's Telegram DM, a channel that
  // does not depend on the dead WhatsApp session ("she will have to
  // reconnect and she will not know"). Shared secret via PAIRING_ALERT_TOKEN
  // (set the SAME value on both services; empty token = open, dev only).
  if (req.method === 'POST' && (req.url || '').split('?')[0] === '/pairing-alert') {
    if (ALERT_TOKEN && (req.headers['x-alert-token'] || '') !== ALERT_TOKEN) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'bad token' }));
      return;
    }
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', async () => {
      let payload = {};
      try { payload = JSON.parse(body); } catch (e) { payload = {}; }
      const outcome = String(payload.outcome || 'unknown');
      const owner = payload.owner ? '+' + String(payload.owner).replace(/\D/g, '') : 'the line';
      const dash = payload.dashboard ? `\nDashboard: ${payload.dashboard}` : '';
      await notifyAdmin(bot,
        `🚨 WhatsApp session needs re-pairing\n\n` +
        `${owner} booted without its session (restore said: ${outcome}).\n` +
        `Open the bot's dashboard and scan or request a code to relink it.${dash}`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, relayed: Boolean(ADMIN_TELEGRAM_ID) }));
    });
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    ok: true,
    service: 'nclex-keys-telegram-bot',
    uptimeSec: Math.round(process.uptime()),
    dbReady: mongooseReady(),
  }));
}).listen(PORT, () => {
  console.log(`[HEALTH] Health server listening on port ${PORT} (pairing-alert relay ${ALERT_TOKEN ? 'token-protected' : 'OPEN — set PAIRING_ALERT_TOKEN'})`);
});

function mongooseReady() {
  const mongoose = require('mongoose');
  return mongoose.connection.readyState === 1;
}

// ── Self-ping so Render's free tier doesn't spin the service down ──
const SELF_URL = process.env.RENDER_EXTERNAL_URL;
if (SELF_URL) {
  setInterval(() => {
    const ping = http.get(SELF_URL, (r) => {
      console.log(`[KEEP-ALIVE] Self-ping ${r.statusCode}`);
    });
    ping.on('error', (e) => console.error('[KEEP-ALIVE] Self-ping failed:', e.message));
  }, 10 * 60 * 1000);
  console.log(`[KEEP-ALIVE] Self-ping enabled → ${SELF_URL} every 10 min`);
}

// ════════════════════════════════════════
// COMMANDS THAT DON'T NEED THE DATABASE
// Registered immediately so the bot ALWAYS answers /start,
// even if MongoDB is slow or down.
// ════════════════════════════════════════
bot.onText(/\/start(?:\s+(\S+))?/, async (msg, match) => {
  if (msg.chat.type !== 'private') return;
  const payload = (match && match[1] ? match[1] : '').trim();

  // ── Deep link from the website dashboard: /start tk_<token> ──
  // Student tapped "Join Telegram Group" on the website — auto-link, ZERO typing.
  if (payload.startsWith('tk_')) {
    return handleWebsiteTokenLink(msg, payload.slice(3));
  }

  // ── Plain /start, or the one-tap button in the group (?start=link) ──
  const name = msg.from.first_name || 'Friend';

  // Already connected? Confirm quietly instead of pitching the button again —
  // tapping the group button a second time should feel like NOTHING happened.
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      const link = await TelegramLink.findOne({ telegramUserId: msg.from.id }).select('email').lean();
      if (link) {
        return bot.sendMessage(msg.chat.id,
          `✅ You're all set, ${name}! Your account (${link.email}) is connected.\n\n` +
          `Nothing else to do — see you in the group! 🩺💪\n\n` +
          `Send /status anytime to check your subscription.`
        );
      }
    }
  } catch (e) { /* DB not ready — fall through to the normal welcome */ }

  await bot.sendMessage(
    msg.chat.id,
    `${officialWelcome}\n\n${connectStep}`,
    websiteButton('🔗 CONNECT MY ACCOUNT — TAP HERE')
  );
});

// ─────────────────────────────────────────────────────────────────
// Auto-link via one-time website token (tk_<hex>). The student tapped
// "Join Telegram Group" on nclexkeysintl.com — verify the token and
// connect the account instantly. NO email typing, NO confusion.
// ─────────────────────────────────────────────────────────────────
async function handleWebsiteTokenLink(msg, token) {
  const chatId = msg.chat.id;
  try {
    const tokenDoc = await TelegramLinkToken.findOne({ token, used: false, expiresAt: { $gt: new Date() } });
    if (!tokenDoc) {
      return bot.sendMessage(chatId,
        `⌛ This connection link has expired or was already used.\n\n` +
        `No wahala 😄 — open nclexkeysintl.com, log in, and tap the green "Join Telegram Group" button again to get a fresh one.`
      );
    }

    const user = await User.findById(tokenDoc.userId).select('name email status role program').lean();
    if (!user) {
      return bot.sendMessage(chatId, '⚠️ Account not found. Please contact support.');
    }

    // Inactive students — renew first (admins bypass)
    if (user.role !== 'admin' && user.role !== 'superadmin' && user.status !== 'active') {
      return bot.sendMessage(chatId,
        `Hi ${user.name}! Your subscription is currently inactive. 💙\n\n` +
        `Please renew at nclexkeysintl.com — once active, tap the button again and you're in! 💪`
      );
    }

    // Replace old link if the account was linked to a different Telegram account
    const existingLink = await TelegramLink.findOne({ userId: user._id });
    if (existingLink && existingLink.telegramUserId !== msg.from.id) {
      await TelegramLink.deleteOne({ _id: existingLink._id });
    }

    await TelegramLink.findOneAndUpdate(
      { telegramUserId: msg.from.id },
      {
        telegramUserId: msg.from.id,
        telegramUsername: msg.from.username || null,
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

    // Burn the token (one-time use)
    await TelegramLinkToken.updateOne({ _id: tokenDoc._id }, { $set: { used: true } });
    await persistPendingRemove(msg.from.id);

    await bot.sendMessage(chatId,
      `🎉 ALL DONE, ${user.name}! 🎉\n\n` +
      `✅ Account connected: ${user.email}\n` +
      `📚 Program: ${user.program || 'NCLEX'}\n` +
      `👥 Group access: CONFIRMED\n\n` +
      `Welcome to the Nursing Exam Keys International Institute family! 💪🩺\n\n` +
      `Send /status anytime to check your subscription.`
    );

    // ALWAYS send a group invite link after successful linking — whether
    // it's a first-time link or a re-link after removal. The student just
    // connected their account; they need to JOIN the group now.
    try {
      const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
        member_limit: 1,
        expire_date: Math.floor(Date.now() / 1000) + 86400, // 24h
      });
      await bot.sendMessage(chatId,
        `👉 Tap here to join the Nursing Exam Keys student group:\n${invite.invite_link}\n\n` +
        `Tap the link → you're in! The group is where daily motivation, practice reminders, and student discussions happen. 🩺`
      );
    } catch (e) {
      console.error('[LINK] Could not send group invite:', e.message);
    }

    console.log(`[LINK] Website token link: ${user.email} → TG ${msg.from.id}`);
  } catch (err) {
    console.error('[LINK TOKEN] Error:', err.message);
    bot.sendMessage(chatId, 'Something went wrong. Please tap the "Join Telegram Group" button on the website again.');
  }
}

// /link without an argument — give usage help instead of silence
bot.onText(/\/link$/, async (msg) => {
  if (msg.chat.type !== 'private') return;
  await bot.sendMessage(msg.chat.id,
    `Please include your email, like this:\n\n/link your@email.com\n\n` +
    `⚠️ Use the SAME email you signed up with on nclexkeysintl.com (check your payment receipt 📧)\n\n` +
    `⭐ Too much stress? Tap the button below instead — no typing needed!`,
    websiteButton()
  );
});

// ════════════════════════════════════════
// Connect to DB then start all features
// ════════════════════════════════════════
connectDB().then(async () => {
  console.log('[BOT] Database connected. Starting features...');

  // Restore pending members from DB (survives restarts!)
  const pendingDocs = await PendingMember.find({}).lean();
  for (const d of pendingDocs) {
    pendingMembers.set(d.telegramUserId, {
      joinedAt: d.joinedAt,
      warned: d.warned,
      reminderCount: d.reminderCount || 0,
      lastRemindedAt: d.lastRemindedAt || null,
      groupReminderMessageId: d.groupReminderMessageId || null,
      firstName: d.firstName || null,
      telegramUsername: d.telegramUsername || null,
    });
  }
  if (pendingDocs.length > 0) {
    console.log(`[PENDING] Restored ${pendingDocs.length} pending member(s) from DB`);
  }

  // ════════════════════════════════════════
  // FEATURE 1: Morning Motivational Messages
  // ════════════════════════════════════════
  // Timezone is PINNED to Africa/Lagos — no more manual UTC math that breaks
  // when the server's clock isn't UTC.
  cron.schedule(`0 ${MORNING_HOUR_WAT} * * *`, async () => {
    try {
      const msg = pickRandom(morningMessages);
      await bot.sendMessage(GROUP_CHAT_ID, msg);
      console.log('[MORNING] Motivational message sent');
    } catch (err) {
      console.error('[MORNING] Failed to send:', err.message);
      await notifyAdmin(bot, `Morning message failed: ${err.message}`);
    }
  }, { scheduled: true, timezone: TZ });

  console.log(`[MORNING] Scheduled daily at ${MORNING_HOUR_WAT}:00 ${TZ}`);

  // ════════════════════════════════════════
  // FEATURE 2: Welcome + Compulsory Linking
  // ════════════════════════════════════════
  bot.on('new_chat_members', async (msg) => {
    if (String(msg.chat.id) !== String(GROUP_CHAT_ID)) return;

    const newMembers = msg.new_chat_members;
    for (const member of newMembers) {
      if (member.id === bot.botId) {
        // Bot itself was just added — announce to the whole group + DM blast
        await announceBotArrival(msg.chat);
        continue;
      }

      const name = member.first_name || member.username || 'Friend';

      // Check if already linked
      const existingLink = await TelegramLink.findOne({ telegramUserId: member.id });
      if (existingLink) {
        const user = await User.findById(existingLink.userId).select('name status role').lean();

        // Admin or active student — welcome them back in their DM (per-student
        // join noise stays OUT of the group; notices are DM-only now).
        if (user && (user.status === 'active' || user.role === 'admin' || user.role === 'superadmin')) {
          try {
            const welcomeBackFn = pickRandom(welcomeBackMessages);
            await bot.sendMessage(member.id, welcomeBackFn(name));
          } catch (dmErr) { /* can't DM — they're already in the group, all good */ }
          console.log(`[WELCOME] Already linked member rejoined (DM'd, no group post): ${name}`);
          continue;
        }

        // ── BUG FIX: linked but EXPIRED and they just re-joined the group.
        // Old behavior: "let them stay, sync will handle" — but sync skipped
        // them because wasRemoved was already true. Result: expired students
        // who rejoined stayed forever. New behavior: remove immediately. ──
        try {
          await bot.banChatMember(GROUP_CHAT_ID, member.id);
          await bot.unbanChatMember(GROUP_CHAT_ID, member.id);

          existingLink.wasRemoved = true;
          existingLink.removedAt = new Date();
          existingLink.lastSyncAt = new Date();
          await existingLink.save();

          try {
            await bot.sendMessage(member.id,
              `Hi ${name}, your Nursing Exam Keys International Institute subscription is currently inactive.\n\n` +
              `You've been removed from the group. Renew at nclexkeysintl.com and you'll be able to rejoin right away! 💪`
            );
          } catch (dmErr) { /* can't DM, fine */ }

          await notifyAdmin(bot, `Removed re-joining expired member ${name} (${member.id}) — subscription inactive`);
          console.log(`[WELCOME] Removed re-joining EXPIRED member: ${name}`);
        } catch (err) {
          console.error(`[WELCOME] Failed to remove expired re-joiner ${name}:`, err.message);
        }
        continue;
      }

      // NOT linked — track them + welcome them with a ONE-TAP connect button.
      // (Telegram bots can't DM someone who never pressed Start — but pressing
      // our button auto-starts the bot, so this works for EVERYONE, no typing.)
      await persistPendingAdd(member);

      // Group welcome — short, nurse-proof, with the one-tap button
      try {
        await bot.sendMessage(GROUP_CHAT_ID,
          `🎉 Welcome to Nursing Exam Keys International Institute, ${name}! 🩺🎓\n\n` +
          `You're almost in — just ONE quick step:\n\n` +
          `👇 TAP THE BUTTON BELOW to connect your student account.\n` +
          `It takes 10 seconds — no typing, no stress! 😄\n\n` +
          `⏰ You have ${LINK_DEADLINE_HOURS} hours to connect or you'll be removed.`,
          connectButton()
        );
        console.log(`[WELCOME] Group msg + one-tap button sent to ${name}`);
      } catch (err) {
        console.error(`[WELCOME] Group msg failed for ${name}:`, err.message);
      }

      // Also DM the official welcome + full instructions (only works if they've
      // started the bot — if not, the persistent reminder loop below will keep
      // nudging them every REMINDER_EVERY_HOURS until they connect).
      try {
        await bot.sendMessage(
          member.id,
          `${officialWelcome}\n\n${connectStep}`,
          websiteButton('🔗 CONNECT MY ACCOUNT — TAP HERE')
        );
        console.log(`[WELCOME] DM sent to ${name} (@${member.username || 'no-username'})`);
      } catch (dmErr) {
        // User hasn't started the bot — the group button above handles them.
        console.log(`[WELCOME] Can't DM ${name} (bot not started) — group button + reminders will handle it.`);
      }
    }
  });

  console.log('[WELCOME] Listening for new members (compulsory linking enabled)...');

  // ── left_chat_member: keep the pending list clean when someone leaves (or
  // is removed) before linking — also clears their outstanding group nudge. ──
  bot.on('left_chat_member', async (msg) => {
    try {
      if (String(msg.chat.id) !== String(GROUP_CHAT_ID)) return;
      const m = msg.left_chat_member;
      if (!m || m.id === bot.botId) return;
      if (pendingMembers.has(m.id)) {
        await persistPendingRemove(m.id);
        console.log(`[PENDING] ${m.id} left the group — pending record cleared`);
      }
    } catch (e) {
      console.error('[PENDING] left_chat_member handler failed:', e.message);
    }
  });

  // ── my_chat_member: fires when the BOT'S OWN membership changes. More
  // reliable than new_chat_members (which needs a visible service message).
  // Covers: bot added to a group → full arrival announcement. ──
  bot.on('my_chat_member', async (upd) => {
    try {
      const chat = upd.my_chat_member.chat;
      if (!['group', 'supergroup'].includes(chat.type)) return;
      const oldStatus = upd.my_chat_member.old_chat_member.status;
      const newStatus = upd.my_chat_member.new_chat_member.status;
      const becameMember = ['member', 'administrator'].includes(newStatus) && ['left', 'kicked'].includes(oldStatus);
      if (!becameMember) return;
      console.log(`[ANNOUNCE] Bot became ${newStatus} in chat ${chat.id} (${chat.title || 'group'})`);
      await announceBotArrival(chat);
    } catch (e) {
      console.error('[ANNOUNCE] my_chat_member handler failed:', e.message);
    }
  });

  console.log('[ANNOUNCE] Listening for bot-added-to-group events...');

  // ── Pending member deadline checker (every 5 minutes) ──
  // Two jobs:
  //   1. PERSISTENT connect reminders — every REMINDER_EVERY_HOURS until the
  //      student links or the 24h deadline hits. DM first; if the bot can't
  //      DM them (never pressed Start), a targeted GROUP nudge with a one-tap
  //      Connect button replaces the previous nudge (delete + repost, so the
  //      group never fills up). Tapping that button starts the bot (?start=link),
  //      which flips every later reminder to DM.
  //   2. Deadline enforcement — at 24h, remove + DM (no group post).
  cron.schedule('*/5 * * * *', async () => {
    const now = new Date();
    const warningThreshold = LINK_DEADLINE_HOURS - 6; // "final hours" flag for /pending display
    let kicked = 0;
    let reminded = 0;

    for (const [tgUserId, data] of pendingMembers.entries()) {
      const hoursSinceJoin = (now - new Date(data.joinedAt)) / (1000 * 60 * 60);
      const hoursLeft = Math.max(0, LINK_DEADLINE_HOURS - hoursSinceJoin);

      // Check if they linked in the meantime
      const link = await TelegramLink.findOne({ telegramUserId: tgUserId });
      if (link) {
        await persistPendingRemove(tgUserId); // also clears any group nudge
        console.log(`[PENDING] ${tgUserId} linked their account — removed from pending list`);
        continue;
      }

      // Time to kick
      if (hoursSinceJoin >= LINK_DEADLINE_HOURS) {
        try {
          await bot.banChatMember(GROUP_CHAT_ID, tgUserId);
          await bot.unbanChatMember(GROUP_CHAT_ID, tgUserId); // Unban so they can rejoin if they link later

          await persistPendingRemove(tgUserId); // clears their group nudge too

          // Try to DM them why (removal notices are DM-only, never group posts)
          try {
            await bot.sendMessage(tgUserId,
              `⏰ Your ${LINK_DEADLINE_HOURS}-hour connection deadline has expired.\n\n` +
              `You've been removed from the Nursing Exam Keys International Institute group.\n\n` +
              `To rejoin (takes 10 seconds):\n` +
              `1️⃣ Tap the CONNECT button below\n` +
              `2️⃣ Log in on the website\n` +
              `3️⃣ Tap "Join Telegram Group" — done! ✅\n\n` +
              `nclexkeysintl.com 💪`,
              websiteButton('✅ CONNECT ME — TAP HERE')
            );
          } catch (dmErr) {
            // Can't DM, that's fine
          }

          kicked++;
          console.log(`[PENDING] Kicked ${tgUserId} — didn't link within ${LINK_DEADLINE_HOURS}h`);
          await notifyAdmin(bot, `Kicked user ${tgUserId} from group — didn't link within ${LINK_DEADLINE_HOURS}h`);
        } catch (err) {
          console.error(`[PENDING] Failed to kick ${tgUserId}:`, err.message);
        }
        continue;
      }

      // ── Persistent connect reminder (cadence-driven) ──
      const reminderCount = data.reminderCount || 0;
      const nextReminderDue = (reminderCount + 1) * REMINDER_EVERY_HOURS;
      if (hoursSinceJoin >= nextReminderDue) {
        const urgent = hoursLeft <= REMINDER_EVERY_HOURS + 2; // last stretch → final warning tone
        const name = data.firstName || data.telegramUsername || 'Student';
        const text = urgent
          ? pickRandom(finalWarningMessages)(name, Math.ceil(hoursLeft))
          : pickRandom(connectReminderMessages)(name, Math.ceil(hoursLeft), LINK_DEADLINE_HOURS);

        let dmed = false;
        try {
          await bot.sendMessage(tgUserId, text, websiteButton('✅ CONNECT MY ACCOUNT — TAP HERE'));
          dmed = true;
        } catch (dmErr) { dmed = false; }

        if (dmed) {
          // DM channel works — retire any older group nudge
          if (data.groupReminderMessageId) {
            try { await bot.deleteMessage(GROUP_CHAT_ID, data.groupReminderMessageId); } catch (e) { /* gone */ }
            data.groupReminderMessageId = null;
          }
        } else {
          // Can't DM (bot never started / blocked) → targeted GROUP nudge with
          // a Connect deep-link button. Replace the previous nudge so the group
          // only ever holds ONE message per unlinked student. Tapping the button
          // STARTS the bot — after which reminders switch to DM automatically.
          try {
            if (data.groupReminderMessageId) {
              try { await bot.deleteMessage(GROUP_CHAT_ID, data.groupReminderMessageId); } catch (e) { /* gone */ }
            }
            const sent = await bot.sendMessage(GROUP_CHAT_ID,
              `👆 ${name}, kindly CONNECT your student account — tap the button below (10 seconds, no typing!).\n\n` +
              (urgent
                ? `⏰ Only ~${Math.ceil(hoursLeft)} hour(s) left — connect NOW or you'll be removed from the group.`
                : `⏰ You have ~${Math.ceil(hoursLeft)} of ${LINK_DEADLINE_HOURS} hours left to connect.`),
              connectButton()
            );
            data.groupReminderMessageId = sent.message_id;
          } catch (gErr) {
            console.error(`[PENDING] Group reminder failed for ${tgUserId}:`, gErr.message);
          }
        }

        data.reminderCount = reminderCount + 1;
        data.lastRemindedAt = new Date();
        data.warned = data.warned || hoursSinceJoin >= warningThreshold;
        try {
          await PendingMember.updateOne(
            { telegramUserId: tgUserId },
            { $set: {
                reminderCount: data.reminderCount,
                lastRemindedAt: data.lastRemindedAt,
                groupReminderMessageId: data.groupReminderMessageId || null,
                warned: data.warned,
              } }
          );
        } catch (e) { /* non-fatal */ }
        reminded++;
        console.log(`[PENDING] Reminded ${tgUserId} (#${data.reminderCount}, ${dmed ? 'DM' : 'group nudge'})`);
      }
    }

    if (kicked > 0 || reminded > 0) {
      console.log(`[PENDING] Check complete: ${reminded} reminded, ${kicked} kicked. Pending: ${pendingMembers.size}`);
    }

    // ── Auto-unpin: “everyone has attended to it” ──
    // Only unpin when NEW members actually went through the pending flow since
    // the announcement was pinned (hadPendingSinceAnnounce) and none remain.
    // NOTE: members who were ALREADY in the group before the bot was added
    // never enter the pending list — the admin /announce command nudges them.
    if (pendingMembers.size === 0) {
      try {
        const state = await AnnounceState.findOne({ chatId: String(GROUP_CHAT_ID), pinnedMessageId: { $ne: null } });
        if (state && state.hadPendingSinceAnnounce) {
          try { await bot.unpinChatMessage(GROUP_CHAT_ID, state.pinnedMessageId); } catch (e) { /* maybe already unpinned */ }
          state.pinnedMessageId = null;
          state.hadPendingSinceAnnounce = false;
          await state.save();
          await notifyAdmin(bot, '📌 Everyone who joined since the announcement has connected — announcement unpinned.');
          console.log('[PENDING] All pending connected — announcement unpinned');
        }
      } catch (e) {
        console.error('[PENDING] Auto-unpin check failed:', e.message);
      }
    }
  }, { scheduled: true, timezone: TZ });

  console.log(`[PENDING] Deadline + persistent reminder checker every 5 min (${LINK_DEADLINE_HOURS}h deadline, reminder every ${REMINDER_EVERY_HOURS}h, persisted in DB)`);

  // ════════════════════════════════════════
  // FEATURE 3 & 4: Subscription Sync
  // ════════════════════════════════════════
  async function syncSubscriptions(fast = false) {
    console.log(`[SYNC] Starting subscription sync${fast ? ' (fast watch)' : ''}...`);
    let removedCount = 0;
    let addedBackCount = 0;
    let errors = [];

    try {
      const links = await TelegramLink.find({});
      console.log(`[SYNC] Found ${links.length} linked accounts`);

      for (const link of links) {
        try {
          const user = await User.findById(link.userId).select('name email status role subscriptionEndDate').lean();
          if (!user) continue;

          // Skip admins
          if (user.role === 'admin' || user.role === 'superadmin') continue;

          const isExpired = user.status === 'inactive';
          const isActive = user.status === 'active';

          // ── EXPIRED: Remove from group ──
          if (isExpired) {
            // BUG FIX: don't blindly trust the wasRemoved flag. Verify actual
            // membership so expired students who rejoined (old invite link,
            // manual add) get removed again. Also self-heals stale flags.
            let inGroup = null;
            try {
              const m = await bot.getChatMember(GROUP_CHAT_ID, link.telegramUserId);
              inGroup = isMemberInGroup(m);
            } catch (e) {
              inGroup = null; // API hiccup — fall back to the flag below
            }

            const shouldKick = inGroup === true || (inGroup === null && !link.wasRemoved);
            const flagNeedsSync = inGroup === false && !link.wasRemoved;

            if (flagNeedsSync) {
              // Not actually in the group anymore — just fix the flag quietly
              link.wasRemoved = true;
              link.removedAt = link.removedAt || new Date();
              link.lastSyncAt = new Date();
              await link.save();
            } else if (shouldKick) {
              try {
                await bot.banChatMember(GROUP_CHAT_ID, link.telegramUserId);
                await bot.unbanChatMember(GROUP_CHAT_ID, link.telegramUserId);

                link.wasRemoved = true;
                link.removedAt = new Date();
                link.lastSyncAt = new Date();
                await link.save();

                const removeFn = pickRandom(removedMessages);

                // Removal notice goes to the student's DM — NOT the group.
                // (Per-student removal/add-back posts are noise in the group;
                // the DM is the private, reliable notification.)
                try {
                  await bot.sendMessage(link.telegramUserId, removeFn(user.name || 'Student'));
                } catch (dmErr) { /* can't DM — they'll find out via the website /status */ }

                removedCount++;
                console.log(`[SYNC] Removed ${user.name} (${user.email}) — expired`);
              } catch (err) {
                errors.push(`Remove ${user.name}: ${err.message}`);
                // Tell the admin when a kick fails (e.g. missing ban rights in
                // the group) — otherwise this fails silently and "the bot did
                // not remove me" confusion follows.
                await notifyAdmin(bot, `⚠️ Could not remove ${user.name} (${user.email}) from the group:\n${err.message}\n\nCheck that the bot is an ADMIN with "Ban users" rights in GROUP_CHAT_ID.`);
              }
            }
          }

          // ── RENEWED: Add back to group ──
          if (isActive && link.wasRemoved) {
            try {
              // If they already found their way back in, just clear the flag
              let alreadyIn = false;
              try {
                const m = await bot.getChatMember(GROUP_CHAT_ID, link.telegramUserId);
                alreadyIn = isMemberInGroup(m);
              } catch (e) { /* treat as not-in-group */ }

              if (alreadyIn) {
                link.wasRemoved = false;
                link.removedAt = null;
                link.lastSyncAt = new Date();
                await link.save();
                console.log(`[SYNC] ${user.name} already back in group — flag cleared`);
              } else {
                await bot.unbanChatMember(GROUP_CHAT_ID, link.telegramUserId);

                link.wasRemoved = false;
                link.removedAt = null;
                link.lastSyncAt = new Date();
                await link.save();

                // Re-add notice goes to the student's DM — NOT the group.
                try {
                  const invite = await bot.createChatInviteLink(GROUP_CHAT_ID, {
                    member_limit: 1,
                    expire_date: Math.floor(Date.now() / 1000) + 86400,
                  });
                  const welcomeBackFn = pickRandom(welcomeBackMessages);
                  await bot.sendMessage(link.telegramUserId,
                    `${welcomeBackFn(user.name || 'Student')}\n\n` +
                    `👉 Tap here to rejoin the group (one-time link):\n${invite.invite_link}`
                  );
                } catch (dmErr) {
                  console.log(`[SYNC] Could not DM re-add invite to ${user.name}: ${dmErr.message}`);
                  // They renewed but we can't reach them — most likely they
                  // never pressed START on the bot. Tell the admin so a human
                  // can nudge them (the bot cannot DM non-starters by design).
                  await notifyAdmin(bot,
                    `⚠️ ${user.name} (${user.email}) renewed and was unbanned, but the rejoin invite could NOT be DM'd\n` +
                    `(${dmErr.message}).\nAsk them to tap "Join our Telegram Group" on their dashboard — that starts the bot and connects them.`);
                }
              }

              addedBackCount++;
              console.log(`[SYNC] Re-added ${user.name} (${user.email}) — renewed`);
            } catch (err) {
              errors.push(`Re-add ${user.name}: ${err.message}`);
            }
          }

          // ── RENEWAL NUDGE (persistent, DM-only) ──
          // Active students whose subscription ends soon get a friendly DM
          // (max once per day) so renewal happens BEFORE the kick, not after.
          if (isActive && user.subscriptionEndDate) {
            const msLeft = new Date(user.subscriptionEndDate).getTime() - Date.now();
            const daysLeft = msLeft / (1000 * 60 * 60 * 24);
            if (daysLeft > 0 && daysLeft <= RENEW_NUDGE_DAYS) {
              const lastNudge = link.lastRenewNudgeAt ? new Date(link.lastRenewNudgeAt).getTime() : 0;
              if (Date.now() - lastNudge > 24 * 60 * 60 * 1000) {
                try {
                  const expiryStr = new Date(user.subscriptionEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
                  await bot.sendMessage(
                    link.telegramUserId,
                    renewNudgeMessage(user.name || 'Student', Math.ceil(daysLeft), expiryStr),
                    websiteButton('🔗 RENEW MY SUBSCRIPTION')
                  );
                  link.lastRenewNudgeAt = new Date();
                  await link.save();
                  console.log(`[SYNC] Renewal nudge DM'd to ${user.name} — ${Math.ceil(daysLeft)} day(s) left`);
                } catch (e) { /* can't DM — retry next sync cycle */ }
              }
            }
          }

          // Update sync timestamp
          // (skipped in fast mode — the watcher runs every minute and this
          // would mean a DB write for every active student every minute)
          if (!fast && !isExpired && !link.wasRemoved) {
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

  // ── FAST STATUS WATCHER ──
  // Admin deactivations used to wait up to SYNC_INTERVAL (30 min) before the
  // sync noticed — it looked like "the bot didn't kick them". Now the sync
  // runs every minute (fast mode: no per-link bookkeeping writes, DB-cheap),
  // so deactivated/expired students are removed in ~1 minute, and reactivated
  // students are unbanned + invited back in ~1 minute too.
  const WATCH_MINUTES = Math.max(1, Math.ceil(STATUS_WATCH_SECONDS / 60));
  cron.schedule(`*/${WATCH_MINUTES} * * * *`, async () => { await syncSubscriptions(true); }, { scheduled: true, timezone: TZ });
  console.log(`[SYNC] Status watcher running every ${WATCH_MINUTES} minute(s) — deactivations kick, reactivations re-add`);

  // ── Boot-time arrival check ──
  // If the bot is ALREADY inside the configured group (e.g. GROUP_CHAT_ID was
  // switched to the main group after the bot was added), make sure everyone
  // still gets the arrival announcement. The DB cooldown stops spam.
  setTimeout(async () => {
    try {
      const me = await bot.getMe();
      const m = await bot.getChatMember(GROUP_CHAT_ID, me.id);
      if (isMemberInGroup(m)) {
        await announceBotArrival({ id: GROUP_CHAT_ID, title: 'main group' });
      }
    } catch (e) { /* bot not in the group (yet) — nothing to announce */ }
  }, 15000);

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
          `❌ No account found with email: ${email}\n\n` +
          `💡 IMPORTANT: use the SAME email you signed up with on nclexkeysintl.com\n` +
          `(check your payment receipt or welcome email 📧)\n\n` +
          `⭐ EASIER OPTION: open nclexkeysintl.com, log in, and tap the green "Join Telegram Group" button on your dashboard — no typing needed!`,
          isPrivate ? websiteButton() : { reply_to_message_id: msg.message_id }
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
        await persistPendingRemove(tgUser.id);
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
      await persistPendingRemove(tgUser.id);

      bot.sendMessage(chatId,
        `Account connected successfully! 🎉\n\n` +
        `Name: ${user.name}\n` +
        `Email: ${user.email}\n` +
        `Program: ${user.program || 'N/A'}\n` +
        `Status: Active ✅\n\n` +
        `Welcome to Nursing Exam Keys International Institute! Your group access is confirmed. 💪🩺`,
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
            `You're back in! Click to rejoin the Nursing Exam Keys International Institute group:\n${invite.invite_link}`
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
  // COMMAND: /status
  // ════════════════════════════════════════
  bot.onText(/\/status/, async (msg) => {
    const tgUser = msg.from;
    const chatId = msg.chat.id;

    try {
      const link = await TelegramLink.findOne({ telegramUserId: tgUser.id });
      if (!link) {
        return bot.sendMessage(chatId,
          'No account connected yet.\n\n👉 EASIEST: open nclexkeysintl.com, log in, tap "Join Telegram Group" — no typing!\n\n✍️ Or send: /link your@email.com',
          msg.chat.type === 'private' ? websiteButton() : { reply_to_message_id: msg.message_id }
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
        `Your Nursing Exam Keys International Institute Status\n\n` +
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
      const hoursLeft = Math.max(0, LINK_DEADLINE_HOURS - (now - new Date(data.joinedAt)) / (1000 * 60 * 60));
      text += `TG User ${tgId}: ${hoursLeft.toFixed(1)}h remaining${data.warned ? ' (warned)' : ''}\n`;
    }
    await bot.sendMessage(msg.chat.id, text);
  });

  console.log('[CMD] /sync and /pending registered (admin only)');

  // ════════════════════════════════════════
  // COMMAND: /announce — Admin announcement with the one-tap Connect button
  //
  // /announce              → posts the built-in FULL step-by-step "how to
  //                          connect" guide to the main group, with the blue
  //                          one-tap Connect button under it (use this when
  //                          students keep saying the button is not showing).
  // /announce <message>    → DMs EVERY known student the message (with button
  //                          for the not-yet-connected) AND posts it in the
  //                          main group — also with the Connect button under
  //                          it. Private chat with the bot recommended.
  // ════════════════════════════════════════
  bot.onText(/\/announce(?:\s+([\s\S]+))?/, async (msg, match) => {
    if (!ADMIN_TELEGRAM_ID || msg.from.id !== Number(ADMIN_TELEGRAM_ID)) return;
    const text = (match && match[1] ? match[1] : '').trim();
    if (!text) {
      // No custom text → announce the built-in step-by-step connect guide
      // (dashboard green button → group bot message → swipe left → typing),
      // with the one-tap Connect button directly under it.
      try {
        await bot.sendMessage(GROUP_CHAT_ID, connectGuideMessage, connectButton());
        await bot.sendMessage(msg.chat.id,
          '✅ The full step-by-step "How to connect your account" guide has been posted to the main group, with the Connect button under it.\n\n' +
          'To post YOUR OWN text instead, send:\n/announce Kindly link your account before Friday'
        );
      } catch (e) {
        await bot.sendMessage(msg.chat.id,
          `❌ Could not post the guide to the group: ${e.message}\n\nCheck GROUP_CHAT_ID and that the bot has permission to post.`
        );
      }
      return;
    }
    await bot.sendMessage(msg.chat.id, '📣 Broadcasting to all known students...');
    let summary;
    try {
      summary = await dmBlast(
        (n) => `📢 ANNOUNCEMENT — Nursing Exam Keys International Institute\n\n${text}\n\n(You're receiving this because your account is connected. Send /status anytime.)`,
        (n) => `📢 ANNOUNCEMENT — Nursing Exam Keys International Institute\n\n${text}\n\n⚠️ Your account is NOT connected yet — kindly connect it now (button below).`,
        connectButton()
      );
    } catch (e) {
      summary = `Blast failed: ${e.message}`;
    }
    try {
      await bot.sendMessage(GROUP_CHAT_ID, `📢 ANNOUNCEMENT\n\n${text}`, connectButton());
    } catch (e) {
      summary += ' (group post failed — check GROUP_CHAT_ID/bot rights)';
    }
    await bot.sendMessage(msg.chat.id, `✅ Broadcast complete. ${summary}`);
  });

  console.log('[CMD] /announce registered (admin only)');

  // ════════════════════════════════════════
  // COMMAND: /id — Admin: get the chat ID of any chat the bot is in.
  // Type /id INSIDE the main group → bot replies with its -100... ID
  // (copy it into Render GROUP_CHAT_ID). In private chat → shows the
  // currently configured GROUP_CHAT_ID.
  // ════════════════════════════════════════
  bot.onText(/\/id$/, async (msg) => {
    if (!ADMIN_TELEGRAM_ID || msg.from.id !== Number(ADMIN_TELEGRAM_ID)) return;
    if (msg.chat.type === 'private') {
      return bot.sendMessage(msg.chat.id,
        `🔍 Current GROUP_CHAT_ID on this bot:\n${GROUP_CHAT_ID}\n\n` +
        `To switch groups: type /id inside the new group to get its ID, then set GROUP_CHAT_ID in Render and redeploy.`
      );
    }
    await bot.sendMessage(msg.chat.id,
      `🔍 This chat's ID:\n${msg.chat.id}\n\n` +
      `Title: ${msg.chat.title || 'unnamed'}\n\n` +
      `If this is your MAIN student group: put the ID above into GROUP_CHAT_ID on Render, then redeploy the bot.`,
      { reply_to_message_id: msg.message_id }
    );
  });

  // ════════════════════════════════════════
  // COMMAND: /unpin — Admin: manually unpin the arrival announcement
  // (auto-unpin also happens once every pending member has connected)
  // ════════════════════════════════════════
  bot.onText(/\/unpin$/, async (msg) => {
    if (!ADMIN_TELEGRAM_ID || msg.from.id !== Number(ADMIN_TELEGRAM_ID)) return;
    try {
      const state = await AnnounceState.findOne({ chatId: String(GROUP_CHAT_ID), pinnedMessageId: { $ne: null } });
      if (!state) {
        return bot.sendMessage(msg.chat.id, '📌 No announcement of mine is currently pinned in the main group.');
      }
      try { await bot.unpinChatMessage(GROUP_CHAT_ID, state.pinnedMessageId); } catch (e) { /* ignore */ }
      state.pinnedMessageId = null;
      state.hadPendingSinceAnnounce = false;
      await state.save();
      await bot.sendMessage(msg.chat.id, '📌 Announcement unpinned.');
    } catch (e) {
      await bot.sendMessage(msg.chat.id, `Unpin failed: ${e.message}`);
    }
  });

  console.log('[CMD] /id and /unpin registered (admin only)');

}).catch((err) => {
  console.error('[FATAL] Failed to start:', err.message);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => { console.log('\n[SHUTDOWN]'); bot.stopPolling(); process.exit(0); });
process.on('SIGTERM', () => { console.log('\n[SHUTDOWN]'); bot.stopPolling(); process.exit(0); });
