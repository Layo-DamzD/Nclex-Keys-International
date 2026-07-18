let nodemailer = null;

try {
  nodemailer = require('nodemailer');
} catch {
  nodemailer = null;
}

let cachedTransporter = null;

const normalizeBaseUrl = (value) => {
  const raw = (value || '').trim();
  if (!raw) return '';
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
};

const getClientBaseUrl = () => {
  return (
    normalizeBaseUrl(process.env.FRONTEND_URL) ||
    normalizeBaseUrl(process.env.CLIENT_URL) ||
    normalizeBaseUrl(process.env.APP_URL) ||
    'http://localhost:5173'
  );
};

const getMailFrom = () => {
  return process.env.MAIL_FROM || process.env.SMTP_USER || null;
};

const isEmailConfigured = () => {
  if (!nodemailer) return false;

  const hasService = Boolean(process.env.SMTP_SERVICE);
  const hasHost = Boolean(process.env.SMTP_HOST);
  const hasAuth = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasFrom = Boolean(getMailFrom());

  return hasFrom && hasAuth && (hasService || hasHost);
};

const createTransporter = () => {
  if (!nodemailer || !isEmailConfigured()) return null;

  if (cachedTransporter) {
    return cachedTransporter;
  }

  const auth = {
    user: process.env.SMTP_USER,
    pass: String(process.env.SMTP_PASS || '').replace(/\s+/g, '')
  };

  if (process.env.SMTP_SERVICE) {
    cachedTransporter = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE,
      auth
    });
    return cachedTransporter;
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    typeof process.env.SMTP_SECURE === 'string'
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : port === 465;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth
  });

  return cachedTransporter;
};

const buildResetUrl = (path) => {
  const safePath = String(path || '').startsWith('/') ? path : `/${path || ''}`;
  return `${getClientBaseUrl()}${safePath}`;
};

const sendPasswordResetEmail = async ({
  to,
  name,
  resetPath,
  accountLabel = 'account'
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured', resetUrl: buildResetUrl(resetPath) };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable', resetUrl: buildResetUrl(resetPath) };
  }

  const resetUrl = buildResetUrl(resetPath);
  const displayName = name || 'there';
  const subject = `NCLEX KEYS International - ${accountLabel} password reset`;
  const text = [
    `Hello ${displayName},`,
    '',
    `We received a request to reset your ${accountLabel} password.`,
    'Use the link below to reset it (valid for 5 minutes):',
    resetUrl,
    '',
    'If you did not request this, please ignore this email.',
    '',
    'NCLEX KEYS International'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p>Hello ${displayName},</p>
      <p>We received a request to reset your <strong>${accountLabel}</strong> password.</p>
      <p>This link expires in <strong>5 minutes</strong>.</p>
      <p style="margin:20px 0;">
        <a href="${resetUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:8px;">
          Reset Password
        </a>
      </p>
      <p style="word-break:break-all;color:#4b5563;">If the button does not work, copy and paste this link:<br>${resetUrl}</p>
      <p>If you did not request this, you can ignore this email.</p>
      <p style="margin-top:24px;">NCLEX KEYS International</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true, resetUrl };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error',
      resetUrl
    };
  }
};

const sendPasswordResetOtpEmail = async ({
  to,
  name,
  otp,
  accountLabel = 'account'
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const subject = `NCLEX KEYS International - ${accountLabel} reset OTP`;
  const text = [
    `Hello ${displayName},`,
    '',
    `Use this OTP to reset your ${accountLabel} password: ${otp}`,
    'This OTP expires in 10 minutes.',
    '',
    'If you did not request this, please ignore this email.',
    '',
    'NCLEX KEYS International'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p>Hello ${displayName},</p>
      <p>Use this OTP to reset your <strong>${accountLabel}</strong> password:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;">
        ${otp}
      </div>
      <p style="margin-top:16px;">This OTP expires in <strong>10 minutes</strong>.</p>
      <p>If you did not request this, you can ignore this email.</p>
      <p style="margin-top:24px;">NCLEX KEYS International</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

const sendAdminSignupVerificationEmail = async ({
  to,
  name,
  verificationCode,
  accessCode
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const subject = 'NCLEX KEYS International - Admin signup verification';
  const text = [
    `Hello ${displayName},`,
    '',
    'Use this verification code to complete your admin signup:',
    verificationCode,
    '',
    accessCode
      ? `Your permanent access code: ${accessCode}`
      : 'Your account does not require an access code.',
    '',
    'Verification code expires in 10 minutes.',
    '',
    'NCLEX KEYS International'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p>Hello ${displayName},</p>
      <p>Use this verification code to complete your admin signup:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;">
        ${verificationCode}
      </div>
      <p style="margin-top:16px;">
        ${accessCode ? `Your permanent access code: <strong>${accessCode}</strong>` : 'Your account does not require an access code.'}
      </p>
      <p>Verification code expires in <strong>10 minutes</strong>.</p>
      <p style="margin-top:24px;">NCLEX KEYS International</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

const sendAdminAccessCodeEmail = async ({
  to,
  name,
  accessCode
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const subject = 'NCLEX KEYS International - Your admin access code';
  const text = [
    `Hello ${displayName},`,
    '',
    'Your admin account was created successfully.',
    `Your permanent admin access code is: ${accessCode || 'N/A'}`,
    '',
    'Keep this code private. You will need it during admin login after approval.',
    '',
    'NCLEX KEYS International'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p>Hello ${displayName},</p>
      <p>Your admin account was created successfully.</p>
      <p>Your permanent admin access code is:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;">
        ${accessCode || 'N/A'}
      </div>
      <p style="margin-top:16px;">Keep this code private. You will need it during admin login after approval.</p>
      <p style="margin-top:24px;">NCLEX KEYS International</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};


const sendExamSupportUsageEmail = async ({
  to = 'nclexkeysintl.academy@gmail.com',
  studentName,
  studentEmail,
  sessionId,
  message
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const subject = `NCLEX KEYS International - Exam Support Alert (${studentName || 'Student'})`;
  const text = [
    'A student has started using exam support.',
    '',
    `Student: ${studentName || 'Unknown'}`,
    `Email: ${studentEmail || 'Unknown'}`,
    `Session ID: ${sessionId || 'Unknown'}`,
    `First message: ${message || ''}`
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:640px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p style="margin:0 0 12px;">A student has started using exam support.</p>
      <table cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
        <tr><td style="font-weight:700;width:160px;">Student</td><td>${studentName || 'Unknown'}</td></tr>
        <tr><td style="font-weight:700;">Email</td><td>${studentEmail || 'Unknown'}</td></tr>
        <tr><td style="font-weight:700;">Session</td><td>${sessionId || 'Unknown'}</td></tr>
        <tr><td style="font-weight:700;">First Message</td><td>${message || ''}</td></tr>
      </table>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

const sendPublicTestLeadEmail = async ({
  to = process.env.PUBLIC_TEST_LEAD_TO || 'nclexkeysintl.academy@gmail.com',
  name,
  email,
  ip = 'Unknown',
  location = 'Unknown'
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const subject = `NCLEX KEYS International - Public Test Lead (${name || 'Unknown'})`;
  const text = [
    'New public test submission received.',
    '',
    `Name: ${name || 'Unknown'}`,
    `Email: ${email || 'Unknown'}`,
    `IP: ${ip || 'Unknown'}`,
    `Location: ${location || 'Unknown'}`
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:640px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p style="margin:0 0 12px;">New public test submission received.</p>
      <table cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
        <tr><td style="font-weight:700;width:160px;">Name</td><td>${name || 'Unknown'}</td></tr>
        <tr><td style="font-weight:700;">Email</td><td>${email || 'Unknown'}</td></tr>
        <tr><td style="font-weight:700;">IP Address</td><td>${ip || 'Unknown'}</td></tr>
        <tr><td style="font-weight:700;">Location</td><td>${location || 'Unknown'}</td></tr>
      </table>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

// Welcome email for new students
const sendStudentWelcomeEmail = async ({
  to,
  name,
  isSelfSignup = false
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const subject = 'Welcome to NCLEX KEYS International - Your Journey Starts Here!';
  const text = [
    `Hello ${displayName},`,
    '',
    'Welcome to NCLEX KEYS International! We are thrilled to have you on board.',
    '',
    'Your NCLEX journey starts here. We are committed to supporting your success every step of the way.',
    '',
    'Here\'s what you can do next:',
    '1. Complete your profile setup',
    '2. Take a diagnostic test to assess your knowledge',
    '3. Explore our study materials and resources',
    '',
    'If you have any questions, our support team is here to help.',
    '',
    'Best regards,',
    'The NCLEX KEYS International Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Welcome to NCLEX KEYS International! 🎉</h2>
      <p>Hello ${displayName},</p>
      <p>We are thrilled to have you on board. Your NCLEX journey starts here!</p>
      <p>We are committed to supporting your success every step of the way.</p>
      <h3 style="margin-top:24px;color:#111827;">Here's what you can do next:</h3>
      <ol style="margin:12px 0;padding-left:24px;">
        <li style="margin:8px 0;">Complete your profile setup</li>
        <li style="margin:8px 0;">Take a diagnostic test to assess your knowledge</li>
        <li style="margin:8px 0;">Explore our study materials and resources</li>
      </ol>
      <p style="margin-top:20px;">If you have any questions, our support team is here to help.</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The NCLEX KEYS International Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

// OTP verification email for student self-signup
const sendStudentOtpEmail = async ({
  to,
  name,
  otp
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const subject = 'NCLEX KEYS International - Verify Your Email';
  const text = [
    `Hello ${displayName},`,
    '',
    'Thank you for signing up with NCLEX KEYS International!',
    '',
    `Your email verification code is: ${otp}`,
    '',
    'This code expires in 10 minutes.',
    '',
    'If you did not create an account, please ignore this email.',
    '',
    'Best regards,',
    'The NCLEX KEYS International Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p>Hello ${displayName},</p>
      <p>Thank you for signing up with NCLEX KEYS International!</p>
      <p>Please verify your email address using the code below:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;margin:16px 0;">
        ${otp}
      </div>
      <p style="margin-top:16px;">This code expires in <strong>10 minutes</strong>.</p>
      <p style="color:#6b7280;">If you did not create an account, please ignore this email.</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The NCLEX KEYS International Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

// Email notification when admin assigns a test to a student
const sendTestAssignmentEmail = async ({
  to,
  studentName,
  testTitle,
  duration,
  proctored = false,
  adminName = 'Your Tutor'
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = studentName || 'there';
  const subject = `NCLEX KEYS International - New Test Assigned: ${testTitle}`;
  const proctoringTextBlock = proctored ? [
    '',
    '⚠️  PROCTORED EXAM — IMPORTANT RULES:',
    '',
    '• You must allow camera and microphone access before starting.',
    '• You must remain in fullscreen mode for the entire test.',
    '• Do NOT switch tabs, minimize the window, or leave the test.',
    '• Your webcam will take periodic snapshots during the exam.',
    '• 3 violations will result in AUTOMATIC SUBMISSION of your test.',
    '',
    'Violations include:',
    '  1. Switching to another tab or minimizing the browser',
    '  2. Clicking away from the test window',
    '  3. Exiting fullscreen mode',
    '',
    'Make sure you are in a quiet, well-lit room with no distractions before starting.',
    ''
  ] : [];

  const text = [
    `Hello ${displayName},`,
    '',
    `${adminName} has assigned a new test to you.`,
    '',
    `Test: ${testTitle}`,
    `Duration: ${duration} minutes`,
    ...proctoringTextBlock,
    'Log in to your account to take the test when you are ready.',
    '',
    'Good luck!',
    '',
    'NCLEX KEYS International'
  ].join('\n');

  const baseUrl = getClientBaseUrl();

  const proctoringHtmlBlock = proctored ? `
      <div style="margin:20px 0;padding:20px;background:#fef2f2;border:2px solid #dc2626;border-radius:10px;">
        <h3 style="margin:0 0 12px;color:#dc2626;font-size:16px;">⚠️ PROCTORED EXAM — IMPORTANT RULES</h3>
        <ul style="margin:0 0 16px;padding-left:20px;color:#374151;line-height:1.8;">
          <li>You must allow <strong>camera and microphone</strong> access before starting.</li>
          <li>You must remain in <strong>fullscreen mode</strong> for the entire test.</li>
          <li>Do <strong>NOT</strong> switch tabs, minimize the window, or leave the test.</li>
          <li>Your webcam will take <strong>periodic snapshots</strong> during the exam.</li>
          <li><strong style="color:#dc2626;">3 violations = automatic submission</strong> of your test.</li>
        </ul>
        <div style="background:#fff;border:1px solid #fca5a5;border-radius:8px;padding:14px;">
          <p style="margin:0 0 8px;font-weight:700;color:#991b1b;font-size:14px;">What counts as a violation:</p>
          <ol style="margin:0;padding-left:20px;color:#374151;line-height:2;font-size:14px;">
            <li>Switching to another tab or minimizing the browser</li>
            <li>Clicking away from the test window</li>
            <li>Exiting fullscreen mode (pressing Escape, etc.)</li>
          </ol>
        </div>
        <p style="margin:14px 0 0;color:#991b1b;font-size:14px;">
          📸 Make sure you are in a <strong>quiet, well-lit room</strong> with no distractions before starting.
        </p>
      </div>
  ` : '';

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">NCLEX KEYS International</h2>
      <p>Hello ${displayName},</p>
      <p><strong>${adminName}</strong> has assigned a new test to you:</p>
      <table cellpadding="10" cellspacing="0" style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;margin:16px 0;">
        <tr>
          <td style="font-weight:700;width:140px;border-bottom:1px solid #e5e7eb;">Test</td>
          <td style="border-bottom:1px solid #e5e7eb;">${testTitle}</td>
        </tr>
        <tr>
          <td style="font-weight:700;">Duration</td>
          <td>${duration} minutes</td>
        </tr>
        ${proctored ? `<tr><td style="font-weight:700;">Proctored</td><td style="color:#dc2626;font-weight:600;">Yes — camera &amp; mic required</td></tr>` : ''}
      </table>
      ${proctoringHtmlBlock}
      <p style="margin:20px 0;">
        <a href="${baseUrl}/login" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">
          Log In to Take Test
        </a>
      </p>
      <p style="color:#6b7280;">If the button does not work, go to: ${baseUrl}/login</p>
      <p style="margin-top:20px;">Good luck with your test!</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The NCLEX KEYS International Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

// Email notification when a chat is escalated to human support
const sendChatEscalationEmail = async ({
  to = process.env.CHAT_ESCALATION_EMAIL_TO || 'nclexkeysintl.academy@gmail.com',
  visitorName = 'Unknown',
  visitorEmail = '',
  sessionId,
  reason = '',
  messageCount = 0,
  lastMessage = '',
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const baseUrl = getClientBaseUrl();
  const adminChatUrl = `${baseUrl}/admin/dashboard`;

  const subject = `[URGENT] NCLEX KEYS - Chat Escalation from ${visitorName}`;
  const text = [
    'A visitor/student has escalated a chat conversation to human support.',
    '',
    `Name: ${visitorName}`,
    visitorEmail ? `Email: ${visitorEmail}` : '',
    `Session ID: ${sessionId}`,
    `Messages in conversation: ${messageCount}`,
    reason ? `Reason: ${reason}` : 'No reason provided.',
    lastMessage ? `Last message: "${lastMessage}"` : '',
    '',
    'Please log in to the admin dashboard to view the full conversation and respond.',
    adminChatUrl,
    '',
    'NCLEX KEYS International'
  ].filter(Boolean).join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:640px;margin:0 auto;padding:24px;">
      <div style="background:linear-gradient(135deg,#1d4ed8,#7c3aed);padding:20px 24px;border-radius:12px 12px 0 0;margin:-24px -24px 20px;">
        <h2 style="margin:0;color:#ffffff;font-size:18px;">
          <span style="margin-right:8px;">&#x1F514;</span> New Chat Escalation
        </h2>
      </div>
      <p style="margin:0 0 16px;color:#374151;">A visitor/student has escalated a chat conversation and needs human support.</p>
      <table cellpadding="10" cellspacing="0" style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;margin:0 0 16px;">
        <tr>
          <td style="font-weight:700;width:160px;border-bottom:1px solid #e5e7eb;color:#475569;">Name</td>
          <td style="border-bottom:1px solid #e5e7eb;">${visitorName}</td>
        </tr>
        ${visitorEmail ? `<tr>
          <td style="font-weight:700;border-bottom:1px solid #e5e7eb;color:#475569;">Email</td>
          <td style="border-bottom:1px solid #e5e7eb;">${visitorEmail}</td>
        </tr>` : ''}
        <tr>
          <td style="font-weight:700;border-bottom:1px solid #e5e7eb;color:#475569;">Session ID</td>
          <td style="border-bottom:1px solid #e5e7eb;font-family:monospace;font-size:0.85rem;color:#64748b;">${sessionId}</td>
        </tr>
        <tr>
          <td style="font-weight:700;border-bottom:1px solid #e5e7eb;color:#475569;">Messages</td>
          <td style="border-bottom:1px solid #e5e7eb;">${messageCount}</td>
        </tr>
        ${reason ? `<tr>
          <td style="font-weight:700;border-bottom:1px solid #e5e7eb;color:#475569;">Reason</td>
          <td style="border-bottom:1px solid #e5e7eb;">${reason}</td>
        </tr>` : ''}
      </table>
      ${lastMessage ? `
        <div style="background:#f0f7ff;border:1px solid #bae6fd;border-radius:8px;padding:12px 16px;margin:0 0 16px;">
          <div style="font-size:0.75rem;font-weight:600;color:#0369a1;margin-bottom:4px;">LATEST MESSAGE</div>
          <div style="font-size:0.9rem;color:#1e293b;">"${lastMessage.length > 300 ? lastMessage.slice(0, 300) + '...' : lastMessage}"</div>
        </div>
      ` : ''}
      <p style="margin:20px 0 8px;">
        <a href="${adminChatUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">
          Open Admin Dashboard to Respond
        </a>
      </p>
      <p style="color:#6b7280;font-size:0.85rem;margin:0;">
        Go to <strong>Live Chat Support</strong> in the admin sidebar to view and respond to this conversation.
      </p>
      <p style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;color:#94a3b8;font-size:0.8rem;">
        NCLEX KEYS International &mdash; Automated Escalation Alert
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html,
      priority: 'high',
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

// Email notification when study materials are created or updated
const sendStudyMaterialUpdateEmail = async ({
  to,
  name,
  materialTitle,
  materialDescription = '',
  materialCategory = 'Study Guide',
  action = 'added', // 'added' or 'updated'
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const actionText = action === 'added' ? 'New Study Material Available' : 'Study Material Updated';
  const subject = `NCLEX KEYS International - ${actionText}: ${materialTitle}`;
  const baseUrl = getClientBaseUrl();
  const loginUrl = `${baseUrl}/login`;

  const text = [
    `Hello ${displayName},`,
    '',
    `Great news! A study material has been ${action} on NCLEX KEYS International.`,
    '',
    `Title: ${materialTitle}`,
    `Category: ${materialCategory}`,
    materialDescription ? `Description: ${materialDescription}` : '',
    '',
    'Log in to your account to access this material and start studying right away.',
    loginUrl,
    '',
    'Keep up the great work!',
    '',
    'Best regards,',
    'The NCLEX KEYS International Team'
  ].filter(Boolean).join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <div style="background:linear-gradient(135deg,#059669,#10b981);padding:20px 24px;border-radius:12px 12px 0 0;margin:-24px -24px 20px;">
        <h2 style="margin:0;color:#ffffff;font-size:18px;">${action === 'added' ? '&#x1F4DA; New Study Material Available!' : '&#x1F504; Study Material Updated!'}</h2>
      </div>
      <p>Hello ${displayName},</p>
      <p>Great news! A study material has been <strong>${action}</strong> on NCLEX KEYS International.</p>
      <table cellpadding="10" cellspacing="0" style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;margin:16px 0;">
        <tr>
          <td style="font-weight:700;width:140px;border-bottom:1px solid #e5e7eb;color:#475569;">Title</td>
          <td style="border-bottom:1px solid #e5e7eb;">${materialTitle}</td>
        </tr>
        <tr>
          <td style="font-weight:700;border-bottom:1px solid #e5e7eb;color:#475569;">Category</td>
          <td style="border-bottom:1px solid #e5e7eb;">${materialCategory}</td>
        </tr>
        ${materialDescription ? `<tr>
          <td style="font-weight:700;color:#475569;">Description</td>
          <td>${materialDescription}</td>
        </tr>` : ''}
      </table>
      <p style="margin:20px 0;">
        <a href="${loginUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">
          Log In to Access Material
        </a>
      </p>
      <p style="color:#6b7280;">If the button does not work, go to: ${loginUrl}</p>
      <p style="margin-top:20px;color:#374151;">Keep up the great work with your NCLEX preparation!</p>
      <p style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;color:#94a3b8;font-size:0.8rem;">
        Best regards,<br>The NCLEX KEYS International Team
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

// ── Account locked email — sent automatically when a student's account is
// locked after too many failed login attempts. Notifies the rightful owner
// that someone (possibly them, possibly not) has been trying to log in.
// Includes the IP and device info we have, plus the unlock time and a link
// to reset password in case it wasn't them.
const sendAccountLockedEmail = async ({
  to,
  name,
  unlockAt,
  failedAttempts,
  ip,
  userAgent,
  role = 'student',
  resetUrl
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const clientBaseUrl = getClientBaseUrl();
  const safeResetUrl = resetUrl || `${clientBaseUrl}/${role === 'admin' ? 'admin' : ''}/forgot-password`;

  // Format unlock time for display (e.g. "3:45 PM on Jul 12, 2026")
  let unlockDisplay = 'soon';
  let minutesLeft = 15;
  try {
    const d = unlockAt ? new Date(unlockAt) : null;
    if (d && !isNaN(d.getTime())) {
      unlockDisplay = d.toLocaleString(undefined, {
        hour: 'numeric', minute: '2-digit',
        month: 'short', day: 'numeric', year: 'numeric'
      });
      minutesLeft = Math.max(1, Math.ceil((d.getTime() - Date.now()) / 60000));
    }
  } catch {}

  const roleLabel = role === 'admin' ? 'admin' : 'student';
  const subject = `Security Alert — Your NCLEX KEYS ${role === 'admin' ? 'Admin ' : ''}Account Was Temporarily Locked`;

  const text = [
    `Hello ${displayName},`,
    '',
    `We detected ${failedAttempts} failed login attempts on your NCLEX KEYS International ${roleLabel} account.`,
    '',
    'For your protection, we have temporarily locked the account.',
    '',
    `The account will automatically unlock at: ${unlockDisplay} (in about ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'}).`,
    'After it unlocks, you can try logging in again with your correct password.',
    '',
    'Was this you?',
    '  • If yes — simply wait for the lock to expire, then log in with the correct password.',
    '  • If you forgot your password — use the "Forgot Password" link on the login page to reset it.',
    '  • If this was NOT you — someone else may be trying to access your account. We strongly recommend resetting your password now:',
    `    ${safeResetUrl}`,
    '',
    'Details of the most recent failed attempt:',
    `  • IP address: ${ip || 'Unknown'}`,
    `  • Device / browser: ${userAgent || 'Unknown'}`,
    `  • Time: ${new Date().toLocaleString()}`,
    '',
    'A few tips to keep your account safe:',
    '  • Use a strong, unique password you don\'t reuse on other sites.',
    '  • Never share your password or access code with anyone.',
    '  • NCLEX KEYS staff will never ask for your password.',
    '',
    'If you continue to have trouble, please contact support.',
    '',
    'Best regards,',
    'The NCLEX KEYS International Security Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#b91c1c;">NCLEX KEYS International</h2>
      <h3 style="margin:0 0 16px;color:#b91c1c;font-size:1.1rem;">Security Alert: Account Temporarily Locked</h3>
      <p>Hello ${displayName},</p>
      <p>We detected <strong>${failedAttempts} failed login attempts</strong> on your NCLEX KEYS International ${roleLabel} account. For your protection, we have temporarily locked it.</p>
      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:14px 16px;margin:16px 0;">
        <p style="margin:0 0 6px;"><strong>🔒 Account locked</strong></p>
        <p style="margin:0;color:#374151;">The account will automatically unlock at <strong>${unlockDisplay}</strong> (in about ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'}).</p>
        <p style="margin:6px 0 0;color:#374151;">After it unlocks, you can try logging in again with your correct password.</p>
      </div>
      <h4 style="margin:18px 0 8px;color:#111827;">Was this you?</h4>
      <ul style="margin:0 0 12px;padding-left:20px;color:#374151;">
        <li><strong>If yes</strong> — simply wait for the lock to expire, then log in with the correct password.</li>
        <li><strong>If you forgot your password</strong> — use the "Forgot Password" link on the login page.</li>
        <li><strong>If this was NOT you</strong> — someone may be trying to access your account. Reset your password now:</li>
      </ul>
      <p style="text-align:center;margin:18px 0;">
        <a href="${safeResetUrl}" style="display:inline-block;background:#dc2626;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">Reset My Password</a>
      </p>
      <h4 style="margin:18px 0 8px;color:#111827;">Details of the most recent failed attempt:</h4>
      <table style="width:100%;border-collapse:collapse;font-size:0.92rem;color:#374151;margin-bottom:16px;">
        <tr><td style="padding:4px 0;width:160px;color:#6b7280;">IP address:</td><td style="padding:4px 0;">${ip || 'Unknown'}</td></tr>
        <tr><td style="padding:4px 0;color:#6b7280;">Device / browser:</td><td style="padding:4px 0;">${userAgent || 'Unknown'}</td></tr>
        <tr><td style="padding:4px 0;color:#6b7280;">Time:</td><td style="padding:4px 0;">${new Date().toLocaleString()}</td></tr>
      </table>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px 14px;margin-top:16px;">
        <p style="margin:0 0 6px;font-weight:600;color:#111827;">Tips to keep your account safe:</p>
        <ul style="margin:0;padding-left:20px;color:#374151;">
          <li>Use a strong, unique password you don't reuse on other sites.</li>
          <li>Never share your password or access code with anyone.</li>
          <li>NCLEX KEYS staff will never ask for your password.</li>
        </ul>
      </div>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The NCLEX KEYS International Security Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

// ── New-device face verification lockout email ──
// Fired when a student fails face verification 3 times while logging in
// from a new (untrusted) device. The new device was NOT granted access —
// this email tells the student someone tried to log in, that the attempt
// was blocked, and what to do next.
//
// NOTE: This is independent of the password-failure lockout email above.
// It only triggers on the new-device face verification flow (see
// NewDeviceFaceVerify.jsx on the client + /api/student/face-descriptor/notify-face-verify-lockout
// on the server). Even though proctoring is currently disabled globally,
// new-device face verification can still kick in for any student who has
// a face descriptor enrolled, so this notification should always be wired up.
const sendNewDeviceFaceVerifyFailedEmail = async ({
  to,
  name,
  ip,
  userAgent,
  attemptedAt,
  resetUrl
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = name || 'there';
  const clientBaseUrl = getClientBaseUrl();
  const safeResetUrl = resetUrl || `${clientBaseUrl}/forgot-password`;
  const when = attemptedAt ? new Date(attemptedAt) : new Date();
  const whenDisplay = when.toLocaleString(undefined, {
    hour: 'numeric', minute: '2-digit',
    month: 'short', day: 'numeric', year: 'numeric'
  });

  const subject = 'NCLEX KEYS International - New device login attempt blocked';

  const text = [
    `Hello ${displayName},`,
    '',
    'Someone tried to log in to your NCLEX KEYS International student account from a NEW device and failed our face-verification check 3 times.',
    '',
    'Good news: the login was BLOCKED. The new device was NOT given access to your account, and your account is still safe.',
    '',
    'You can try logging in again from this device in 15 minutes.',
    '',
    'Was this you?',
    '  • If yes — wait 15 minutes, then try again. Make sure you are in a well-lit room, face the camera directly, and remove glasses, hats, or face coverings. You can also log in from a device you have used before — that device is already trusted and will not require face verification.',
    '  • If you forgot your password — use the "Forgot Password" link on the login page to reset it:',
    `    ${safeResetUrl}`,
    '  • If this was NOT you — someone may have your password. We strongly recommend resetting your password right now:',
    `    ${safeResetUrl}`,
    '',
    'Details of the attempt:',
    `  • IP address: ${ip || 'Unknown'}`,
    `  • Device / browser: ${userAgent || 'Unknown'}`,
    `  • Time: ${whenDisplay}`,
    '',
    'A few tips to keep your account safe:',
    '  • Use a strong, unique password you don\'t reuse on other sites.',
    '  • Never share your password or access code with anyone.',
    '  • NCLEX KEYS staff will never ask for your password.',
    '',
    'If you continue to have trouble, please contact support.',
    '',
    'Best regards,',
    'The NCLEX KEYS International Security Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#b91c1c;">NCLEX KEYS International</h2>
      <h3 style="margin:0 0 16px;color:#b91c1c;font-size:1.1rem;">Security Alert: New device login attempt blocked</h3>
      <p>Hello ${displayName},</p>
      <p>Someone tried to log in to your NCLEX KEYS International student account from a <strong>new device</strong> and failed our face-verification check <strong>3 times</strong>.</p>
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:14px 16px;margin:16px 0;">
        <p style="margin:0 0 6px;"><strong>✓ Login blocked</strong></p>
        <p style="margin:0;color:#374151;">The new device was <strong>NOT</strong> given access to your account. Your account is still safe.</p>
        <p style="margin:6px 0 0;color:#374151;">You can try logging in again from this device in <strong>15 minutes</strong>.</p>
      </div>
      <h4 style="margin:18px 0 8px;color:#111827;">Was this you?</h4>
      <ul style="margin:0 0 12px;padding-left:20px;color:#374151;">
        <li><strong>If yes</strong> — wait 15 minutes, then try again. Make sure you are in a well-lit room, face the camera directly, and remove glasses, hats, or face coverings. You can also log in from a device you have used before — that device is already trusted and will not require face verification.</li>
        <li><strong>If you forgot your password</strong> — use the "Forgot Password" link on the login page.</li>
        <li><strong>If this was NOT you</strong> — someone may have your password. Reset your password now:</li>
      </ul>
      <p style="text-align:center;margin:18px 0;">
        <a href="${safeResetUrl}" style="display:inline-block;background:#dc2626;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">Reset My Password</a>
      </p>
      <h4 style="margin:18px 0 8px;color:#111827;">Details of the attempt:</h4>
      <table style="width:100%;border-collapse:collapse;font-size:0.92rem;color:#374151;margin-bottom:16px;">
        <tr><td style="padding:4px 0;width:160px;color:#6b7280;">IP address:</td><td style="padding:4px 0;">${ip || 'Unknown'}</td></tr>
        <tr><td style="padding:4px 0;color:#6b7280;">Device / browser:</td><td style="padding:4px 0;">${userAgent || 'Unknown'}</td></tr>
        <tr><td style="padding:4px 0;color:#6b7280;">Time:</td><td style="padding:4px 0;">${whenDisplay}</td></tr>
      </table>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px 14px;margin-top:16px;">
        <p style="margin:0 0 6px;font-weight:600;color:#111827;">Tips to keep your account safe:</p>
        <ul style="margin:0;padding-left:20px;color:#374151;">
          <li>Use a strong, unique password you don't reuse on other sites.</li>
          <li>Never share your password or access code with anyone.</li>
          <li>NCLEX KEYS staff will never ask for your password.</li>
        </ul>
      </div>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The NCLEX KEYS International Security Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getMailFrom(),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: 'send_failed',
      error: error?.message || 'Unknown email error'
    };
  }
};

module.exports = {
  isEmailConfigured,
  sendPasswordResetEmail,
  sendPasswordResetOtpEmail,
  sendAdminSignupVerificationEmail,
  sendAdminAccessCodeEmail,
  sendPublicTestLeadEmail,
  sendExamSupportUsageEmail,
  buildResetUrl,
  sendStudentWelcomeEmail,
  sendStudentOtpEmail,
  sendTestAssignmentEmail,
  sendChatEscalationEmail,
  sendStudyMaterialUpdateEmail,
  sendAccountLockedEmail,
  sendNewDeviceFaceVerifyFailedEmail,
};
