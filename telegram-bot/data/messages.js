const morningMessages = [
  '☀️ Good morning, NCLEX Warrior!\n\nEvery question you practice today is a step closer to those letters behind your name. You didn\'t come this far to only come this far. Let\'s get it! 💪',

  '🌅 Rise and grind, future nurse!\n\nThe NCLEX doesn\'t test how smart you are — it tests how prepared you are. And preparation beats talent every single time. Start today\'s practice with confidence! 🩺',

  '💡 Morning! Remember:\n\nThe difference between those who pass and those who don\'t isn\'t luck — it\'s consistency. Even 30 minutes of focused practice today compounds into something powerful. You\'ve got this! 🎯',

  '🌟 Good morning!\n\nYou\'re not just studying for an exam. You\'re preparing to care for real patients whose lives will depend on your knowledge. That\'s a noble mission. Honor it with your effort today. 🏥',

  '🔥 Morning, NCLEX champion!\n\nStruggle with a topic? Good. That\'s not weakness — that\'s literally your brain growing. Every difficult question is making you stronger. Keep pushing! 💯',

  '📖 Good morning!\n\nFun fact: The average NCLEX passer practiced 2,000+ questions. You\'re not doing extra work — you\'re doing NECESSARY work. Today\'s questions matter! ✍️',

  '💪 Rise & shine!\n\nYour future patients don\'t know your name yet, but they\'re already counting on you. Let that sink in. Now go crush today\'s practice! 🩺',

  '🎯 Good morning, future RN/PN!\n\nOne question at a time. One concept at a time. One day at a time. That\'s how mountains are climbed. Keep climbing! 🏔️',

  '🧠 Morning!\n\nTip of the day: Don\'t just memorize answers — understand the WHY behind each one. That\'s what separates test-takers from true nurses. Go deep today! 🔍',

  '✨ Good morning!\n\nSome days you\'ll feel ready. Some days you won\'t. Show up on BOTH kinds of days. That\'s the secret. Now let\'s make today count! 📚',

  '🌟 Rise up, future nurse!\n\nThe NCLEX is not your enemy — it\'s your gateway. Every question is a door you\'re learning to unlock. You have the keys. Literally. 😄🔑',

  '🔥 Good morning!\n\nRemember: you\'ve already survived nursing school. You\'ve done clinicals, passed exams, and pushed through late nights. The NCLEX? Just one more hurdle. You\'re built for this! 💪',

  '💡 Morning!\n\nToday\'s focus: Think like a nurse, not a student. Prioritize safety, delegate wisely, and always assess before acting. That NCLEX mindset starts NOW! 🩺',

  '📖 Rise and shine!\n\nProgress isn\'t always visible day-to-day. But week by week, you\'re becoming sharper, faster, and more confident. Trust the process. Trust yourself! 🌱',

  '🎯 Good morning!\n\nHere\'s your daily reminder: You are NOT impostor-syndrome-ing your way through this. You EARNED your seat in nursing school. You EARNED your degree. Now go EARN that license! 💯',

  '🌟 Morning, superstar!\n\nThe best time to practice was yesterday. The second best time is RIGHT NOW. Don\'t wait for motivation — let action create motivation. Go! 🚀',

  '💪 Good morning!\n\nYour brain is a sponge and today it\'s soaking up NCLEX gold. Every SATA, every drag-and-drop, every bow-tie — they\'re all making you unstoppable! 🧽',

  '🔥 Rise & grind!\n\nYou know what\'s cool? One day very soon, you\'ll walk into a hospital as a LICENSED nurse. Today\'s practice is just the bridge to that moment. Keep building! 🌉',

  '🩺 Morning!\n\nPatient safety first. That\'s not just an NCLEX answer — it\'s a lifestyle. Today, every question you answer correctly could literally save a life someday. No pressure though 😄💪',

  '✨ Good morning, future colleague!\n\nThe nursing profession needs YOU. Your unique perspective, your compassion, your dedication. Don\'t let a test stand between you and your calling. Keep going! 🌺',

  '📚 Rise up!\n\nToday is the day you master that one topic that\'s been haunting you. Conquer it, own it, and move on stronger. No topic can hold you forever! 🏆',

  '💡 Morning!\n\nThe NCLEX is a minimum competency exam — meaning you don\'t need to be perfect. You just need to be SAFE. Focus on safe, effective, caring care and you\'ll pass! 🎯',

  '🌟 Good morning!\n\nYou\'re part of the Nursing Exam Keys International Institute family now, and families don\'t let each other quit. We\'re in this together. Now go make us proud today! 🤝',

  '🔥 Rise and shine!\n\nThink about it: in a few short weeks, this will all be behind you. The late nights, the practice questions, the anxiety — ALL of it. Keep your eyes on the prize! 🏅',

  '🎯 Morning!\n\nQuick affirmation: I am prepared. I am capable. I am going to pass the NCLEX. Say it out loud. Believe it. Now go prove it! 💪',

  '📖 Good morning!\n\nEvery nurse you admire was once exactly where you are right now — anxious, studying, wondering if they\'re good enough. They made it. So will you. 🌟',

  '💪 Rise up!\n\nToday\'s practice session isn\'t just about answers — it\'s about building the clinical judgment that will make you an EXCELLENT nurse. That\'s bigger than any exam! 🩺',

  '✨ Morning!\n\nReminder: Rest is productive too. If you burned out yesterday, take a breather and come back stronger. A tired brain doesn\'t learn well. Be kind to yourself! 🧘',

  '🚀 Good morning, NCLEX slayer!\n\nYou\'ve heard \"practice makes perfect.\" False. Practice makes PERMANENT. So practice CORRECTLY, understand rationales, and you\'ll be unstoppable! 💯',

  '🌟 Rise and shine!\n\nThe fact that you\'re in this group, reading this message, shows you\'re serious about passing. That seriousness is your superpower. Now use it today! ⚡',

  '📖 Morning!\n\nDelegation questions tripping you up? Remember the 5 rights of delegation: Right task, Right person, Right circumstance, Right direction, Right supervision. Master these! 📋',

  '🎯 Good morning!\n\nToday\'s battle cry: I will not let one hard question make me doubt everything I\'ve learned. I will read the rationale, learn, and move forward. Forward motion ONLY! 🏃',

  '💡 Rise up!\n\nHere\'s the truth nobody tells you: confidence on the NCLEX comes from answering THOUSANDS of questions. So every question you do today is literally buying confidence. Shop wisely! 🛒💪',
];

const welcomeMessages = [
  (name) => `🎉 Welcome, ${name}! You're ALMOST fully in! 🩺\n\n` +
    `ONE last step to connect your account — it takes 10 seconds:\n\n` +
    `1️⃣ Tap the blue button below ⬇️\n` +
    `2️⃣ The website opens — log in like you normally do\n` +
    `3️⃣ Tap the green "Join Telegram Group" button on your dashboard\n\n` +
    `That's it — you'll jump right back here and you're DONE! ✅\n\n` +
    `No typing. No stress. 😄`,

  (name) => `👋 Hi ${name}! Great to have you here! 🩺\n\n` +
    `To stay in the Nursing Exam Keys International Institute group, connect your student account:\n\n` +
    `1️⃣ Tap the blue button below ⬇️\n` +
    `2️⃣ Log in to the website like normal\n` +
    `3️⃣ Tap "Join Telegram Group" on your dashboard — DONE! ✅\n\n` +
    `Too easy, right? 😄`,

  (name) => `✨ ${name}, welcome to the family! 🩺\n\n` +
    `Quick one-time setup (10 seconds):\n\n` +
    `1️⃣ Tap the blue button below ⬇️\n` +
    `2️⃣ Log in to the website like normal\n` +
    `3️⃣ Tap the green "Join Telegram Group" button\n\n` +
    `ALL DONE! ✅ Your spot in the group is now locked in! 💪`,
];

const removedMessages = [
  (name) => `👋 ${name}, your Nursing Exam Keys International Institute subscription has expired.\n\nNo wahala 😄 — renew at nclexkeysintl.com and you\'ll be added right back to the group automatically!\n\nWe\'ll be here waiting. Come back stronger! 💪🔥`,
];

const welcomeBackMessages = [
  (name) => `🎉 Welcome BACK, ${name}! 🎉\n\nYour Nursing Exam Keys International Institute subscription is active again and your group access is confirmed!\n\nLet\'s pick up right where you left off — your NCLEX journey continues NOW! 💪🩺🔥`,

  (name) => `✨ ${name} is BACK in the building! ✨\n\nSubscription renewed — group access restored! We missed you!\n\nTime to get back to grinding. Those practice questions aren\'t going to answer themselves! 📚🚀`,
];

// OFFICIAL welcome message (written by the Institute) — sent by the bot
// when a student starts the bot / joins. Keep the text VERBATIM.
const officialWelcome =
  `🌟 WELCOME TO Nursing Exam Keys 🌟\n\n` +
  `You are humbly and warmly welcome to the Nursing Exam Keys family.\n\n` +
  `We truly appreciate you choosing to study with us on your journey toward NCLEX success. By the grace of God, with adequate preparation, consistent practice, and focused drilling, it will end in a PASS!\n\n` +
  `At Nursing Exam Keys, we are committed to giving you the knowledge, strategies, confidence, and essential keys you need to prepare effectively and pass your NCLEX exam, even at your first sitting.\n\n` +
  `Be confident in the grace of God at work throughout this journey. Stay focused, remain committed, trust the process, and keep believing.\n\n` +
  `Very soon, your testimony of success will be heard globally. Amen! 🙏\n\n` +
  `You are valued.\n` +
  `You are supported.\n` +
  `You are cherished. ❤️\n\n` +
  `Welcome once again to Nursing Exam Keys.\n\n` +
  `🔑 Nursing Exam Keys: UNLOCK YOUR NURSING LICENSE.`;

// Short connect instruction appended below the official welcome where the
// student still needs to link their account (functional step).
const connectStep =
  `━━━━━━━━━━━━━━━\n` +
  `👇 ONE QUICK STEP TO FINISH YOUR SETUP:\n\n` +
  `Connect your student account — it takes 10 seconds:\n\n` +
  `1️⃣ Tap the button below ⬇️\n` +
  `2️⃣ The website opens — log in like you normally do\n` +
  `3️⃣ Tap the green "Join Telegram Group" button on your dashboard\n` +
  `4️⃣ You'll jump right back here — ALL DONE! ✅\n\n` +
  `❓ Prefer to type instead? Send:\n` +
  `/link the SAME email you signed up with on the website\n\n` +
  `💡 Not sure which email? Check your payment receipt or welcome email. 📧`;

// SHORT connect guide — posted by /announce (no args). Same 2-way
// message as the group arrival announcement, so students see ONE
// consistent set of instructions everywhere.
const connectGuideMessage =
  `📢 JOIN THE Nursing Exam Keys TELEGRAM GROUP — 2 EASY WAYS\n\n` +
  `1️⃣ Tap the button below 👇\n` +
  `2️⃣ OR log into your account at nclexkeysintl.com and tap the green "Join Telegram Group" button on your dashboard\n\n` +
  `That's it — pick whichever works on your phone! 📱\n\n` +
  `🔑 Nursing Exam Keys: UNLOCK YOUR NURSING LICENSE.`;

// SHORT announcement — posted in the group + DM'd to unconnected
// students. Only 2 ways to connect, both no-typing:
//   1. Tap the button below (deep-links to the bot)
//   2. Log into nclexkeysintl.com and tap the green "Join Telegram Group"
//      button on the dashboard
// Long version (Method 3 typing /link, swipe-left tricks, etc.) was REMOVED
// because it was confusing students — especially iPhone users, who sometimes
// can't see the inline button under bot messages. Two clean paths is enough.
const groupAddedAnnouncement = (deadlineHours) =>
  `📢 JOIN THE Nursing Exam Keys TELEGRAM GROUP — 2 EASY WAYS\n\n` +
  `1️⃣ Tap the button below 👇\n` +
  `2️⃣ OR log into your account at nclexkeysintl.com and tap the green "Join Telegram Group" button on your dashboard\n\n` +
  `That's it — pick whichever works on your phone! 📱\n\n` +
  `⏰ You have ${deadlineHours} hours to connect, or you'll be removed from the group.\n\n` +
  `🔑 Nursing Exam Keys: UNLOCK YOUR NURSING LICENSE.`;

// DM sent to students ALREADY connected when the bot joins the main group
const announceConnectedDM = (name) =>
  `Hi ${name}! 👋\n\n` +
  `The Nursing Exam Keys bot is now live in the main group. 🎉\n\n` +
  `✅ Your account is already connected — nothing to do. You're all set!\n\n` +
  `See you in the group! 💪🩺`;

// DM sent to students NOT YET connected when the bot joins the main group
const announceNotConnectedDM = (name, deadlineHours) =>
  `Hi ${name}! 👋\n\n` +
  `The Nursing Exam Keys bot is now live in the main group, and connecting your student account is COMPULSORY.\n\n` +
  `👇 KINDLY CONNECT YOUR ACCOUNT NOW (10 seconds, no typing):\n\n` +
  `1️⃣ Tap the button below ⬇️\n` +
  `2️⃣ Log in on the website\n` +
  `3️⃣ Tap "Join Telegram Group" — DONE! ✅\n\n` +
  `⏰ If you were added to the group and don't connect within ${deadlineHours} hours, you'll be removed.\n\n` +
  `nclexkeysintl.com 💪`;

// Persistent "connect your account" reminders — sent BEFORE a student is
// kicked for not linking. Delivered by DM when the bot can DM them; when it
// can't (bot never started), a targeted group nudge with a Connect button is
// posted instead (the button deep-links to the bot, so tapping it STARTS the
// bot — after that all further reminders arrive by DM).
const connectReminderMessages = [
  (name, hoursLeft, deadlineHours) => `⏰ Gentle reminder, ${name}!

Your student account isn't connected yet — you have ~${hoursLeft} of ${deadlineHours} hours left to connect before removal from the group.

It takes 10 seconds: tap the button below, log in on the website, then tap "Join Telegram Group". Done! ✅`,

  (name, hoursLeft, deadlineHours) => `👋 ${name}, your account is still NOT connected.

⏳ ~${hoursLeft}h left of your ${deadlineHours}-hour window — after that, removal from the group is automatic.

Connect NOW (10 seconds, no typing): tap the button below → log in → tap "Join Telegram Group" ✅`,

  (name, hoursLeft, deadlineHours) => `📌 ${name}, a friendly PERSISTENT reminder 😄

Connect your student account before the ${deadlineHours}-hour window closes (~${hoursLeft}h left) or you'll be removed from the group.

Tap the button below — log in — "Join Telegram Group". ALL DONE! 💪`,
];

// Final-hours warnings (last stretch before the 24h deadline)
const finalWarningMessages = [
  (name, hoursLeft) => `🚨 FINAL REMINDER, ${name}!

Only ~${hoursLeft} hour(s) left before you're REMOVED from the group for not connecting your account!

Tap the button below → log in on the website → tap "Join Telegram Group". 10 seconds — GO NOW! ⏳💪`,

  (name, hoursLeft) => `⏳ ${name}, ~${hoursLeft} hour(s) to go!

After that, removal from the group is AUTOMATIC — don't let your studying get interrupted!

Connect RIGHT NOW: button below → log in → "Join Telegram Group" ✅`,
];

// Renewal nudge — DM'd once a day when an ACTIVE subscription is about to
// expire, so renewal happens BEFORE the kick, not after.
const renewNudgeMessage = (name, daysLeft, expiryStr) =>
  `⏳ Hi ${name}! Your Nursing Exam Keys International Institute subscription expires ${daysLeft <= 1 ? 'TODAY' : `in ~${daysLeft} day(s)`} (${expiryStr}).

` +
  `Renew now so your group access and practice tests don't stop:
` +
  `1️⃣ Tap the button below
2️⃣ Log in on nclexkeysintl.com
3️⃣ Renew — you'll stay in the group uninterrupted! ✅

` +
  `If you've already renewed, ignore this message. 💪`;

module.exports = { morningMessages, officialWelcome, connectStep, welcomeMessages, removedMessages, welcomeBackMessages, connectReminderMessages, finalWarningMessages, renewNudgeMessage, groupAddedAnnouncement, announceConnectedDM, announceNotConnectedDM, connectGuideMessage };
