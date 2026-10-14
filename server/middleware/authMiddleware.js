const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/user');

const STUDENT_SUBSCRIPTION_DAYS = 30;

const isStudentSubscriptionExpired = (user) => {
  if (!user || user.role !== 'student') return false;
  // Use subscriptionStartDate if available, fallback to createdAt
  const startDate = user.subscriptionStartDate ? new Date(user.subscriptionStartDate) : (user.createdAt ? new Date(user.createdAt) : null);
  if (!startDate || Number.isNaN(startDate.getTime())) return false;
  const expiry = new Date(startDate.getTime() + STUDENT_SUBSCRIPTION_DAYS * 24 * 60 * 60 * 1000);
  return Date.now() > expiry.getTime();
};

const protect = async (req, res, next) => {
  let token;

  // Try Authorization header first
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
    } catch (e) { /* continue to query token fallback */ }
  }

  // Fallback: query param token (for sendBeacon, WebSocket, etc.)
  if (!token && req.query.token) {
    token = req.query.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized' });
      }

      if (isStudentSubscriptionExpired(req.user) && req.user.status !== 'inactive') {
        await User.updateOne({ _id: req.user._id }, { $set: { status: 'inactive' } });
        req.user.status = 'inactive';
      }

      if (req.user.status && req.user.status !== 'active') {
        return res.status(403).json({ message: 'Your subscription has expired. Kindly renew your subscription to continue enjoying the service.' });
      }

      next();
      return;
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no token' });
};

// Authentication-only middleware — validates token but does NOT check subscription status.
// Use for endpoints that should be accessible to all authenticated users regardless of subscription.
const authOnly = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized' });
      }

      next();
      return;
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no token' });
};

const adminOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'superadmin')) {
    next();
  } else {
    res.status(403).json({ message: 'Access denied: Admins only' });
  }
};

const superAdminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'superadmin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied: Super admin only' });
  }
};

// Hard-gate middleware: students MUST have a linked Telegram account before
// they can access ANY student-only resource (dashboard, tests, analytics, etc.).
//
// - Admins/superadmins bypass the gate (they don't need a Telegram link).
// - Students with no TelegramLink document get a 403 + { requireTelegramLink: true }
//   so the client can redirect them to /link-required.
// - The /api/auth/me endpoint and the /api/student/telegram/link-* endpoints
//   must NOT use this middleware (otherwise students could never check their
//   link status or generate a new link token).
// - Payment routes also bypass — students with expired subscriptions need to
//   be able to renew even if they haven't linked Telegram yet.
//
// Implementation note: queries the `telegramlinks` collection directly via the
// server's existing mongoose connection. The telegram-bot uses its OWN
// mongoose instance (v7) which isn't connected from the server process, so
// we can't load the TelegramLink model directly.
const requireTelegramLink = async (req, res, next) => {
  // Admins/superadmins skip
  if (!req.user) return res.status(401).json({ message: 'Not authorized' });
  if (req.user.role === 'admin' || req.user.role === 'superadmin') return next();

  // Students must have a TelegramLink
  try {
    const linkExists = await mongoose.connection.db
      .collection('telegramlinks')
      .findOne({ userId: req.user._id }, { projection: { _id: 1 } });
    if (!linkExists) {
      return res.status(403).json({
        message: 'You must connect your Telegram account before you can access this.',
        requireTelegramLink: true,
      });
    }
    next();
  } catch (err) {
    console.error('[requireTelegramLink] check failed:', err.message);
    // Fail CLOSED — if we can't verify the link, block the request. Better to
    // inconvenience one student than to leak student-only data because of a
    // transient DB error.
    return res.status(500).json({
      message: 'Could not verify Telegram link. Please try again.',
      requireTelegramLink: true,
    });
  }
};

module.exports = { protect, authOnly, adminOnly, superAdminOnly, requireTelegramLink };
