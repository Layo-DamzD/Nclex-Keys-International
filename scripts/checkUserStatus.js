const path = require('node:path');
require(path.resolve(__dirname, '../telegram-bot/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../telegram-bot/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const usersCollection = mongoose.connection.collection('users');
  const user = await usersCollection.findOne({ email: /oluwalayomi2211/i });
  if (user) {
    console.log('User found:');
    console.log('  name:', user.name);
    console.log('  email:', user.email);
    console.log('  role:', user.role);
    console.log('  status:', user.status);
    console.log('  subscriptionStartDate:', user.subscriptionStartDate);
    console.log('  subscriptionEndDate:', user.subscriptionEndDate);
    console.log('  createdAt:', user.createdAt);
  } else {
    console.log('NOT FOUND');
  }
  // Also check if TelegramLink still exists (should be deleted)
  const tlCollection = mongoose.connection.collection('telegramlinks');
  const link = await tlCollection.findOne({ userId: user._id });
  console.log('\nTelegramLink for this user:', link ? 'EXISTS' : 'DELETED (good — should be unlinked)');
  await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });
