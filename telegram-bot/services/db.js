const mongoose = require('mongoose');

let isConnected = false;

async function connectDB() {
  if (isConnected) return;

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set in environment variables');
  }

  try {
    const conn = await mongoose.createConnection(uri);
    isConnected = true;
    console.log('[DB] Connected to MongoDB successfully');
    return conn;
  } catch (err) {
    console.error('[DB] MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

// We use mongoose.createConnection so it doesn't conflict with the main app
// But for simplicity, we'll use the default connection since bot runs separately
async function getDB() {
  if (!isConnected) {
    await connectDB();
  }
  return mongoose.connection;
}

module.exports = { connectDB, getDB };