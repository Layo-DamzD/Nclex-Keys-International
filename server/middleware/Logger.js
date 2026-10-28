// Logger middleware — DISABLED.
//
// Previously this middleware created a SystemLog entry for EVERY authenticated
// API request, which accumulated 479,823 documents and ate the entire 5GB
// MongoDB Atlas free tier quota. The middleware is now a no-op — it passes
// through without creating any log entries.
//
// If logging is needed in the future, use a log aggregation service (Logtail,
// Logflare, Vercel's built-in logs) instead of writing to MongoDB. Or re-enable
// this middleware WITH the TTL index on SystemLog.createdAt (7-day expiry)
// which is now set on the collection.

const logger = (req, res, next) => {
  // No-op — just pass through. No SystemLog entries are created.
  next();
};

module.exports = logger;
