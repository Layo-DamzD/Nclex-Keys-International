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

  '🌟 Good morning!\n\nYou\'re part of the NCLEX Keys family now, and families don\'t let each other quit. We\'re in this together. Now go make us proud today! 🤝',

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
  (name) => `🎉 Welcome to NCLEX Keys, ${name}! 🎉\n\nYou just joined the most focused NCLEX prep community! Here you\'ll get daily motivation, tips, and the push you need to keep going.\n\n🔗 Link your NCLEX Keys account to get full access:\nSend: /link your@email.com\n\nYou\'re not alone in this journey. We\'ve got your back! 💪🩺`,

  (name) => `✨ Hey ${name}, welcome aboard! ✨\n\nThis is your NCLEX Keys family — where future nurses come to win. We post daily motivation, study tips, and keep each other accountable.\n\n📌 First thing: link your account so we can verify your subscription!\nSend: /link your@email.com\n\nYour nursing journey is about to level up! 🚀`,

  (name) => `👋 ${name} just landed! Welcome to NCLEX Keys! 👋\n\nYou\'re now part of a community of determined future nurses who are ALL working toward the same goal: PASSING THE NCLEX.\n\n🔗 Link your account to stay connected:\nSend: /link your@email.com\n\nThe only way out is through — and THROUGH is exactly where we\'re going! 💯🔥`,

  (name) => `🌟 ${name}, welcome to the winning team! 🌟\n\nNCLEX Keys is where preparation meets motivation. Every morning you\'ll wake up to messages that remind you WHY you started this journey.\n\n📌 Quick setup — link your NCLEX Keys account:\nSend: /link your@email.com\n\nYou belong here. Now let\'s get to work! 📚💪`,

  (name) => `🩺 ${name} just joined the NCLEX Keys family! 🩺\n\nWelcome! You\'re now surrounded by people who are just as determined as you are. No excuses, no shortcuts — just pure, focused NCLEX prep.\n\n🔗 Don\'t forget to link your account:\nSend: /link your@email.com\n\nLet\'s make that RN or PN happen! 🎯🏆`,
];

const removedMessages = [
  (name) => `👋 ${name}, your NCLEX Keys subscription has expired.\n\nNo worries — you can renew anytime at nclexkeysintl.com and you\'ll be automatically added back to this group once your subscription is active again.\n\nWe\'ll be here waiting for you! 💪 Come back stronger! 🔥`,
];

const welcomeBackMessages = [
  (name) => `🎉 Welcome BACK, ${name}! 🎉\n\nYour subscription has been renewed and you\'ve been automatically added back to NCLEX Keys! That\'s the energy we love to see!\n\nLet\'s pick up right where you left off. Your NCLEX journey continues NOW! 💪🩺🔥`,

  (name) => `✨ ${name} is BACK in the building! ✨\n\nSubscription renewed — you\'re officially part of the NCLEX Keys family again! We missed you!\n\nTime to get back to grinding. Those practice questions aren\'t going to answer themselves! 📚🚀`,
];

module.exports = { morningMessages, welcomeMessages, removedMessages, welcomeBackMessages };
