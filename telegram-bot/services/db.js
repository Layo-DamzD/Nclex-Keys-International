const mongoose = require('mongoose');

/*
 * CRITICAL FIX: Use mongoose.connect() (the DEFAULT connection).
 *
 * The old code used mongoose.createConnection(uri) which creates a separate,
 * orphaned connection object. But our models (User, TelegramLink, PendingMember)
 * are registered with mongoose.model(), which binds to the DEFAULT connection.
 * Result: every query buffered forever → "Operation `users.findOne()` buffering
 * timed out after 10000ms".
 *
 * The bot is a standalone process, so there is nothing to "not conflict with" —
 * the default connection is exactly what we want.
 */

async function connectDB() {
  // Already connected (or connecting via a previous call)
  if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
    return mongoose.connection;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set in environment variables');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000, // fail fast instead of hanging forever
  });

  console.log('[DB] Connected to MongoDB successfully');
  console.log('[DB] Host:', mongoose.connection.host, '| DB:', mongoose.connection.name);
  return mongoose.connection;
}

module.exports = { connectDB };
