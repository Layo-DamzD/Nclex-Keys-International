const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['student', 'admin', 'superadmin', 'pending_verification'],
    default: 'student'
  },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  createdAt: { type: Date, default: Date.now },
  subscriptionStartDate: { type: Date, default: Date.now },
  // ── Subscription + payment (Task 50 — Flutterwave + IP-locked pricing) ──
  // subscriptionEndDate is set when the account is verified (i.e. when payment
  // is captured and OTP verified). The daily expiry sweep cron deactivates
  // any user whose subscriptionEndDate has passed and sends expiry emails
  // to both the student and Nursing Exam Keys admin.
  subscriptionEndDate: { type: Date, default: null },
  subscriptionExpiredAt: { type: Date, default: null }, // when cron deactivated
  // IP-detected at signup (CF-IPCountry). Drives pricing — NOT the user-
  // selected `country` dropdown (which is purely cosmetic).
  ipCountry: { type: String, default: null },
  countryBucket: {
    type: String,
    enum: ['nigeria', 'other_africa', 'europe', 'dollar'],
    default: null
  },
  // Package selected at signup
  package: {
    type: String,
    enum: ['general', 'general_plus_one'],
    default: null
  },
  // Payment tracking (links to Payment.txRef)
  paymentStatus: {
    type: String,
    enum: ['pending', 'captured', 'failed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  paymentRefCode: { type: String, default: null },    // NCX-XXXXXX → Payment.txRef
  paymentConfirmedAt: { type: Date, default: null }, // when webhook marked captured
  flutterwaveTxId: { type: String, default: null },
  program: { type: String, enum: ['NCLEX-RN', 'NCLEX-PN'] },
  phone: String,
  country: String,
  approved: { type: Boolean, default: false },
  accessCode: { type: String },
  adminEmailVerified: { type: Boolean, default: false },
  adminVerificationCodeHash: String,
  adminVerificationExpire: Date,
  recoveryPinHash: String,
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  examDate: Date,
  faceVerificationProvider: { type: String, default: 'luxand' },
  luxandPersonId: { type: String },
  faceEnrolledAt: { type: Date },
  // face-api.js 128-dim descriptor (browser-based face recognition — replaces Luxand)
  // Stored as array of 128 numbers. Used by useProctoring hook for face verification.
  faceDescriptor: { type: [Number], default: undefined },
  seenQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  // Tracks questions attempted in student's custom (Create Test) exams.
  // This is separate from seenQuestions because students can "see" questions in
  // prepared tests/reviews without custom-test analytics being affected.
  customTestUsedQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  // Tracks questions omitted (left unanswered) in student's custom tests.
  customTestOmittedQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  // Web push tokens (Firebase Cloud Messaging) for this student across browsers/devices.
  // Keep this simple as strings so legacy records remain compatible.
  fcmTokens: [{ type: String }],
  // Student trusted devices. New device login requires camera verification first.
  trustedDevices: [{
    deviceId: { type: String },
    label: { type: String },
    verifiedAt: { type: Date, default: Date.now },
    lastUsedAt: { type: Date, default: Date.now }
  }],
  questionsUploaded: { type: Number, default: 0 },
  // Admin and super-admin login device records for security review.
  adminDeviceLogins: [{
    deviceId: { type: String },
    label: { type: String },
    userAgent: { type: String },
    ipAddress: { type: String },
    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now }
  }],
  // Super-admin managed scope: which students a regular admin can manage.
  managedStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  lastReview: { type: Number, default: 0 }, // timestamp of last review
  // ✅ Add incorrectQuestions here (inside the schema)
  incorrectQuestions: [{
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    lastAttempted: { type: Date, default: Date.now },
    attemptCount: { type: Number, default: 1 }
  }],
  // Questions that were previously answered incorrectly but have since been
  // answered correctly on a re-attempt. Tracked separately from incorrectQuestions
  // (which only holds CURRENTLY-incorrect questions) so the Create Test counter
  // can distinguish "Correct" (first-try) from "Correct on Reattempt".
  // A question is removed from this list if the student gets it wrong again.
  correctOnReattemptQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  // Latest matched landing-page public test result, revealed after signup/login email match.
  publicTestResult: {
    source: { type: String, default: 'landing-page-public-test' },
    score: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    attempted: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null }
  },
  // Track if user has seen the welcome celebration (persists across devices)
  hasSeenWelcome: { type: Boolean, default: false },
  // Server-side popup dismissal tracking (persists across devices/browsers)
  dismissedPopups: {
    type: Map,
    of: Number, // key → timestamp of dismissal
    default: () => new Map()
  },
  // Email verification for self-signup
  emailVerified: { type: Boolean, default: false },
  emailVerificationCode: { type: String },
  emailVerificationExpire: { type: Date },
  // ── Login attempt tracking & account lockout ──
  // After MAX_FAILED_LOGIN_ATTEMPTS (3) consecutive failed password attempts,
  // the account is locked for LOCK_DURATION_MINUTES (15) minutes. The student
  // is emailed automatically when the lock is applied. Used by both student
  // and admin login flows. Successful login resets failedLoginAttempts to 0.
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  lastFailedLoginAt: { type: Date, default: null },
  lastFailedLoginIp: { type: String, default: null },
  lastFailedLoginUserAgent: { type: String, default: null },
  // Tracks the most recent successful login (for "last seen" in admin views
  // and for the suspicious-activity email we send when a lock fires).
  lastSuccessfulLoginAt: { type: Date, default: null },
  lastSuccessfulLoginIp: { type: String, default: null },
  // Branded sender email for admins/superadmins (e.g. BossB@nclexkeysintl.com,
  // CoachDimeji@nclexkeysintl.com). When an admin sends a message / assigns a test
  // / notifies a student, the email goes out "from" this address. Falls back to
  // the global MAIL_FROM if not set. Auto-assigned on admin self-signup based on
  // the first name they enter. Set/edited by super admin via the admin panel.
  senderEmail: { type: String, default: null }
});

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Ensure dismissedPopups Map always serializes to a plain object in JSON responses
userSchema.set('toJSON', {
  transform: function (doc, ret) {
    if (ret.dismissedPopups && typeof ret.dismissedPopups === 'object') {
      // Convert Mongoose Map to plain object if needed
      if (!(ret.dismissedPopups instanceof Object) || ret.dismissedPopups.constructor !== Object) {
        try { ret.dismissedPopups = Object.fromEntries(ret.dismissedPopups); } catch {}
      }
    }
    delete ret.password;
    delete ret.recoveryPinHash;
    return ret;
  }
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.compareRecoveryPin = async function (candidatePin) {
  if (!this.recoveryPinHash) return false;
  return await bcrypt.compare(String(candidatePin ?? ''), this.recoveryPinHash);
};

module.exports = mongoose.model('User', userSchema);
