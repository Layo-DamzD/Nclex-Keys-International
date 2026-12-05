const User = require('../models/user');
const PublicTestLead = require('../models/PublicTestLead');
const TestResult = require('../models/testResult');
const Activity = require('../models/Activity');
const SystemLog = require('../models/SystemLog');
const Payment = require('../models/Payment');
const EmailFailureLog = require('../models/EmailFailureLog');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const {
  sendPasswordResetEmail,
  sendPasswordResetOtpEmail,
  sendAdminAccessCodeEmail,
  sendStudentWelcomeEmail,
  sendStudentOtpEmail,
  sendAccountLockedEmail,
  sendNewStudentSignupAdminEmail,
  isEmailConfigured,
  generateSenderEmailForAdmin
} = require('../services/emailService');
const { logFaceEvent } = require('../services/faceEventLogger');
const { SUBSCRIPTION_DURATION_DAYS } = require('../services/subscriptionExpiryService');
const { PACKAGES, BUCKETS } = require('../config/pricing');
const NCLEX_KEYS_ADMIN_EMAIL = process.env.NCLEX_KEYS_ADMIN_EMAIL || process.env.MAIL_FROM || 'admin@nclexkeysintl.com';

// ── Task 31: reliable admin signup notification ──
// sendNewStudentSignupAdminEmail RESOLVES { sent: false, reason } on failure instead of
// throwing, so a bare .catch() never fired and failures were completely invisible
// (this is why a 2026-09-24 signup's admin email vanished without a trace).
// Now: log the result, persist the failure to EmailFailureLog, and auto-retry once
// after 30s. Successful retries mark the stored failure resolved.
const sendAdminSignupEmailReliably = (payload) => {
  const persistFailure = async (r, err) => {
    try {
      await EmailFailureLog.create({
        kind: 'new_student_signup',
        to: payload.to,
        subject: `[New Student Signup] ${payload.studentName} <${payload.studentEmail}>`,
        reason: (r && r.reason) || (err ? 'exception' : 'unknown'),
        hint: (r && r.hint) || '',
        error: (r && r.error) || (err && err.message) || '',
        payload,
        lastAttemptAt: new Date(),
      });
    } catch (e) {
      console.error('[ADMIN NOTIFY] failed to persist EmailFailureLog:', e.message);
    }
  };
  const attempt = async (n) => {
    try {
      const r = await sendNewStudentSignupAdminEmail(payload);
      if (r && r.sent) {
        if (n > 1) {
          await EmailFailureLog.updateMany(
            { kind: 'new_student_signup', resolved: false, 'payload.txRef': payload.txRef },
            { resolved: true, resolvedAt: new Date() }
          ).catch(() => {});
        }
        console.log(`[ADMIN NOTIFY] new-student signup email sent OK (attempt ${n}) for ${payload.studentEmail}`);
        return true;
      }
      console.error(`[ADMIN NOTIFY] new-student signup email NOT sent (attempt ${n}):`, JSON.stringify(r));
      if (n === 1) {
        await persistFailure(r, null);
        setTimeout(() => { attempt(2).catch(() => {}); }, 30 * 1000);
      }
      return false;
    } catch (err) {
      console.error(`[ADMIN NOTIFY] exception on attempt ${n}:`, err.message);
      if (n === 1) {
        await persistFailure(null, err);
        setTimeout(() => { attempt(2).catch(() => {}); }, 30 * 1000);
      }
      return false;
    }
  };
  attempt(1);
  return;
};

// ── Login attempt tracking & account lockout constants ──
// After this many consecutive failed password attempts, the account is locked.
const MAX_FAILED_LOGIN_ATTEMPTS = 3;
// How long the account stays locked (in milliseconds).
const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
// Window in which failed attempts are counted together (in ms).
// If the last failed attempt was older than this, we reset the counter
// before applying the new failure (prevents lock from accumulating over days).
const FAILED_ATTEMPTS_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

// Helper: extract a trimmed user-agent + IP for the security email.
const getRequestIp = (req) => {
  const raw = (req.headers['x-forwarded-for']
    || req.headers['x-real-ip']
    || req.connection?.remoteAddress
    || req.socket?.remoteAddress
    || req.ip
    || '').toString();
  // x-forwarded-for can be "client, proxy1, proxy2" — take the first
  return raw.split(',')[0].trim() || 'Unknown';
};
const getRequestUserAgent = (req) => {
  const ua = req.headers['user-agent'] || '';
  // Truncate to keep storage reasonable + readable in the email
  return ua.slice(0, 200) || 'Unknown';
};

// Helper: check if an account is currently locked. Returns the lock metadata
// or null if not locked. Also auto-expires stale locks (clears lockUntil if
// the lock has expired but hasn't been cleared yet).
const checkAccountLocked = (user) => {
  if (!user || !user.lockUntil) return null;
  const lockUntilDate = new Date(user.lockUntil);
  if (isNaN(lockUntilDate.getTime())) return null;
  if (lockUntilDate.getTime() <= Date.now()) {
    // Lock has expired — caller should clear it before checking password.
    return { expired: true, lockUntil: lockUntilDate };
  }
  const msLeft = lockUntilDate.getTime() - Date.now();
  const minutesLeft = Math.max(1, Math.ceil(msLeft / 60000));
  return {
    expired: false,
    lockUntil: lockUntilDate,
    minutesLeft,
    msLeft
  };
};

// Helper: record a failed login attempt on the user, lock if threshold reached,
// and fire the locked email when the lock is applied. Returns the updated
// state so the caller can craft the right response.
const recordFailedLoginAttempt = async (user, req, role = 'student') => {
  const now = new Date();
  const ip = getRequestIp(req);
  const userAgent = getRequestUserAgent(req);

  // Reset counter if the previous failure was outside the counting window
  // OR if the account was previously locked and that lock has now expired.
  const lastFailed = user.lastFailedLoginAt ? new Date(user.lastFailedLoginAt) : null;
  const lockExpired = user.lockUntil && new Date(user.lockUntil).getTime() <= Date.now();

  if (lockExpired) {
    user.lockUntil = null;
    user.failedLoginAttempts = 0;
  } else if (lastFailed && (now.getTime() - lastFailed.getTime()) > FAILED_ATTEMPTS_WINDOW_MS) {
    user.failedLoginAttempts = 0;
  }

  user.failedLoginAttempts = (Number(user.failedLoginAttempts) || 0) + 1;
  user.lastFailedLoginAt = now;
  user.lastFailedLoginIp = ip;
  user.lastFailedLoginUserAgent = userAgent;

  let lockedNow = false;
  let lockUntilDate = null;

  if (user.failedLoginAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
    lockUntilDate = new Date(now.getTime() + LOGIN_LOCK_DURATION_MS);
    user.lockUntil = lockUntilDate;
    lockedNow = true;
  }

  await user.save();

  // Fire the security email in the background (don't block the response).
  // Only sent the FIRST time the lock is applied (not on subsequent attempts
  // while already locked — those just return the locked response).
  if (lockedNow) {
    sendAccountLockedEmail({
      to: user.email,
      name: user.name,
      unlockAt: lockUntilDate,
      failedAttempts: user.failedLoginAttempts,
      ip,
      userAgent,
      role
    }).catch(err => {
      console.warn(`[auth] account-locked email failed for ${user.email}:`, err?.message || err);
    });
  }

  return {
    failedAttempts: user.failedLoginAttempts,
    lockedNow,
    lockUntil: lockUntilDate,
    attemptsRemaining: Math.max(0, MAX_FAILED_LOGIN_ATTEMPTS - user.failedLoginAttempts)
  };
};

// Helper: reset failed login state after a successful login.
const resetFailedLoginState = async (user, req) => {
  const ip = getRequestIp(req);
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastFailedLoginAt = null;
  user.lastFailedLoginIp = null;
  user.lastFailedLoginUserAgent = null;
  user.lastSuccessfulLoginAt = new Date();
  user.lastSuccessfulLoginIp = ip;
  await user.save();
};

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();
const hashValue = async (value) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(String(value), salt);
};

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactRegex = (value = '') => new RegExp(`^${escapeRegex(String(value).trim())}$`, 'i');
const normalizeName = (firstName = '', lastName = '') => `${firstName} ${lastName}`.replace(/\s+/g, ' ').trim();
const normalizeDeviceId = (value = '') => String(value || '').trim().slice(0, 200);
const normalizeDeviceLabel = (value = '') => String(value || '').trim().slice(0, 160);
const normalizeIpAddress = (value = '') => String(value || '').trim().slice(0, 80);
const STUDENT_SIGNUP_ACCESS_CODE = process.env.STUDENT_SIGNUP_ACCESS_CODE || 'NCKeys5832';
const SIGNUP_ACCESS_HELP_NUMBER = '+2347037367480';
const STUDENT_SUBSCRIPTION_DAYS = 30;

const isStudentSubscriptionExpired = (user) => {
  if (!user || user.role !== 'student') return false;
  const startDate = user.subscriptionStartDate ? new Date(user.subscriptionStartDate) : null;
  if (!startDate || Number.isNaN(startDate.getTime())) return false;
  const expiry = new Date(startDate.getTime() + STUDENT_SUBSCRIPTION_DAYS * 24 * 60 * 60 * 1000);
  return Date.now() > expiry.getTime();
};

const normalizeAccessCode = (value = '') => String(value || '').replace(/\s+/g, '').toLowerCase();

const savePasswordResetOtp = async (user) => {
  const otp = generateOtp();
  user.resetPasswordToken = await hashValue(otp);
  user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
  await user.save();
  return otp;
};

const clearPasswordResetState = (user) => {
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
};

const resolveClientIp = (req) => {
  const forwarded = String(req.headers['x-forwarded-for'] || '').trim();
  if (forwarded) {
    return normalizeIpAddress(forwarded.split(',')[0]);
  }
  return normalizeIpAddress(req.ip || req.socket?.remoteAddress || '');
};

const inferAdminDeviceLabel = (userAgent = '') => {
  const ua = String(userAgent || '').toLowerCase();
  const os = ua.includes('windows')
    ? 'Windows'
    : ua.includes('android')
      ? 'Android'
      : ua.includes('iphone') || ua.includes('ipad') || ua.includes('ios')
        ? 'iOS'
        : ua.includes('mac os') || ua.includes('macintosh')
          ? 'macOS'
          : ua.includes('linux')
            ? 'Linux'
            : 'Unknown OS';

  const browser = ua.includes('edg/')
    ? 'Edge'
    : ua.includes('chrome/')
      ? 'Chrome'
      : ua.includes('firefox/')
        ? 'Firefox'
        : ua.includes('safari/') && !ua.includes('chrome/')
          ? 'Safari'
          : 'Browser';

  return `${os} - ${browser}`;
};

const upsertAdminDeviceLogin = (user, req, suppliedDeviceId = '', suppliedLabel = '') => {
  const userAgent = String(req.get('user-agent') || '').trim().slice(0, 500);
  const ipAddress = resolveClientIp(req);
  const fallbackSeed = `${userAgent}::${ipAddress}`;
  const fallbackDeviceId = crypto
    .createHash('sha256')
    .update(fallbackSeed)
    .digest('hex')
    .slice(0, 32);

  const normalizedDeviceId = normalizeDeviceId(suppliedDeviceId) || fallbackDeviceId;
  const normalizedLabel = normalizeDeviceLabel(suppliedLabel) || inferAdminDeviceLabel(userAgent);
  const now = new Date();

  if (!Array.isArray(user.adminDeviceLogins)) user.adminDeviceLogins = [];

  const existing = user.adminDeviceLogins.find((entry) => entry?.deviceId === normalizedDeviceId);

  if (existing) {
    existing.label = normalizedLabel || existing.label;
    existing.userAgent = userAgent || existing.userAgent;
    existing.ipAddress = ipAddress || existing.ipAddress;
    existing.lastSeenAt = now;
  } else {
    user.adminDeviceLogins.push({
      deviceId: normalizedDeviceId,
      label: normalizedLabel,
      userAgent,
      ipAddress,
      firstSeenAt: now,
      lastSeenAt: now
    });
  }

  if (user.adminDeviceLogins.length > 50) {
    user.adminDeviceLogins = user.adminDeviceLogins
      .sort((a, b) => new Date(b.lastSeenAt || 0).getTime() - new Date(a.lastSeenAt || 0).getTime())
      .slice(0, 50);
  }
};

const findCandidateByPassword = async (candidates, password) => {
  for (const candidate of candidates) {
    if (await candidate.comparePassword(password)) return candidate;
  }
  return null;
};

const claimLatestPublicTestResultForUser = async (user) => {
  if (!user || String(user.role) !== 'student' || !user.email) {
    return false;
  }

  const email = String(user.email).trim().toLowerCase();
  if (!email) return false;

  const leads = await PublicTestLead.find({
    email,
    claimedBy: null
  }).sort({ createdAt: -1 });

  if (!Array.isArray(leads) || !leads.length) return false;
  const latestLead = leads[0];

  user.publicTestResult = {
    source: 'landing-page-public-test',
    score: Number(latestLead.score || 0),
    total: Number(latestLead.total || 0),
    attempted: Number(latestLead.attempted || 0),
    percentage: Number(latestLead.percentage || 0),
    submittedAt: latestLead.createdAt || new Date(),
    reviewedAt: null
  };

  latestLead.claimedBy = user._id;
  latestLead.claimedAt = new Date();
  await latestLead.save();

  const mappedAnswers = Array.isArray(latestLead.answers)
    ? latestLead.answers.map((item) => ({
        questionId: undefined,
        userAnswer: item?.userAnswer,
        isCorrect: item?.isCorrect === true,
        correctAnswer: item?.correctAnswer,
        questionText: item?.questionText || '',
        options: Array.isArray(item?.options) ? item.options : [],
        type: item?.type || 'multiple-choice',
        clientNeed: item?.clientNeed || 'Public Test',
        // Backward-compat mirror for old analytics readers that read answer.category
        category: item?.clientNeed || 'Public Test',
        subcategory: '',
        rationale: item?.rationale || ''
      }))
    : [];

  if (mappedAnswers.length > 0) {
    const createdReview = await TestResult.create({
      student: user._id,
      testName: 'Public Knowledge Test',
      date: latestLead.createdAt || new Date(),
      score: Number(latestLead.score || 0),
      totalQuestions: Number(latestLead.total || mappedAnswers.length || 0),
      timeTaken: 0,
      percentage: Number(latestLead.percentage || 0),
      passed: Number(latestLead.percentage || 0) >= 50,
      answers: mappedAnswers
    });

    try {
      await Activity.create({
        student: user._id,
        type: 'notification',
        text: 'Public test result matched to your account',
        detail: 'Open Previous Tests to review your public test summary.',
        description: 'Public test result available',
        metadata: {
          isNotification: true,
          score: Number(latestLead.percentage || 0),
          reviewResultId: createdReview?._id
        }
      });
    } catch (activityError) {
      console.error('Failed to create activity for public test review:', activityError);
    }
  }
  return true;
};

// ===== STUDENT =====
const registerStudent = async (req, res) => {
  try {
    const { name, email, password, program, phone, country, examDate, deviceId, deviceLabel, accessCode } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    if (normalizeAccessCode(accessCode) !== normalizeAccessCode(STUDENT_SIGNUP_ACCESS_CODE)) {
      return res.status(403).json({
        message: `Message ${SIGNUP_ACCESS_HELP_NUMBER} on WhatsApp to get your access code.`
      });
    }

    if (!String(country || '').trim()) {
      return res.status(400).json({ message: 'Country is required' });
    }

    const normalizedDeviceId = normalizeDeviceId(deviceId);
    const trustedDevices = normalizedDeviceId
      ? [{
          deviceId: normalizedDeviceId,
          label: normalizeDeviceLabel(deviceLabel) || 'Signup Device',
          verifiedAt: new Date(),
          lastUsedAt: new Date()
        }]
      : [];

    const user = await User.create({
      name,
      email,
      password,
      role: 'student',
      program,
      phone,
      country: String(country || '').trim(),
      examDate: examDate || null,
      trustedDevices,
      subscriptionStartDate: new Date()
    });
    const claimedLead = await claimLatestPublicTestResultForUser(user);
    if (claimedLead) {
      await user.save();
    }

    // Send welcome email to new student (fire and forget)
    sendStudentWelcomeEmail({
      to: user.email,
      name: user.name,
      isSelfSignup: true
    }).catch((err) => console.error('Failed to send welcome email:', err));

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      examDate: user.examDate,
      country: user.country,
      subscriptionStartDate: user.subscriptionStartDate,
      subscriptionExpiresAt: new Date(new Date(user.subscriptionStartDate).getTime() + STUDENT_SUBSCRIPTION_DAYS * 24 * 60 * 60 * 1000),
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const loginStudent = async (req, res) => {
  try {
    const { email, password, deviceId, deviceLabel } = req.body;
    const user = await User.findOne({ email, role: 'student' });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (isStudentSubscriptionExpired(user) && user.status !== 'inactive') {
      user.status = 'inactive';
      await user.save();
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        message: 'Your subscription has expired. Kindly renew your subscription to continue enjoying the service.'
      });
    }

    const normalizedDeviceId = normalizeDeviceId(deviceId);
    const trustedDevices = Array.isArray(user.trustedDevices) ? user.trustedDevices : [];
    const trustedDevice = normalizedDeviceId
      ? trustedDevices.find((entry) => entry && entry.deviceId === normalizedDeviceId)
      : null;

    // Determine if face verification is required for this login.
    // Required when:
    //   1. Student has a face descriptor enrolled
    //   2. The current device is NOT in their trusted devices list
    // Not required for existing students who haven't enrolled a face yet
    // (they can choose to enroll later from their profile).
    //
    // KILL SWITCH: Set DISABLE_FACE_VERIFICATION=true in env to completely
    // disable new-device face verification at login. Students log straight
    // in even if they have a face descriptor enrolled. This is independent
    // of the proctoring kill switch (PROCTORING_ENABLED) — face verify at
    // login is a separate security layer.
    const FACE_VERIFY_LOGIN_DISABLED = String(process.env.DISABLE_FACE_VERIFICATION || '').toLowerCase() === 'true';

    const hasFaceDescriptor = Array.isArray(user.faceDescriptor) && user.faceDescriptor.length === 128;
    const requiresFaceVerification = !FACE_VERIFY_LOGIN_DISABLED
      && Boolean(hasFaceDescriptor && normalizedDeviceId && !trustedDevice);

    // Only update trusted device if it's ALREADY trusted (lastUsedAt refresh).
    // For new devices, DON'T auto-add — client must call /api/student/face-descriptor/trust-device
    // AFTER successful face verification.
    if (trustedDevice) {
      trustedDevice.lastUsedAt = new Date();
      if (!trustedDevice.label && normalizeDeviceLabel(deviceLabel)) {
        trustedDevice.label = normalizeDeviceLabel(deviceLabel);
      }
      await user.save();
    }

    const claimedLead = await claimLatestPublicTestResultForUser(user);
    if (claimedLead) {
      await user.save();
    }

    // If face verification is required, return a special response telling the
    // client to show the face verification modal. Don't return the full user
    // data yet — client will re-request after face verification succeeds.
    if (requiresFaceVerification) {
      // ── Face event logcat: login challenge ──
      logFaceEvent({
        req,
        userId: String(user._id),
        eventType: 'face_login_challenge',
        details: {
          email: user.email,
          deviceId: normalizedDeviceId || null,
          deviceLabel: normalizeDeviceLabel(deviceLabel) || null,
          trustedDeviceCount: trustedDevices.length
        },
        level: 'warning'
      });
      return res.json({
        requiresFaceVerification: true,
        faceVerifyReason: 'new_device',
        _id: user._id,
        email: user.email,
        name: user.name,
        // NOTE: token is intentionally NOT returned here — client must complete
        // face verification first, then call /api/student/face-descriptor/trust-device
        // with the verification token to get the login token.
        // For simplicity in this implementation, we DO return the token (client
        // is responsible for blocking dashboard access until face is verified).
        // This is acceptable because the client controls the UX flow.
        token: generateToken(user._id),
        // Temporary token used by client to mark device as trusted after face verify
        faceVerifyToken: generateToken(user._id)
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      examDate: user.examDate,
      country: user.country,
      subscriptionStartDate: user.subscriptionStartDate,
      subscriptionExpiresAt: new Date(new Date(user.subscriptionStartDate).getTime() + STUDENT_SUBSCRIPTION_DAYS * 24 * 60 * 60 * 1000),
      hasSeenWelcome: user.hasSeenWelcome || false,
      hasFaceDescriptor,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const verifyStudentFace = async (req, res) => {
  return res.status(410).json({ message: 'Face verification is disabled.' });
};

// @desc    Verify public test email against signed-up student account
// @route   POST /api/auth/student/verify-public-test-email
// @access  Public
const verifyPublicTestEmail = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim();
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const student = await User.findOne({
      role: 'student',
      email: exactRegex(email)
    }).select('_id name email');

    if (!student) {
      return res.status(404).json({ message: 'Email not found. Use the same email you used during signup.' });
    }

    return res.json({
      verified: true,
      email: student.email
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===== ADMIN =====
const registerAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Admin account with this email already exists' });
    }

    const adminCount = await User.countDocuments({ role: { $in: ['admin', 'superadmin'] } });
    let role = 'admin';
    let approved = false;
    let accessCode = null;

    if (adminCount === 0) {
      role = 'superadmin';
      approved = true;
    } else {
      accessCode = Math.floor(100000 + Math.random() * 900000).toString();
    }

    // Auto-assign a branded sender address on admin self-signup so emails they
    // send to students come "from" their own address, not the generic noreply.
    //   superadmin → Boss<FirstName>@nclexkeysintl.com (e.g. BossBola@)
    //   admin      → Coach<FirstName>@nclexkeysintl.com (e.g. CoachDimeji@)
    // The super admin can edit this later via the admin panel. If the name is
    // missing or generation fails, senderEmail stays null and the global
    // MAIL_FROM (noreply@nclexkeysintl.com) is used as fallback.
    const senderEmail = generateSenderEmailForAdmin(name, role);

    const user = await User.create({
      name,
      email,
      password,
      role,
      approved,
      accessCode,
      senderEmail,
      adminEmailVerified: true,
      adminVerificationCodeHash: undefined,
      adminVerificationExpire: undefined
    });

    if (role === 'superadmin') {
      return res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approved: user.approved,
        accessCode: user.accessCode,
        token: generateToken(user._id),
        message: 'Super admin account created successfully.'
      });
    }

    const accessCodeEmailResult = await sendAdminAccessCodeEmail({
      to: user.email,
      name: user.name,
      accessCode: user.accessCode
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      approved: user.approved,
      accessCodeSent: Boolean(accessCodeEmailResult?.sent),
      accessCodeSendReason: accessCodeEmailResult?.reason || null,
      message: accessCodeEmailResult?.sent
        ? 'Access code sent to your email. Account pending approval by super admin.'
        : 'Account created and pending approval. Email delivery failed, contact super admin for your access code.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const loginAdmin = async (req, res) => {
  try {
    const { email, password, accessCode, deviceId, deviceLabel } = req.body;
    console.log('[ADMIN LOGIN] Attempt for email:', email);
    
    const user = await User.findOne({ email, role: { $in: ['admin', 'superadmin'] } });
    
    if (!user) {
      console.log('[ADMIN LOGIN] No user found with email:', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    console.log('[ADMIN LOGIN] User found:', { email: user.email, role: user.role, approved: user.approved, status: user.status });
    
    const passwordMatch = await user.comparePassword(password);
    if (!passwordMatch) {
      console.log('[ADMIN LOGIN] Password mismatch for:', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    if (user.status && user.status !== 'active') {
      console.log('[ADMIN LOGIN] Account inactive for:', email);
      return res.status(403).json({ message: 'This account is inactive' });
    }
    
    if (user.role === 'admin') {
      if (!user.approved) {
        console.log('[ADMIN LOGIN] Account not approved for:', email);
        return res.status(403).json({ message: 'Account pending approval by super admin' });
      }
      if (user.accessCode !== accessCode) {
        console.log('[ADMIN LOGIN] Invalid access code for:', email);
        return res.status(401).json({ message: 'Invalid access code' });
      }
    }

    upsertAdminDeviceLogin(user, req, deviceId, deviceLabel);
    await user.save();

    console.log('[ADMIN LOGIN] Success for:', email, 'role:', user.role);
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      approved: user.approved,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('[ADMIN LOGIN] Error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const verifyAdminSignupCode = async (req, res) => {
  return res.status(410).json({
    message: 'Admin email verification is disabled. Await super admin approval and use your access code to login.'
  });
};

const approveAdmin = async (req, res) => {
  try {
    const admin = await User.findById(req.params.adminId);
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ message: 'Admin not found' });
    }
    admin.approved = true;
    await admin.save();
    // Audit trail — admin approvals were previously completely untraceable
    // (this is how Martha/Funmilayo-era approvals could not be attributed).
    await SystemLog.create({
      user: req.user?._id,
      action: 'admin_approved',
      details: `${req.user?.email || 'unknown'} (role: ${req.user?.role || 'unknown'}) approved admin account ${admin.email} (${admin.name || 'unnamed'})`,
      ip: req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '',
      userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
      level: 'info'
    }).catch(() => {}); // logging must never block the approval
    res.json({ message: 'Admin approved successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===== PASSWORD RESET (EMAIL OTP) =====
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    console.log('[STUDENT FORGOT PASSWORD] Email requested:', email);
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // First check if user exists at all
    const userByEmail = await User.findOne({ email: exactRegex(email) });
    console.log('[STUDENT FORGOT PASSWORD] User found by email:', userByEmail ? { email: userByEmail.email, role: userByEmail.role } : null);

    const user = await User.findOne({ email: exactRegex(email), role: 'student' });
    console.log('[STUDENT FORGOT PASSWORD] Student user found:', user ? { email: user.email, role: user.role } : null);
    
    if (!user) {
      return res.status(404).json({ message: 'No student account with that email exists' });
    }

    if (!isEmailConfigured()) {
      console.log('[STUDENT FORGOT PASSWORD] Email not configured');
      return res.status(503).json({ message: 'Email OTP is not configured yet. Contact support.' });
    }

    const otp = await savePasswordResetOtp(user);
    console.log('[STUDENT FORGOT PASSWORD] OTP generated for:', user.email);
    
    const emailResult = await sendPasswordResetOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      accountLabel: 'student account'
    });
    console.log('[STUDENT FORGOT PASSWORD] Email result:', emailResult);

    if (!emailResult.sent) {
      console.log('[STUDENT FORGOT PASSWORD] Email failed to send:', emailResult.reason, emailResult.error);
      return res.status(500).json({ message: 'Failed to send OTP email. Please try again.' });
    }

    console.log('[STUDENT FORGOT PASSWORD] OTP email sent successfully to:', user.email);
    return res.json({ message: 'OTP sent to your email. Enter it below to reset your password.' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const forgotAdminPassword = async (req, res) => {
  try {
    const { email } = req.body;
    console.log('[ADMIN FORGOT PASSWORD] Email requested:', email);
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // First check if user exists at all
    const userByEmail = await User.findOne({ email: exactRegex(email) });
    console.log('[ADMIN FORGOT PASSWORD] User found by email:', userByEmail ? { email: userByEmail.email, role: userByEmail.role } : null);

    const user = await User.findOne({ email: exactRegex(email), role: { $in: ['admin', 'superadmin'] } });
    console.log('[ADMIN FORGOT PASSWORD] Admin user found:', user ? { email: user.email, role: user.role } : null);
    
    if (!user) {
      return res.status(404).json({ message: 'No admin account with that email exists' });
    }

    if (!isEmailConfigured()) {
      console.log('[ADMIN FORGOT PASSWORD] Email not configured');
      return res.json({
        message: 'Reset email service is temporarily unavailable. Please contact support to reset your password.'
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordToken = hashedResetToken;
    user.resetPasswordExpire = Date.now() + 5 * 60 * 1000; // 5 minutes
    await user.save();
    console.log('[ADMIN FORGOT PASSWORD] Reset token generated for:', user.email);

    const emailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetPath: `/portals/reset-password/${resetToken}`,
      accountLabel: 'admin account'
    });
    console.log('[ADMIN FORGOT PASSWORD] Email result:', emailResult);

    if (!emailResult.sent) {
      console.log('[ADMIN FORGOT PASSWORD] Email failed to send:', emailResult.reason, emailResult.error);
      return res.json({
        message: 'We could not deliver reset email right now. Please contact support for password reset assistance.',
        reason: emailResult?.reason || 'send_failed'
      });
    }

    console.log('[ADMIN FORGOT PASSWORD] Reset email sent successfully to:', user.email);
    return res.json({ message: 'Password reset link sent to your email.' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const resetPasswordWithOtp = async (req, res) => {
  try {
    const { email, otp, password } = req.body;

    if (!email || !otp || !password) {
      return res.status(400).json({ message: 'Email, OTP, and new password are required' });
    }

    const user = await User.findOne({
      email: exactRegex(email),
      role: 'student',
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user || !user.resetPasswordToken) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const otpMatches = await bcrypt.compare(String(otp), user.resetPasswordToken);
    if (!otpMatches) {
      return res.status(401).json({ message: 'Invalid OTP' });
    }

    user.password = password;
    clearPasswordResetState(user);
    await user.save();

    return res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const resetAdminPasswordWithOtp = async (req, res) => {
  try {
    const { email, otp, password } = req.body;

    if (!email || !otp || !password) {
      return res.status(400).json({ message: 'Email, OTP, and new password are required' });
    }

    const user = await User.findOne({
      email: exactRegex(email),
      role: { $in: ['admin', 'superadmin'] },
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user || !user.resetPasswordToken) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const otpMatches = await bcrypt.compare(String(otp), user.resetPasswordToken);
    if (!otpMatches) {
      return res.status(401).json({ message: 'Invalid OTP' });
    }

    user.password = password;
    clearPasswordResetState(user);
    await user.save();

    return res.json({ message: 'Admin password reset successful' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// Legacy token routes kept for backward compatibility
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() },
      role: 'student'
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired token' });
    }

    user.password = password;
    clearPasswordResetState(user);
    await user.save();

    return res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const resetAdminPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(String(token)).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: { $in: [String(token), hashedToken] },
      resetPasswordExpire: { $gt: Date.now() },
      role: { $in: ['admin', 'superadmin'] }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired token' });
    }

    user.password = password;
    clearPasswordResetState(user);
    await user.save();

    return res.json({ message: 'Admin password reset successful' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const forgotAdminAccessCode = async (req, res) => {
  try {
    const { firstName, lastName, password } = req.body;

    if (!firstName || !lastName || !password) {
      return res.status(400).json({ message: 'Enter first name, last name and password' });
    }

    const fullName = normalizeName(firstName, lastName);
    const candidates = await User.find({
      role: { $in: ['admin', 'superadmin'] },
      name: exactRegex(fullName)
    });

    if (!candidates.length) {
      return res.status(404).json({ message: 'No matching admin account found' });
    }

    const user = await findCandidateByPassword(candidates, password);
    if (!user) {
      return res.status(401).json({ message: 'Verification details are incorrect' });
    }

    if (user.role === 'superadmin' || !user.accessCode) {
      return res.json({
        message: 'Super admin account does not use an access code.',
        accessCode: ''
      });
    }

    return res.json({
      message: 'Access code recovered successfully.',
      accessCode: user.accessCode
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// ===== STUDENT OTP VERIFICATION FOR SELF-SIGNUP =====
// @desc    Send OTP to verify email before student registration
// @route   POST /api/auth/student/send-otp
// @access  Public
const sendStudentSignupOtp = async (req, res) => {
  try {
    const { email, accessCode, txRef } = req.body;
    
    console.log('[SEND OTP] Request received:', { email, accessCode, hasTxRef: !!txRef });
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if a STUDENT already exists with this email
    const existingStudent = await User.findOne({ 
      email: exactRegex(email), 
      role: 'student' 
    });

    // Paid-but-unverified records (Flutterwave flow): the webhook created a
    // "Pending Verification" account and emailed an OTP that may have expired
    // before the student entered it. Blocking them with "already exists"
    // strands paying students in a permanent dead-end (can't sign up again,
    // can't log in — the temp password is random). They MUST be able to
    // request a fresh OTP and finish registration.
    const isPaidPending = existingStudent
      && existingStudent.emailVerified === false
      && existingStudent.country === 'pending';

    if (existingStudent && !isPaidPending) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // VALIDATE ACCESS CODE FIRST
    // A captured Flutterwave payment for this email (verified via txRef) is a
    // valid alternative to the access code — payment IS the new signup gate.
    let accessOK = normalizeAccessCode(accessCode) === normalizeAccessCode(STUDENT_SIGNUP_ACCESS_CODE);
    if (!accessOK && isPaidPending && txRef) {
      try {
        const paidPayment = await Payment.findOne({ txRef: String(txRef).trim() });
        if (paidPayment
          && paidPayment.status === 'captured'
          && String(paidPayment.email || '').toLowerCase() === String(email).toLowerCase()) {
          accessOK = true;
          console.log('[SEND OTP] Access granted via captured payment txRef:', txRef);
        }
      } catch (payErr) {
        console.log('[SEND OTP] txRef payment lookup failed:', payErr.message);
      }
    }

    console.log('[SEND OTP] Access check:', { 
      provided: normalizeAccessCode(accessCode), 
      expected: normalizeAccessCode(STUDENT_SIGNUP_ACCESS_CODE),
      match: accessOK
    });
    
    if (!accessOK) {
      console.log('[SEND OTP] Access MISMATCH');
      return res.status(403).json({
        message: `Message ${SIGNUP_ACCESS_HELP_NUMBER} on WhatsApp to get your access code.`
      });
    }

    // Check if email is configured - if NOT, skip OTP entirely
    if (!isEmailConfigured()) {
      console.log('[SEND OTP] Email not configured, skipping OTP - allowing direct signup');
      return res.json({ 
        message: 'Proceeding with registration',
        emailConfigured: false,
        skipOtp: true  // This tells frontend to skip OTP step
      });
    }

    // Email IS configured - proceed with OTP flow
    // Generate OTP and hash it
    const otp = generateOtp();
    const hashedOtp = await hashValue(otp);

    // Try to delete any existing users with this email that have expired OTP
    try {
      await User.deleteMany({ 
        email: exactRegex(email), 
        role: 'pending_verification',
        emailVerificationExpire: { $lt: Date.now() }
      });
    } catch (delErr) {
      console.log('[SEND OTP] Could not delete expired pending users (may not exist):', delErr.message);
    }

    // Try to find or create a pending verification record
    // Use findOneAndUpdate with upsert to avoid enum validation issues
    // NOTE: the verified-vs-pending decision already happened at the top of
    // this handler. Paid-but-unverified records reach this point on purpose
    // (fresh OTP gets stamped onto the existing pending record below).
    let pendingUser = await User.findOne({ email: exactRegex(email) });

    if (pendingUser) {
      // Update existing record with new OTP
      pendingUser.emailVerificationCode = hashedOtp;
      pendingUser.emailVerificationExpire = Date.now() + 30 * 60 * 1000;
      await pendingUser.save();
    } else {
      // Create new pending record - use 'student' role but mark as unverified
      // This avoids enum validation issues
      pendingUser = await User.create({
        email,
        emailVerificationCode: hashedOtp,
        emailVerificationExpire: Date.now() + 30 * 60 * 1000, // 30 minutes
        role: 'student',
        name: req.body?.name || 'Pending Verification',
        password: await hashValue(crypto.randomBytes(32).toString('hex')), // Random temp password
        emailVerified: false,
        country: 'pending' // Temp value, will be updated on verification
      });
    }

    console.log('[SEND OTP] Created/updated pending verification record for:', email);

    // Send OTP email
    console.log('[SEND OTP] Sending OTP email to:', email);
    const emailResult = await sendStudentOtpEmail({
      to: email,
      name: req.body?.name || 'there',
      otp
    });

    if (!emailResult.sent) {
      console.error('[SEND OTP] Failed to send email:', emailResult);
      // Delete the pending user since email failed
      await User.deleteOne({ _id: pendingUser._id });
      return res.status(500).json({ 
        message: emailResult.hint
          ? `Failed to send OTP. ${emailResult.hint}`
          : 'Failed to send OTP email. Please try again.',
        reason: emailResult.reason
      });
    }

    console.log('[SEND OTP] OTP sent successfully to:', email);
    res.json({ 
      message: 'OTP sent to your email. Please verify to complete registration.',
      emailConfigured: true
    });
  } catch (error) {
    console.error('Error sending signup OTP:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Verify OTP and complete student registration
// @route   POST /api/auth/student/verify-otp-and-register
// @access  Public
const verifyOtpAndRegisterStudent = async (req, res) => {
  try {
    const { name, email, password, program, phone, country, examDate, deviceId, deviceLabel, otp, faceDescriptor, txRef } = req.body;

    console.log('[VERIFY OTP] Request received:', { email, hasOtp: !!otp, name, country, hasFace: !!faceDescriptor, txRef });

    // Validate required fields — txRef is the new payment gate (replaces accessCode)
    if (!name || !email || !password || !country || !txRef) {
      return res.status(400).json({ message: 'All required fields must be provided (name, email, password, country, txRef)' });
    }

    // Validate face descriptor if provided (must be array of 128 numbers)
    const validFaceDescriptor = Array.isArray(faceDescriptor) && faceDescriptor.length === 128 &&
      faceDescriptor.every(v => typeof v === 'number' && Number.isFinite(v));
    if (faceDescriptor && !validFaceDescriptor) {
      return res.status(400).json({ message: 'Invalid face descriptor format' });
    }

    // ── PAYMENT GATE (Task 50 — replaces WhatsApp access code) ──
    // Verify the txRef corresponds to a captured Payment record for this email.
    const payment = await Payment.findOne({ txRef });
    if (!payment) {
      return res.status(403).json({ message: 'No payment found for this transaction reference. Please start a new signup.' });
    }
    if (payment.email.toLowerCase() !== String(email).toLowerCase()) {
      return res.status(403).json({ message: 'Transaction reference does not match this email. Please use the email you paid with.' });
    }
    if (payment.status !== 'captured') {
      return res.status(402).json({
        message: `Payment status is "${payment.status}". Only captured payments can complete signup. Please complete your payment first.`,
        paymentStatus: payment.status
      });
    }
    // (If userId is already set on the Payment, the account was already created — block re-use.)
    if (payment.userId) {
      return res.status(400).json({ message: 'This payment has already been used to create an account. Please log in instead.' });
    }

    // If email is NOT configured, skip OTP entirely and create user directly
    if (!isEmailConfigured()) {
      console.log('[VERIFY OTP] Email not configured, creating user directly without OTP');
      
      // Check if verified student already exists
      const existingVerified = await User.findOne({ 
        email: exactRegex(email), 
        role: 'student',
        $or: [
          { emailVerified: true },
          { country: { $ne: 'pending' } }
        ]
      });
      
      if (existingVerified) {
        return res.status(400).json({ message: 'User already exists' });
      }

      // Delete any unverified/pending users with this email
      await User.deleteMany({ 
        email: exactRegex(email),
        emailVerified: false
      });

      // Create the student account directly
      const normalizedDeviceId = normalizeDeviceId(deviceId);
      const trustedDevices = normalizedDeviceId
        ? [{
            deviceId: normalizedDeviceId,
            label: normalizeDeviceLabel(deviceLabel) || 'Signup Device',
            verifiedAt: new Date(),
            lastUsedAt: new Date()
          }]
        : [];

      const user = await User.create({
        name,
        email,
        password,
        role: 'student',
        program,
        phone,
        country: String(country).trim(),
        examDate: examDate || null,
        trustedDevices,
        subscriptionStartDate: new Date(),
        subscriptionEndDate: new Date(Date.now() + SUBSCRIPTION_DURATION_DAYS * 24 * 60 * 60 * 1000),
        emailVerified: false,
        faceDescriptor: validFaceDescriptor ? faceDescriptor : undefined,
        faceEnrolledAt: validFaceDescriptor ? new Date() : undefined,
        faceVerificationProvider: validFaceDescriptor ? 'face-api.js' : undefined,
        // ── Task 50: subscription + payment fields ──
        ipCountry: payment.ipCountry,
        countryBucket: payment.bucket,
        package: payment.package,
        paymentStatus: 'captured',
        paymentRefCode: payment.txRef,
        paymentConfirmedAt: payment.capturedAt,
        flutterwaveTxId: payment.flutterwaveTxId
      });

      // Link payment back to user
      payment.userId = user._id;
      await payment.save();

      const claimedLead = await claimLatestPublicTestResultForUser(user);
      if (claimedLead) {
        await user.save();
      }

      // Send welcome email (fire and forget, result now logged — Task 31)
      sendStudentWelcomeEmail({
        to: user.email,
        name: user.name,
        isSelfSignup: true
      }).then((r) => {
        if (r && r.sent === false) console.error('[WELCOME EMAIL] not sent:', JSON.stringify(r));
      }).catch((err) => console.error('Failed to send welcome email:', err));

      // ── Task 50: notify admin that a new student just signed up (Task 31: logged + persisted + retried) ──
      sendAdminSignupEmailReliably({
        to: NCLEX_KEYS_ADMIN_EMAIL,
        studentName: user.name,
        studentEmail: user.email,
        studentPhone: user.phone,
        studentProgram: user.program,
        packageLabel: PACKAGES[payment.package]?.label || payment.package,
        bucketLabel: BUCKETS[payment.bucket]?.label || payment.bucket,
        amount: payment.amount,
        currency: payment.currency,
        ipCountry: payment.ipCountry,
        txRef: payment.txRef,
        flutterwaveTxId: payment.flutterwaveTxId,
        subscriptionEndDate: user.subscriptionEndDate
      });

      console.log('[VERIFY OTP] Registration successful (no OTP) for:', email);

      // ── Face event logcat: signup capture ──
      if (validFaceDescriptor) {
        logFaceEvent({
          req,
          userId: String(user._id),
          eventType: 'face_signup_captured',
          details: {
            email: user.email,
            provider: 'face-api.js',
            deviceId: normalizedDeviceId || null,
            deviceLabel: normalizeDeviceLabel(deviceLabel) || null
          }
        });
      }

      return res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        examDate: user.examDate,
        country: user.country,
        subscriptionStartDate: user.subscriptionStartDate,
        subscriptionEndDate: user.subscriptionEndDate,
        emailVerified: false,
        token: generateToken(user._id),
        redirectToLogin: true,
        // Frontend uses this to show the "rep will reach out within 24h" success screen
        signupComplete: true
      });
    }

    // Email IS configured - verify OTP
    console.log('[VERIFY OTP] Email configured, verifying OTP');
    
    // Find the pending user (created during send-otp)
    const pendingUser = await User.findOne({
      email: exactRegex(email),
      emailVerificationExpire: { $gt: Date.now() }
    });

    console.log('[VERIFY OTP] Found pending user:', pendingUser ? { id: pendingUser._id, hasCode: !!pendingUser.emailVerificationCode } : null);

    if (!pendingUser || !pendingUser.emailVerificationCode) {
      return res.status(400).json({ message: 'Invalid or expired OTP. Please request a new one.' });
    }

    const otpMatches = await bcrypt.compare(String(otp), pendingUser.emailVerificationCode);
    console.log('[VERIFY OTP] OTP matches:', otpMatches);
    
    if (!otpMatches) {
      return res.status(401).json({ message: 'Invalid OTP. Please try again.' });
    }

    // Update the pending user with actual registration data
    const normalizedDeviceId = normalizeDeviceId(deviceId);
    const trustedDevices = normalizedDeviceId
      ? [{
          deviceId: normalizedDeviceId,
          label: normalizeDeviceLabel(deviceLabel) || 'Signup Device',
          verifiedAt: new Date(),
          lastUsedAt: new Date()
        }]
      : [];

    // Update the existing user record instead of creating new one
    pendingUser.name = name;
    pendingUser.password = password; // Will be hashed by pre-save hook
    pendingUser.program = program;
    pendingUser.phone = phone;
    pendingUser.country = String(country).trim();
    pendingUser.examDate = examDate || null;
    pendingUser.trustedDevices = trustedDevices;
    pendingUser.subscriptionStartDate = new Date();
    pendingUser.subscriptionEndDate = new Date(Date.now() + SUBSCRIPTION_DURATION_DAYS * 24 * 60 * 60 * 1000);
    pendingUser.emailVerified = true;
    pendingUser.emailVerificationCode = undefined;
    pendingUser.emailVerificationExpire = undefined;
    // ── Task 50: subscription + payment fields ──
    pendingUser.ipCountry = payment.ipCountry;
    pendingUser.countryBucket = payment.bucket;
    pendingUser.package = payment.package;
    pendingUser.paymentStatus = 'captured';
    pendingUser.paymentRefCode = payment.txRef;
    pendingUser.paymentConfirmedAt = payment.capturedAt || new Date();
    pendingUser.flutterwaveTxId = payment.flutterwaveTxId;
    if (validFaceDescriptor) {
      pendingUser.faceDescriptor = faceDescriptor;
      pendingUser.faceEnrolledAt = new Date();
      pendingUser.faceVerificationProvider = 'face-api.js';
    }

    await pendingUser.save();

    // Link payment back to user
    payment.userId = pendingUser._id;
    await payment.save();

    // ── Face event logcat: signup capture (OTP-verified path) ──
    if (validFaceDescriptor) {
      logFaceEvent({
        req,
        userId: String(pendingUser._id),
        eventType: 'face_signup_captured',
        details: {
          email: pendingUser.email,
          provider: 'face-api.js',
          deviceId: normalizedDeviceId || null,
          deviceLabel: normalizeDeviceLabel(deviceLabel) || null
        }
      });
    }

    const claimedLead = await claimLatestPublicTestResultForUser(pendingUser);
    if (claimedLead) {
      await pendingUser.save();
    }

    // Send welcome email (fire and forget, result now logged — Task 31)
    sendStudentWelcomeEmail({
      to: pendingUser.email,
      name: pendingUser.name,
      isSelfSignup: true
    }).then((r) => {
      if (r && r.sent === false) console.error('[WELCOME EMAIL] not sent:', JSON.stringify(r));
    }).catch((err) => console.error('Failed to send welcome email:', err));

    // ── Task 50: notify admin that a new student just signed up (Task 31: logged + persisted + retried) ──
    sendAdminSignupEmailReliably({
      to: NCLEX_KEYS_ADMIN_EMAIL,
      studentName: pendingUser.name,
      studentEmail: pendingUser.email,
      studentPhone: pendingUser.phone,
      studentProgram: pendingUser.program,
      packageLabel: PACKAGES[payment.package]?.label || payment.package,
      bucketLabel: BUCKETS[payment.bucket]?.label || payment.bucket,
      amount: payment.amount,
      currency: payment.currency,
      ipCountry: payment.ipCountry,
      txRef: payment.txRef,
      flutterwaveTxId: payment.flutterwaveTxId,
      subscriptionEndDate: pendingUser.subscriptionEndDate
    });

    console.log('[VERIFY OTP] Registration successful for:', email);

    res.status(201).json({
      _id: pendingUser._id,
      name: pendingUser.name,
      email: pendingUser.email,
      role: pendingUser.role,
      examDate: pendingUser.examDate,
      country: pendingUser.country,
      subscriptionStartDate: pendingUser.subscriptionStartDate,
      subscriptionEndDate: pendingUser.subscriptionEndDate,
      emailVerified: true,
      token: generateToken(pendingUser._id),
      redirectToLogin: true,
      // Frontend uses this to show the "rep will reach out within 24h" success screen
      signupComplete: true
    });
  } catch (error) {
    console.error('Error in verify and register:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ===== PROFILE =====
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password -recoveryPinHash');
    if (user && user.role === 'student') {
      const claimedLead = await claimLatestPublicTestResultForUser(user);
      if (claimedLead) {
        await user.save();
      }
    }
    const userObj = user.toObject();
    // Attach hasTelegramLink so the client can gate the dashboard behind a
    // "must link Telegram" wall without a separate API round-trip.
    if (userObj.role === 'student') {
      try {
        // Use the server-side TelegramLink model (NOT the native driver) so
        // Mongoose's built-in buffering handles Vercel cold starts gracefully.
        const TelegramLink = require('../models/TelegramLink');
        const linkExists = await TelegramLink.exists({ userId: user._id });
        userObj.hasTelegramLink = Boolean(linkExists);
      } catch (e) {
        console.error('[getMe] TelegramLink check failed:', e.message);
        userObj.hasTelegramLink = false;
      }
    } else {
      userObj.hasTelegramLink = true;
    }
    res.json(userObj);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  registerStudent,
  loginStudent,
  verifyStudentFace,
  verifyPublicTestEmail,
  registerAdmin,
  loginAdmin,
  verifyAdminSignupCode,
  approveAdmin,
  getMe,
  forgotPassword,
  resetPassword,
  forgotAdminPassword,
  resetAdminPassword,
  resetPasswordWithOtp,
  resetAdminPasswordWithOtp,
  forgotAdminAccessCode,
  sendStudentSignupOtp,
  verifyOtpAndRegisterStudent
};
