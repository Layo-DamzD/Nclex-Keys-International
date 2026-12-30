/**
 * Subscription expiry sweep — runs daily (or on demand).
 *
 * For every active student whose `subscriptionEndDate` has passed:
 *   1. Set `status = 'inactive'` and `subscriptionExpiredAt = now`
 *   2. Send "Your subscription has expired" email to the student
 *   3. Send "Student subscription expired — please remove" email to Nursing Exam Keys admin
 *
 * No more "contact admin to deactivate". When a student later pays again,
 * the Flutterwave webhook will reactivate the account automatically (see
 * paymentController.flutterwaveWebhook → "User already verified" branch).
 */

const User = require('../models/user');
const {
  sendSubscriptionExpiredStudentEmail,
  sendSubscriptionExpiredAdminEmail,
  sendSubscriptionExpiringSoonStudentEmail,
  sendExpiringTomorrowAdminDigestEmail,
  isEmailConfigured
} = require('../services/emailService');

const SUBSCRIPTION_DURATION_DAYS = 30;
const ADMIN_EMAIL = process.env.NCLEX_KEYS_ADMIN_EMAIL || process.env.MAIL_FROM || 'admin@nclexkeysintl.com';

/**
 * Run the daily expiry sweep.
 * Idempotent — safe to call multiple times; will only deactivate users
 * whose status is still 'active' AND subscriptionEndDate < now.
 *
 * @returns {Promise<{processed: number, deactivated: number, errors: number}>}
 */
async function runExpirySweep() {
  const startedAt = new Date();
  console.log(`[EXPIRY SWEEP] Starting at ${startedAt.toISOString()}`);

  const now = new Date();

  // Find all active students whose subscription has expired
  const expiredUsers = await User.find({
    role: 'student',
    status: 'active',
    subscriptionEndDate: { $type: 'date', $lt: now }
  }).lean();

  console.log(`[EXPIRY SWEEP] Found ${expiredUsers.length} expired subscription(s)`);

  let deactivated = 0;
  let errors = 0;

  for (const userDoc of expiredUsers) {
    try {
      // Re-fetch as a Mongoose document so we can save()
      const user = await User.findById(userDoc._id);
      if (!user) continue;

      // Re-check under write lock (in case another sweep ran concurrently)
      if (user.status !== 'active' || !user.subscriptionEndDate || user.subscriptionEndDate > now) {
        continue;
      }

      user.status = 'inactive';
      user.subscriptionExpiredAt = now;
      await user.save();

      deactivated++;
      console.log(`[EXPIRY SWEEP] Deactivated ${user.email} (subscriptionEndDate=${user.subscriptionEndDate.toISOString()})`);

      // Send student notification email (fire-and-forget, but wait for completion in try/catch)
      if (isEmailConfigured()) {
        try {
          await sendSubscriptionExpiredStudentEmail({
            to: user.email,
            name: user.name
          });
          console.log(`[EXPIRY SWEEP] Student notification sent to ${user.email}`);
        } catch (emailErr) {
          console.error(`[EXPIRY SWEEP] Failed to send student notification to ${user.email}:`, emailErr.message);
        }

        // Send admin notification email
        try {
          await sendSubscriptionExpiredAdminEmail({
            to: ADMIN_EMAIL,
            studentName: user.name,
            studentEmail: user.email,
            studentPackage: user.package,
            expiredAt: user.subscriptionEndDate
          });
          console.log(`[EXPIRY SWEEP] Admin notification sent to ${ADMIN_EMAIL} for ${user.email}`);
        } catch (emailErr) {
          console.error(`[EXPIRY SWEEP] Failed to send admin notification for ${user.email}:`, emailErr.message);
        }
      } else {
        console.warn(`[EXPIRY SWEEP] Email not configured — skipping notifications for ${user.email}`);
      }
    } catch (userErr) {
      console.error(`[EXPIRY SWEEP] Error processing user ${userDoc._id} (${userDoc.email}):`, userErr.message);
      errors++;
    }
  }

  const finishedAt = new Date();
  const durationMs = finishedAt - startedAt;
  const summary = {
    processed: expiredUsers.length,
    deactivated,
    errors,
    durationMs
  };
  console.log(`[EXPIRY SWEEP] Done at ${finishedAt.toISOString()} (${durationMs}ms) — ${JSON.stringify(summary)}`);
  return summary;
}

// ─────────────────────────────────────────────────────────────────────
// Reminder sweep — sends 5-day countdown emails to students
// + admin digest of students expiring tomorrow
// ─────────────────────────────────────────────────────────────────────

const REMINDER_WINDOW_DAYS = 5;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Find active students whose subscription ends within the next N days
 * (but has NOT yet expired). Sends them a reminder email with days remaining.
 * Also sends admin a digest of students expiring tomorrow.
 *
 * @returns {Promise<{reminded: number, adminDigestSent: boolean, errors: number}>}
 */
async function runReminderSweep() {
  const startedAt = new Date();
  console.log(`[REMINDER SWEEP] Starting at ${startedAt.toISOString()}`);

  const now = new Date();
  const fiveDaysFromNow = new Date(now.getTime() + REMINDER_WINDOW_DAYS * MS_PER_DAY);

  // Active students expiring within 5 days (not yet expired)
  const expiringSoon = await User.find({
    role: 'student',
    status: 'active',
    subscriptionEndDate: { $type: 'date', $gt: now, $lte: fiveDaysFromNow }
  }).lean();

  console.log(`[REMINDER SWEEP] Found ${expiringSoon.length} student(s) expiring within ${REMINDER_WINDOW_DAYS} days`);

  let reminded = 0;
  let errors = 0;
  const expiringTomorrow = [];

  const tomorrowStart = new Date(now);
  tomorrowStart.setHours(0, 0, 0, 0);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);
  const tomorrowEnd = new Date(tomorrowStart);
  tomorrowEnd.setHours(23, 59, 59, 999);

  for (const student of expiringSoon) {
    const msRemaining = student.subscriptionEndDate.getTime() - now.getTime();
    const daysRemaining = Math.max(1, Math.ceil(msRemaining / MS_PER_DAY));

    // Collect students expiring tomorrow for admin digest
    if (student.subscriptionEndDate >= tomorrowStart && student.subscriptionEndDate <= tomorrowEnd) {
      expiringTomorrow.push(student);
    }

    if (!isEmailConfigured()) continue;

    try {
      const result = await sendSubscriptionExpiringSoonStudentEmail({
        to: student.email,
        name: student.name,
        daysRemaining,
        subscriptionEndDate: student.subscriptionEndDate
      });
      if (result.sent) {
        reminded++;
        console.log(`[REMINDER SWEEP] Reminder sent to ${student.email} (${daysRemaining} days remaining)`);
      }
    } catch (err) {
      console.error(`[REMINDER SWEEP] Failed to send reminder to ${student.email}:`, err.message);
      errors++;
    }
  }

  // Send admin digest of students expiring tomorrow
  let adminDigestSent = false;
  if (isEmailConfigured() && expiringTomorrow.length > 0) {
    try {
      const result = await sendExpiringTomorrowAdminDigestEmail({
        to: ADMIN_EMAIL,
        students: expiringTomorrow
      });
      if (result.sent) {
        adminDigestSent = true;
        console.log(`[REMINDER SWEEP] Admin digest sent — ${expiringTomorrow.length} student(s) expiring tomorrow`);
      }
    } catch (err) {
      console.error('[REMINDER SWEEP] Failed to send admin digest:', err.message);
      errors++;
    }
  }

  const finishedAt = new Date();
  const durationMs = finishedAt - startedAt;
  const summary = { reminded, adminDigestSent, expiringTomorrowCount: expiringTomorrow.length, errors, durationMs };
  console.log(`[REMINDER SWEEP] Done (${durationMs}ms) — ${JSON.stringify(summary)}`);
  return summary;
}

// ─────────────────────────────────────────────────────────────────────
// Cron scheduler — runs both sweeps daily after server startup.
// ─────────────────────────────────────────────────────────────────────
let cronHandle = null;
let reminderCronHandle = null;

function startExpiryCron() {
  // Initial run — wait 60s for DB connection to stabilize
  setTimeout(() => {
    runExpirySweep().catch(e => console.error('[EXPIRY CRON] Initial run error:', e.message));
  }, 60 * 1000);

  // Daily run (24h interval)
  cronHandle = setInterval(() => {
    runExpirySweep().catch(e => console.error('[EXPIRY CRON] Run error:', e.message));
  }, 24 * 60 * 60 * 1000);

  console.log('[EXPIRY CRON] Scheduled daily subscription expiry sweep');

  // Reminder sweep — initial run after 120s, then daily
  setTimeout(() => {
    runReminderSweep().catch(e => console.error('[REMINDER CRON] Initial run error:', e.message));
  }, 120 * 1000);

  reminderCronHandle = setInterval(() => {
    runReminderSweep().catch(e => console.error('[REMINDER CRON] Run error:', e.message));
  }, 24 * 60 * 60 * 1000);

  console.log('[REMINDER CRON] Scheduled daily subscription reminder sweep (5-day countdown)');
}

function stopExpiryCron() {
  if (cronHandle) {
    clearInterval(cronHandle);
    cronHandle = null;
    console.log('[EXPIRY CRON] Stopped');
  }
  if (reminderCronHandle) {
    clearInterval(reminderCronHandle);
    reminderCronHandle = null;
    console.log('[REMINDER CRON] Stopped');
  }
}

module.exports = {
  runExpirySweep,
  runReminderSweep,
  startExpiryCron,
  stopExpiryCron,
  SUBSCRIPTION_DURATION_DAYS
};
