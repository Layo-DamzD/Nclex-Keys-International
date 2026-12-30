let nodemailer = null;

try {
  nodemailer = require('nodemailer');
} catch {
  nodemailer = null;
}

// HTTPS is always available in Node — used by the Brevo API path.
const https = require('https');

let cachedTransporter = null;
let cachedBrevoTransporter = null;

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

// Resolve the sender address for an admin/superadmin action. Returns the admin's
// branded senderEmail if set, otherwise falls back to the global MAIL_FROM.
// `user` is a Mongoose doc or lean object: { senderEmail, name, role }.
// Brand rules:
//   - superadmin → "Boss<FirstName>" <senderEmail>  (e.g. "BossB" <BossB@nclexkeysintl.com>)
//   - admin      → "Coach<FirstName>" <senderEmail> (e.g. "CoachDimeji" <CoachDimeji@nclexkeysintl.com>)
//   - fallback   → MAIL_FROM (already in "Name <email>" form)
const getSenderForUser = (user) => {
  if (user && user.senderEmail) {
    const firstName = String(user.name || '').trim().split(/\s+/)[0] || '';
    const prefix = user.role === 'superadmin' ? 'Boss' : 'Coach';
    const displayName = firstName ? `${prefix}${firstName}` : prefix;
    return `${displayName} <${user.senderEmail}>`;
  }
  return getMailFrom();
};

// Auto-generate a branded sender address from a person's name + role.
// superadmin → Boss<FirstName>@nclexkeysintl.com
// admin      → Coach<FirstName>@nclexkeysintl.com
// Returns null if the name is empty or the domain isn't configured.
const BRAND_DOMAIN = process.env.BRAND_DOMAIN || 'nclexkeysintl.com';
const generateSenderEmailForAdmin = (name, role) => {
  const firstName = String(name || '').trim().split(/\s+/)[0];
  if (!firstName) return null;
  // Sanitize: keep only letters (strips accents, punctuation, etc.)
  const clean = firstName.replace(/[^A-Za-z]/g, '');
  if (!clean) return null;
  const prefix = role === 'superadmin' ? 'Boss' : 'Coach';
  return `${prefix}${clean}@${BRAND_DOMAIN}`;
};

// Parse a "Name <email>" or "email" string into Brevo's { name, email } shape.
const parseSender = (raw) => {
  const s = String(raw || '').trim();
  if (!s) return { name: '', email: '' };
  const m = s.match(/^(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].trim(), email: m[2].trim() };
  return { name: '', email: s };
};

// === BREVO API PATH =====================================================
// Brevo (formerly Sendinblue) provides a REST API at https://api.brevo.com
// that runs over HTTPS (port 443). This is NOT blocked by Render's free tier,
// unlike SMTP (ports 587/465). Free plan: 300 emails/day = ~9,000/month,
// which is far more than Nursing Exam Keys will ever need for OTPs.
//
// Setup (one-time):
//   1. Sign up at https://www.brevo.com (free)
//   2. Go to Settings → SMTP & API → Generate API key (v3)
//   3. Add the sender email (nursingexamkeys@gmail.com) under
//      Settings → Senders & IP → Add a Sender. Brevo sends a confirmation
//      email; click the link to verify.
//   4. Set BREVO_API_KEY on Render (and locally in server/.env if testing)
//   5. Restart the service — done.
//
// When BREVO_API_KEY is set, ALL outgoing email goes through Brevo's API,
// ignoring the SMTP_* config entirely. This is intentional — SMTP on
// Render free is unreliable.
const sendViaBrevo = ({ from, to, subject, text, html }) => {
  return new Promise((resolve, reject) => {
    const apiKey = process.env.BREVO_API_KEY;
    const senderRaw = from || getMailFrom() || process.env.SMTP_USER;
    if (!apiKey) {
      const err = new Error('Brevo API key not configured');
      err.code = 'EBREVO_NOKEY';
      return reject(err);
    }
    if (!senderRaw) {
      const err = new Error('No sender address configured (set MAIL_FROM)');
      err.code = 'EBREVO_NOSENDER';
      return reject(err);
    }

    const sender = parseSender(senderRaw);
    const payload = JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html || text,
      textContent: text
    });

    const options = {
      hostname: 'api.brevo.com',
      path: '/v3/smtp/email',
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'accept': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve({ messageId: JSON.parse(body).messageId, response: body });
          } catch {
            resolve({ response: body });
          }
        } else {
          const err = new Error(
            `Brevo API error ${res.statusCode}: ${body.slice(0, 500)}`
          );
          err.code = `EBREVO_${res.statusCode}`;
          err.statusCode = res.statusCode;
          err.responseBody = body;
          reject(err);
        }
      });
    });

    req.on('error', (e) => {
      e.code = e.code || 'EBREVO_NETWORK';
      reject(e);
    });

    // 15-second hard timeout so a hung Brevo call never blocks the request.
    req.setTimeout(15000, () => {
      req.destroy(new Error('Brevo API timeout (15s)'));
    });

    req.write(payload);
    req.end();
  });
};

// Returns a "fake transporter" whose .sendMail() routes to Brevo's API.
// This lets every existing email function in this file work without any
// modification — they just call transporter.sendMail() as usual.
const createBrevoTransporter = () => {
  if (cachedBrevoTransporter) return cachedBrevoTransporter;
  cachedBrevoTransporter = {
    sendMail: async (opts) => {
      const result = await sendViaBrevo({
        from: opts.from,
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        html: opts.html
      });
      return { messageId: result.messageId || `brevo-${Date.now()}`, response: result.response || 'ok' };
    },
    verify: async () => true,
    close: () => {}
  };
  return cachedBrevoTransporter;
};

const isEmailConfigured = () => {
  // Brevo API path — preferred on Render free tier (HTTPS, not SMTP)
  if (process.env.BREVO_API_KEY) return true;

  if (!nodemailer) return false;

  const hasService = Boolean(process.env.SMTP_SERVICE);
  const hasHost = Boolean(process.env.SMTP_HOST);
  const hasAuth = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
  const hasFrom = Boolean(getMailFrom());

  return hasFrom && hasAuth && (hasService || hasHost);
};

// Explicit timeouts so SMTP failures are fast (≤15s) instead of silently
// hanging for 2 minutes on platforms that block outbound SMTP (e.g. Render
// free/shared tier). All values in milliseconds.
const SMTP_CONNECTION_TIMEOUT_MS = Number(process.env.SMTP_CONNECTION_TIMEOUT_MS || 15000);
const SMTP_GREETING_TIMEOUT_MS = Number(process.env.SMTP_GREETING_TIMEOUT_MS || 10000);
const SMTP_SOCKET_TIMEOUT_MS = Number(process.env.SMTP_SOCKET_TIMEOUT_MS || 20000);

const parseSecureFlag = (fallback) => {
  if (typeof process.env.SMTP_SECURE !== 'string') return fallback;
  const v = process.env.SMTP_SECURE.trim().toLowerCase();
  if (v === '' ) return fallback;
  return v === 'true' || v === '1' || v === 'yes';
};

const createTransporter = () => {
  // Brevo API path — preferred when BREVO_API_KEY is set (works on Render free tier)
  if (process.env.BREVO_API_KEY) {
    return createBrevoTransporter();
  }

  if (!nodemailer || !isEmailConfigured()) return null;

  if (cachedTransporter) {
    return cachedTransporter;
  }

  const auth = {
    user: process.env.SMTP_USER,
    pass: String(process.env.SMTP_PASS || '').replace(/\s+/g, '')
  };

  const timeouts = {
    connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
    greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
    socketTimeout: SMTP_SOCKET_TIMEOUT_MS
  };

  // If SMTP_PORT (or SMTP_SECURE) is explicitly set, prefer the explicit
  // host/port path even when SMTP_SERVICE is set. This lets us force port
  // 465/SSL on platforms where the default 587/STARTTLS is blocked.
  const hasExplicitPort = typeof process.env.SMTP_PORT === 'string' && process.env.SMTP_PORT.trim() !== '';
  const hasExplicitHost = typeof process.env.SMTP_HOST === 'string' && process.env.SMTP_HOST.trim() !== '';
  const hasExplicitSecure = typeof process.env.SMTP_SECURE === 'string' && process.env.SMTP_SECURE.trim() !== '';

  if (process.env.SMTP_SERVICE && !hasExplicitPort && !hasExplicitHost) {
    cachedTransporter = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE,
      auth,
      ...timeouts
    });
    return cachedTransporter;
  }

  // Explicit host/port path (also used when overriding a service preset).
  const host = process.env.SMTP_HOST || (process.env.SMTP_SERVICE === 'gmail' ? 'smtp.gmail.com' : 'localhost');
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = parseSecureFlag(port === 465);

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth,
    ...timeouts
  });

  return cachedTransporter;
};

// Categorize SMTP / Brevo errors so callers can surface a useful reason to
// the user instead of a generic "send_failed". This is critical on platforms
// like Render where outbound SMTP may be blocked — the user needs to know
// it's a network issue, not a credentials issue.
const categorizeSmtpError = (error) => {
  const code = String(error?.code || '').toUpperCase();
  const msg = String(error?.message || '').toLowerCase();

  // Brevo API errors (codes like EBREVO_400, EBREVO_401, EBREVO_403, etc.)
  if (code === 'EBREVO_401' || code === 'EBREVO_403') {
    return { reason: 'auth_failed', hint: 'Brevo API key is invalid or revoked. Generate a new one in Brevo → Settings → SMTP & API.' };
  }
  if (code === 'EBREVO_400') {
    return { reason: 'brevo_bad_request', hint: 'Brevo rejected the email (often an unverified sender). Verify the sender address in Brevo → Senders & IP.' };
  }
  if (code === 'EBREVO_429') {
    return { reason: 'brevo_rate_limit', hint: 'Brevo daily free-tier limit (300/day) hit. Wait 24h or upgrade Brevo plan.' };
  }
  if (code === 'EBREVO_5' || /^EBREVO_5\d\d$/.test(code) || code === 'EBREVO_NETWORK' || /brevo.*timeout/i.test(msg)) {
    return { reason: 'brevo_unreachable', hint: 'Could not reach Brevo API over HTTPS. Check Render outbound network / Brevo status.' };
  }

  // SMTP errors
  if (code === 'EAUTH') {
    return { reason: 'auth_failed', hint: 'Invalid SMTP credentials. Generate a fresh Gmail App Password.' };
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET' || code === 'ECONNECTION' || code === 'ENOTFOUND' || /timeout|connection|econnrefused|econnreset/i.test(msg)) {
    return { reason: 'smtp_timeout', hint: 'SMTP connection failed — outbound SMTP may be blocked on this host (Render free tier). Set BREVO_API_KEY to use the HTTPS API path.' };
  }
  if (code === 'ESTREAM' || /stream|tls|ssl/i.test(msg)) {
    return { reason: 'smtp_tls_error', hint: 'TLS/SSL handshake failed — try toggling SMTP_SECURE or switching SMTP_PORT between 465 and 587.' };
  }
  return { reason: 'send_failed', hint: 'Email send failed for an unknown reason.' };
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
  const subject = `Nursing Exam Keys International Institute - ${accountLabel} password reset`;
  const text = [
    `Hello ${displayName},`,
    '',
    `We received a request to reset your ${accountLabel} password.`,
    'Use the link below to reset it (valid for 5 minutes):',
    resetUrl,
    '',
    'If you did not request this, please ignore this email.',
    '',
    'Nursing Exam Keys International Institute'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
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
      <p style="margin-top:24px;">Nursing Exam Keys International Institute</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  const subject = `Nursing Exam Keys International Institute - ${accountLabel} reset OTP`;
  const text = [
    `Hello ${displayName},`,
    '',
    `Use this OTP to reset your ${accountLabel} password: ${otp}`,
    'This OTP expires in 10 minutes.',
    '',
    'If you did not request this, please ignore this email.',
    '',
    'Nursing Exam Keys International Institute'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
      <p>Hello ${displayName},</p>
      <p>Use this OTP to reset your <strong>${accountLabel}</strong> password:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;">
        ${otp}
      </div>
      <p style="margin-top:16px;">This OTP expires in <strong>10 minutes</strong>.</p>
      <p>If you did not request this, you can ignore this email.</p>
      <p style="margin-top:24px;">Nursing Exam Keys International Institute</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  const subject = 'Nursing Exam Keys International Institute - Admin signup verification';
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
    'Nursing Exam Keys International Institute'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
      <p>Hello ${displayName},</p>
      <p>Use this verification code to complete your admin signup:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;">
        ${verificationCode}
      </div>
      <p style="margin-top:16px;">
        ${accessCode ? `Your permanent access code: <strong>${accessCode}</strong>` : 'Your account does not require an access code.'}
      </p>
      <p>Verification code expires in <strong>10 minutes</strong>.</p>
      <p style="margin-top:24px;">Nursing Exam Keys International Institute</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  const subject = 'Nursing Exam Keys International Institute - Your admin access code';
  const text = [
    `Hello ${displayName},`,
    '',
    'Your admin account was created successfully.',
    `Your permanent admin access code is: ${accessCode || 'N/A'}`,
    '',
    'Keep this code private. You will need it during admin login after approval.',
    '',
    'Nursing Exam Keys International Institute'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
      <p>Hello ${displayName},</p>
      <p>Your admin account was created successfully.</p>
      <p>Your permanent admin access code is:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;">
        ${accessCode || 'N/A'}
      </div>
      <p style="margin-top:16px;">Keep this code private. You will need it during admin login after approval.</p>
      <p style="margin-top:24px;">Nursing Exam Keys International Institute</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
      error: error?.message || 'Unknown email error'
    };
  }
};


const sendExamSupportUsageEmail = async ({
  to = 'nursingexamkeys@gmail.com',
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

  const subject = `Nursing Exam Keys International Institute - Exam Support Alert (${studentName || 'Student'})`;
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
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
      error: error?.message || 'Unknown email error'
    };
  }
};

const sendPublicTestLeadEmail = async ({
  to = process.env.PUBLIC_TEST_LEAD_TO || 'nursingexamkeys@gmail.com',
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

  const subject = `Nursing Exam Keys International Institute - Public Test Lead (${name || 'Unknown'})`;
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
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  const subject = 'Welcome to Nursing Exam Keys International Institute - Your Journey Starts Here!';
  const text = [
    `Hello ${displayName},`,
    '',
    'Welcome to Nursing Exam Keys International Institute! We are thrilled to have you on board.',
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
    'The Nursing Exam Keys International Institute Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Welcome to Nursing Exam Keys International Institute! 🎉</h2>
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
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Team</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  const subject = 'Nursing Exam Keys International Institute - Verify Your Email';
  const text = [
    `Hello ${displayName},`,
    '',
    'Thank you for signing up with Nursing Exam Keys International Institute!',
    '',
    `Your email verification code is: ${otp}`,
    '',
    'This code expires in 10 minutes.',
    '',
    'If you did not create an account, please ignore this email.',
    '',
    'Best regards,',
    'The Nursing Exam Keys International Institute Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
      <p>Hello ${displayName},</p>
      <p>Thank you for signing up with Nursing Exam Keys International Institute!</p>
      <p>Please verify your email address using the code below:</p>
      <div style="display:inline-block;font-size:28px;letter-spacing:6px;font-weight:700;background:#eef2ff;color:#1d4ed8;padding:12px 16px;border-radius:8px;margin:16px 0;">
        ${otp}
      </div>
      <p style="margin-top:16px;">This code expires in <strong>10 minutes</strong>.</p>
      <p style="color:#6b7280;">If you did not create an account, please ignore this email.</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Team</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  adminName = 'Your Tutor',
  senderUser = null
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = studentName || 'there';
  const subject = `Nursing Exam Keys International Institute - New Test Assigned: ${testTitle}`;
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
    'Nursing Exam Keys International Institute'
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
      <h2 style="margin:0 0 12px;color:#1d4ed8;">Nursing Exam Keys International Institute</h2>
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
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getSenderForUser(senderUser),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
      error: error?.message || 'Unknown email error'
    };
  }
};

// Email notification when a chat is escalated to human support
const sendChatEscalationEmail = async ({
  to = process.env.CHAT_ESCALATION_EMAIL_TO || 'nursingexamkeys@gmail.com',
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

  const subject = `[URGENT] Nursing Exam Keys - Chat Escalation from ${visitorName}`;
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
    'Nursing Exam Keys International Institute'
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
        Nursing Exam Keys International Institute &mdash; Automated Escalation Alert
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  senderUser = null,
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
  const subject = `Nursing Exam Keys International Institute - ${actionText}: ${materialTitle}`;
  const baseUrl = getClientBaseUrl();
  const loginUrl = `${baseUrl}/login`;

  const text = [
    `Hello ${displayName},`,
    '',
    `Great news! A study material has been ${action} on Nursing Exam Keys International Institute.`,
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
    'The Nursing Exam Keys International Institute Team'
  ].filter(Boolean).join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <div style="background:linear-gradient(135deg,#059669,#10b981);padding:20px 24px;border-radius:12px 12px 0 0;margin:-24px -24px 20px;">
        <h2 style="margin:0;color:#ffffff;font-size:18px;">${action === 'added' ? '&#x1F4DA; New Study Material Available!' : '&#x1F504; Study Material Updated!'}</h2>
      </div>
      <p>Hello ${displayName},</p>
      <p>Great news! A study material has been <strong>${action}</strong> on Nursing Exam Keys International Institute.</p>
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
        Best regards,<br>The Nursing Exam Keys International Institute Team
      </p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: getSenderForUser(senderUser),
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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
  const subject = `Security Alert — Your Nursing Exam Keys ${role === 'admin' ? 'Admin ' : ''}Account Was Temporarily Locked`;

  const text = [
    `Hello ${displayName},`,
    '',
    `We detected ${failedAttempts} failed login attempts on your Nursing Exam Keys International Institute ${roleLabel} account.`,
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
    '  • Nursing Exam Keys staff will never ask for your password.',
    '',
    'If you continue to have trouble, please contact support.',
    '',
    'Best regards,',
    'The Nursing Exam Keys International Institute Security Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#b91c1c;">Nursing Exam Keys International Institute</h2>
      <h3 style="margin:0 0 16px;color:#b91c1c;font-size:1.1rem;">Security Alert: Account Temporarily Locked</h3>
      <p>Hello ${displayName},</p>
      <p>We detected <strong>${failedAttempts} failed login attempts</strong> on your Nursing Exam Keys International Institute ${roleLabel} account. For your protection, we have temporarily locked it.</p>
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
          <li>Nursing Exam Keys staff will never ask for your password.</li>
        </ul>
      </div>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Security Team</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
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

  const subject = 'Nursing Exam Keys International Institute - New device login attempt blocked';

  const text = [
    `Hello ${displayName},`,
    '',
    'Someone tried to log in to your Nursing Exam Keys International Institute student account from a NEW device and failed our face-verification check 3 times.',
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
    '  • Nursing Exam Keys staff will never ask for your password.',
    '',
    'If you continue to have trouble, please contact support.',
    '',
    'Best regards,',
    'The Nursing Exam Keys International Institute Security Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#b91c1c;">Nursing Exam Keys International Institute</h2>
      <h3 style="margin:0 0 16px;color:#b91c1c;font-size:1.1rem;">Security Alert: New device login attempt blocked</h3>
      <p>Hello ${displayName},</p>
      <p>Someone tried to log in to your Nursing Exam Keys International Institute student account from a <strong>new device</strong> and failed our face-verification check <strong>3 times</strong>.</p>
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
          <li>Nursing Exam Keys staff will never ask for your password.</li>
        </ul>
      </div>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Security Team</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
      error: error?.message || 'Unknown email error'
    };
  }
};

// === CPR (Clinical / Candidate Performance Report) ============================
// Sent automatically after a student completes an Assessment or CAT session.
// Mirrors the official NCLEX Candidate Performance Report: pass/fail, theta,
// confidence, per-Client-Need breakdown, strengths/weaknesses, and study tips.
//
// `answers` is the saved TestResult.answers array — each entry has at least:
//   { isCorrect, clientNeed, category, parentCaseStudyId, questionId }
// `testResult` is the saved TestResult doc with: theta, se, percentage, passed,
//   totalQuestions, score, totalPoints, earnedPoints, timeTaken, testType.
const sendCPRReportEmail = async ({
  to,
  studentName = 'there',
  testType = 'assessment', // 'assessment' | 'cat'
  testResult,
  answers = []
}) => {
  if (!isEmailConfigured()) {
    return { sent: false, reason: 'not_configured' };
  }
  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'transporter_unavailable' };
  }

  const displayName = studentName || 'there';
  const isCat = String(testType).toLowerCase() === 'cat';
  const testLabel = isCat ? 'CAT Adaptive Test' : 'Assessment';

  // Pass/fail — for CAT, `passed` may be null (CAT has no binary pass/fail mid-run)
  // In that case we derive from theta: theta >= -0.18 ≈ NCLEX pass threshold (95% CI)
  const passed = testResult?.passed === true
    || (testResult?.passed === null && typeof testResult?.theta === 'number' && testResult.theta >= -0.18);
  const passLabel = passed ? 'PASSED' : 'NEEDS IMPROVEMENT';
  const passColor = passed ? '#16a34a' : '#dc2626';
  const passBg = passed ? '#dcfce7' : '#fee2e2';

  // Theta / SE / confidence
  const theta = Number(testResult?.theta ?? 0).toFixed(2);
  const se = Number(testResult?.se ?? 0).toFixed(2);
  const seNum = Number(testResult?.se ?? 1);
  const confPct = isFinite(seNum) ? Math.max(0, Math.min(100, Math.round((1 - seNum) * 100))) : 0;
  const confLabel = confPct >= 95 ? 'Very High'
    : confPct >= 80 ? 'High'
    : confPct >= 60 ? 'Moderate'
    : confPct >= 40 ? 'Low' : 'Very Low';

  // Per-Client-Need breakdown — bucket answers by clientNeed
  // For case-study sub-questions, clientNeed is on the parent — already mirrored in answer.clientNeed
  const byCn = {};
  for (const a of answers) {
    const cn = a.clientNeed || a.category || 'Uncategorized';
    if (!byCn[cn]) byCn[cn] = { total: 0, correct: 0 };
    byCn[cn].total += 1;
    if (a.isCorrect === true) byCn[cn].correct += 1;
  }
  // Sort: weakest first (lowest %) so the student sees priorities at the top
  const cnRows = Object.entries(byCn)
    .map(([cn, v]) => ({
      cn,
      total: v.total,
      correct: v.correct,
      pct: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0
    }))
    .sort((a, b) => a.pct - b.pct);

  const overallPct = testResult?.percentage ?? 0;
  const totalQuestions = testResult?.totalQuestions ?? answers.length;
  const correctCount = testResult?.score ?? answers.filter(a => a.isCorrect === true).length;
  // partial counts as incorrect (per user spec) — include legacy 'partial' answers in incorrectCount
  const incorrectCount = answers.filter(a => a.isCorrect === false || a.isCorrect === 'partial').length;
  const partialCount = 0; // legacy: partials now count as incorrect
  const timeTakenMin = Math.round(Number(testResult?.timeTaken ?? 0));

  // Strengths = top 2 categories by %, Weaknesses = bottom 2 by %
  const sortedByPct = [...cnRows].sort((a, b) => b.pct - a.pct);
  const strengths = sortedByPct.slice(0, 2).filter(r => r.pct >= 70);
  const weaknesses = cnRows.slice(0, 2).filter(r => r.pct < 70);

  // Subject + plain text
  const subject = `Your Nursing Exam Keys Performance Report — ${passLabel} (${testLabel})`;
  const text = [
    `Hello ${displayName},`,
    '',
    `Here is your Clinical Performance Report for the ${testLabel} you just completed.`,
    '',
    `RESULT: ${passLabel}`,
    `Score: ${correctCount}/${totalQuestions} (${overallPct}%)`,
    `Ability (theta): ${theta} ± ${se}`,
    `Confidence: ${confLabel} (${confPct}%)`,
    `Time taken: ${timeTakenMin} min`,
    '',
    'Performance by Client Need:',
    ...cnRows.map(r => `  • ${r.cn}: ${r.correct}/${r.total} (${r.pct}%)`),
    '',
    strengths.length > 0 ? `Strengths: ${strengths.map(s => s.cn).join(', ')}` : '',
    weaknesses.length > 0 ? `Focus areas: ${weaknesses.map(w => w.cn).join(', ')}` : '',
    '',
    'Log in to your dashboard to review detailed rationales for each question.',
    '',
    'Nursing Exam Keys International Institute'
  ].filter(Boolean).join('\n');

  // HTML email
  const cnTableRows = cnRows.map(r => {
    const status = r.pct >= 70 ? '<span style="color:#16a34a;font-weight:600;">Strong</span>'
      : r.pct >= 50 ? '<span style="color:#d97706;font-weight:600;">Average</span>'
      : '<span style="color:#dc2626;font-weight:600;">Weak</span>';
    const barColor = r.pct >= 70 ? '#16a34a' : r.pct >= 50 ? '#d97706' : '#dc2626';
    return `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:14px;">${r.cn}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:14px;">${r.correct}/${r.total}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:14px;">
          <div style="background:#f1f5f9;border-radius:4px;height:8px;width:80px;margin:0 auto;overflow:hidden;">
            <div style="background:${barColor};height:8px;width:${r.pct}%;"></div>
          </div>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">${r.pct}%</div>
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:14px;">${status}</td>
      </tr>`;
  }).join('');

  const baseUrl = getClientBaseUrl();
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:640px;margin:0 auto;padding:24px;">
      <div style="background:linear-gradient(135deg,#1d4ed8,#7c3aed);padding:20px 24px;border-radius:12px 12px 0 0;margin:-24px -24px 20px;">
        <h2 style="margin:0;color:#ffffff;font-size:20px;">Nursing Exam Keys International Institute</h2>
        <p style="margin:4px 0 0;color:#dbeafe;font-size:13px;">Clinical Performance Report (CPR)</p>
      </div>

      <p>Hello ${displayName},</p>
      <p>Here is your Clinical Performance Report for the <strong>${testLabel}</strong> you just completed.</p>

      <div style="background:${passBg};border:2px solid ${passColor};border-radius:12px;padding:20px;text-align:center;margin:20px 0;">
        <div style="font-size:28px;font-weight:700;color:${passColor};letter-spacing:1px;">${passLabel}</div>
        <div style="font-size:14px;color:#374151;margin-top:6px;">
          ${correctCount} of ${totalQuestions} correct (${overallPct}%)
          ${partialCount > 0 ? ` • ${partialCount} partial` : ''}
          ${incorrectCount > 0 ? ` • ${incorrectCount} incorrect` : ''}
        </div>
      </div>

      <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr>
          <td style="background:#f8fafc;padding:14px;border:1px solid #e5e7eb;border-radius:8px 0 0 8px;width:33%;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Ability (θ)</div>
            <div style="font-size:22px;font-weight:700;color:#1d4ed8;margin-top:4px;">${theta}</div>
            <div style="font-size:11px;color:#64748b;">± ${se} SE</div>
          </td>
          <td style="background:#f8fafc;padding:14px;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;width:34%;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Confidence</div>
            <div style="font-size:22px;font-weight:700;color:#7c3aed;margin-top:4px;">${confPct}%</div>
            <div style="font-size:11px;color:#64748b;">${confLabel}</div>
          </td>
          <td style="background:#f8fafc;padding:14px;border:1px solid #e5e7eb;border-radius:0 8px 8px 0;width:33%;">
            <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Time</div>
            <div style="font-size:22px;font-weight:700;color:#0f766e;margin-top:4px;">${timeTakenMin}</div>
            <div style="font-size:11px;color:#64748b;">minutes</div>
          </td>
        </tr>
      </table>

      <h3 style="margin:24px 0 10px;color:#1d4ed8;font-size:16px;">Performance by Client Need</h3>
      <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
        <tr style="background:#f1f5f9;">
          <th style="padding:10px 12px;text-align:left;font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Category</th>
          <th style="padding:10px 12px;text-align:center;font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Score</th>
          <th style="padding:10px 12px;text-align:center;font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Progress</th>
          <th style="padding:10px 12px;text-align:center;font-size:12px;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Status</th>
        </tr>
        ${cnTableRows || '<tr><td colspan="4" style="padding:20px;text-align:center;color:#64748b;">No category data</td></tr>'}
      </table>

      ${(strengths.length > 0 || weaknesses.length > 0) ? `
        <table cellpadding="0" cellspacing="0" style="width:100%;margin:20px 0;border-collapse:collapse;">
          <tr>
            ${strengths.length > 0 ? `
              <td style="width:50%;padding:14px;background:#dcfce7;border:1px solid #16a34a;border-radius:8px 8px 0 0;vertical-align:top;">
                <div style="font-size:12px;color:#16a34a;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">✓ Strengths</div>
                <div style="font-size:14px;color:#14532d;margin-top:6px;">${strengths.map(s => s.cn).join(', ')}</div>
              </td>
            ` : '<td style="width:50%;"></td>'}
            ${weaknesses.length > 0 ? `
              <td style="width:50%;padding:14px;background:#fee2e2;border:1px solid #dc2626;border-radius:8px 8px 0 0;vertical-align:top;">
                <div style="font-size:12px;color:#dc2626;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">⚠ Focus Areas</div>
                <div style="font-size:14px;color:#7f1d1d;margin-top:6px;">${weaknesses.map(w => w.cn).join(', ')}</div>
              </td>
            ` : '<td style="width:50%;"></td>'}
          </tr>
        </table>
      ` : ''}

      <p style="margin:20px 0;">
        <a href="${baseUrl}/student/dashboard" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">
          Review Detailed Rationales
        </a>
      </p>
      <p style="color:#6b7280;font-size:13px;">If the button does not work, go to: ${baseUrl}/student/dashboard</p>

      <p style="margin-top:20px;">Keep practicing — consistency is the key to NCLEX success!</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Team</p>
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
    const _cat = categorizeSmtpError(error);
    return {
      sent: false,
      reason: _cat.reason,
      hint: _cat.hint,
      error: error?.message || 'Unknown email error'
    };
  }
};

// ─────────────────────────────────────────────────────────────────────
// Subscription expiry notifications (Task 50 — automated deactivation)
// ─────────────────────────────────────────────────────────────────────

/**
 * Email to STUDENT when their subscription expires.
 * Professional, neutral tone. Says: "your access to learning materials has been revoked;
 * renew to restore access."
 */
const sendSubscriptionExpiredStudentEmail = async ({ to, name }) => {
  if (!isEmailConfigured()) return { sent: false, reason: 'not_configured' };
  const transporter = createTransporter();
  if (!transporter) return { sent: false, reason: 'transporter_unavailable' };

  const displayName = name || 'there';
  const subject = 'Your Nursing Exam Keys Subscription Has Expired';
  const text = [
    `Hello ${displayName},`,
    '',
    'Your Nursing Exam Keys International Institute subscription has expired.',
    'As a result, your access to our learning materials, practice tests, and study resources has been revoked.',
    '',
    'To restore your access, please log in to your account and complete a renewal payment.',
    'Once your renewal payment is confirmed, your access will be restored automatically, typically within a few minutes.',
    '',
    'If you have any questions or need assistance, our support team is available to help.',
    '',
    'Best regards,',
    'The Nursing Exam Keys International Institute Team'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#dc2626;">Your Subscription Has Expired</h2>
      <p>Hello ${displayName},</p>
      <p>Your Nursing Exam Keys International Institute subscription has expired. As a result, your access to our learning materials, practice tests, and study resources has been revoked.</p>
      <p>To restore your access, please log in to your account and complete a renewal payment. Once your renewal payment is confirmed, your access will be restored automatically, typically within a few minutes.</p>
      <p>If you have any questions or need assistance, our support team is available to help.</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({ from: getMailFrom(), to, subject, text, html });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return { sent: false, reason: _cat.reason, hint: _cat.hint, error: error?.message };
  }
};

/**
 * Email to Nursing Exam Keys ADMIN when a new student successfully completes signup.
 * Sent right after OTP verification + account creation.
 * Says: "New student signup: <name> <<email>> completed registration with the
 * <package> package. <bucket>/<amount> <currency>. IP: <ipCountry>. Reach out
 * within 24 hours (esp. for Plus a Personal Tutor — they need tutor assignment)."
 */
// ISO alpha-2 → readable country name ("NG" → "Nigeria"); falls back to the
// raw code for anything Intl can't resolve. Uses Node's built-in ICU — no
// lookup table to maintain.
const countryDisplayName = (iso) => {
  const code = String(iso || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
};

// Renders "Nigeria (NG)" from an ISO code; "unknown" when nothing was detected.
const formatDetectedCountry = (iso) => {
  const name = countryDisplayName(iso);
  const code = String(iso || '').trim().toUpperCase();
  if (name && name !== code) return `${name} (${code})`;
  return name || code || 'unknown';
};

const sendNewStudentSignupAdminEmail = async ({
  to,
  studentName,
  studentEmail,
  studentPhone,
  studentProgram,
  packageLabel,
  bucketLabel,
  amount,
  currency,
  ipCountry,
  txRef,
  flutterwaveTxId,
  subscriptionEndDate
}) => {
  if (!isEmailConfigured()) return { sent: false, reason: 'not_configured' };
  const transporter = createTransporter();
  if (!transporter) return { sent: false, reason: 'transporter_unavailable' };

  const isPlusTutor = /tutor/i.test(String(packageLabel || ''));
  const detectedCountryDisplay = formatDetectedCountry(ipCountry);
  const expiryIso = (subscriptionEndDate instanceof Date ? subscriptionEndDate : new Date()).toISOString();
  const subject = `[New Student Signup] ${studentName} <${studentEmail}> — ${packageLabel} — ${detectedCountryDisplay}`;
  const text = [
    'Hello Nursing Exam Keys Admin,',
    '',
    'A new student has successfully completed signup and payment.',
    '',
    'Student details:',
    `  Name:                  ${studentName}`,
    `  Email:                 ${studentEmail}`,
    `  Phone:                 ${studentPhone || '(not provided)'}`,
    `  Program:               ${studentProgram || '(not provided)'}`,
    `  Package:               ${packageLabel}${isPlusTutor ? ' (includes personal tutor — assign a tutor)' : ''}`,
    `  Pricing bucket:        ${bucketLabel}`,
    `  Amount paid:           ${Number(amount).toLocaleString()} ${currency}`,
    `  Detected country:      ${detectedCountryDisplay}`,
    `  Flutterwave txRef:     ${txRef}`,
    `  Flutterwave txId:      ${flutterwaveTxId || '(pending)'}`,
    `  Subscription ends:     ${expiryIso}`,
    '',
    isPlusTutor
      ? 'ACTION REQUIRED: This student purchased the "Plus a Personal Tutor" package. Please assign them a dedicated tutor and reach out within 24 hours as promised on signup.'
      : 'ACTION: As promised on signup, an Nursing Exam Keys rep should reach out to this student within 24 hours.',
    '',
    'This notification was sent automatically when the student completed OTP verification.',
    '',
    'Best regards,',
    'Nursing Exam Keys International Institute — Automated System'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#1d4ed8;">New Student Signup — ${studentName}</h2>
      <p>Hello Nursing Exam Keys Admin,</p>
      <p>A new student has successfully completed signup and payment.</p>
      <h3 style="margin-top:20px;color:#111827;">Student details</h3>
      <table style="margin:12px 0;border-collapse:collapse;">
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Name:</td><td>${studentName}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Email:</td><td><a href="mailto:${studentEmail}">${studentEmail}</a></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Phone:</td><td><a href="tel:${studentPhone}">${studentPhone || '(not provided)'}</a></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Program:</td><td>${studentProgram || '(not provided)'}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Package:</td><td>${packageLabel}${isPlusTutor ? ' <span style="color:#dc2626;font-weight:bold;">(includes personal tutor — assign a tutor)</span>' : ''}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Pricing bucket:</td><td>${bucketLabel}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Amount paid:</td><td><strong>${Number(amount).toLocaleString()} ${currency}</strong></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Detected country:</td><td>${detectedCountryDisplay}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Flutterwave txRef:</td><td><code>${txRef}</code></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Flutterwave txId:</td><td><code>${flutterwaveTxId || '(pending)'}</code></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Subscription ends:</td><td>${expiryIso}</td></tr>
      </table>
      <div style="margin-top:20px;padding:16px;border-radius:8px;background:#fef3c7;border:1px solid #fde68a;color:#92400e;">
        <strong>⚠️ Action required:</strong>
        ${isPlusTutor
          ? 'This student purchased the "Plus a Personal Tutor" package. Please assign them a dedicated tutor and reach out within 24 hours as promised on signup.'
          : 'As promised on signup, an Nursing Exam Keys rep should reach out to this student within 24 hours.'}
      </div>
      <p style="margin-top:16px;color:#6b7280;">This notification was sent automatically when the student completed OTP verification.</p>
      <p style="margin-top:8px;color:#6b7280;">Best regards,<br>Nursing Exam Keys International Institute — Automated System</p>
    </div>
  `;

  try {
    await transporter.sendMail({ from: getMailFrom(), to, subject, text, html });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return { sent: false, reason: _cat.reason, hint: _cat.hint, error: error?.message };
  }
};

/**
 * Email to Nursing Exam Keys ADMIN when a student's subscription expires.
 * Says: "<Name> student's subscription has expired. Please remove them from any
 * active cohorts / chat groups. The account has been deactivated automatically."
 */
const sendSubscriptionExpiredAdminEmail = async ({ to, studentName, studentEmail, studentPackage, expiredAt }) => {
  if (!isEmailConfigured()) return { sent: false, reason: 'not_configured' };
  const transporter = createTransporter();
  if (!transporter) return { sent: false, reason: 'transporter_unavailable' };

  const expiryIso = (expiredAt instanceof Date ? expiredAt : new Date()).toISOString();
  const subject = `[Action Required] Student Subscription Expired — ${studentName} <${studentEmail}>`;
  const text = [
    'Hello Nursing Exam Keys Admin,',
    '',
    'This is an automated notification that a student\'s subscription has expired.',
    '',
    'Student details:',
    `  Name:        ${studentName}`,
    `  Email:       ${studentEmail}`,
    `  Package:     ${studentPackage === 'general_plus_one' ? 'General Class + Personal Tutor' : 'General Class'}`,
    `  Expired at:  ${expiryIso}`,
    '',
    'Action required:',
    'The student account has been automatically deactivated and can no longer access learning materials, practice tests, or proctoring. Please remove the student from any active instructor-led cohorts, group chats, or study groups they may have been added to, as appropriate.',
    '',
    'If the student completes a renewal payment, their account will be reactivated automatically and you will receive a separate notification.',
    '',
    'Best regards,',
    'Nursing Exam Keys International Institute — Automated System'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#dc2626;">Student Subscription Expired — Action Required</h2>
      <p>Hello Nursing Exam Keys Admin,</p>
      <p>This is an automated notification that a student's subscription has expired.</p>
      <h3 style="margin-top:20px;color:#111827;">Student details</h3>
      <table style="margin:12px 0;border-collapse:collapse;">
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Name:</td><td>${studentName}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Email:</td><td>${studentEmail}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Package:</td><td>${studentPackage === 'general_plus_one' ? 'General Class + Personal Tutor' : 'General Class'}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Expired at:</td><td>${expiryIso}</td></tr>
      </table>
      <h3 style="margin-top:20px;color:#111827;">Action required</h3>
      <p>The student account has been automatically deactivated and can no longer access learning materials, practice tests, or proctoring. Please remove the student from any active instructor-led cohorts, group chats, or study groups they may have been added to, as appropriate.</p>
      <p>If the student completes a renewal payment, their account will be reactivated automatically and you will receive a separate notification.</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>Nursing Exam Keys International Institute — Automated System</p>
    </div>
  `;

  try {
    await transporter.sendMail({ from: getMailFrom(), to, subject, text, html });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return { sent: false, reason: _cat.reason, hint: _cat.hint, error: error?.message };
  }
};

// ─────────────────────────────────────────────────────────────────────
// Subscription expiring-soon reminders
// ─────────────────────────────────────────────────────────────────────

/**
 * Email to STUDENT when subscription is expiring in X days (5,4,3,2,1).
 * Sent daily by the reminder sweep.
 */
const sendSubscriptionExpiringSoonStudentEmail = async ({ to, name, daysRemaining, subscriptionEndDate }) => {
  if (!isEmailConfigured()) return { sent: false, reason: 'not_configured' };
  const transporter = createTransporter();
  if (!transporter) return { sent: false, reason: 'transporter_unavailable' };

  const displayName = name || 'there';
  const expiryDate = (subscriptionEndDate instanceof Date ? subscriptionEndDate : new Date()).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const subject = daysRemaining === 1
    ? 'URGENT: Your Nursing Exam Keys Subscription Expires Tomorrow'
    : `Reminder: Your Nursing Exam Keys Subscription Expires in ${daysRemaining} Days`;

  const text = [
    `Hello ${displayName},`,
    '',
    daysRemaining === 1
      ? 'This is a reminder that your Nursing Exam Keys International Institute subscription will expire TOMORROW.'
      : `This is a reminder that your Nursing Exam Keys International Institute subscription will expire in ${daysRemaining} days.`,
    '',
    `Your subscription end date: ${expiryDate}`,
    '',
    'Once your subscription expires, your access to all learning materials, practice tests, live classes, and study resources will be terminated.',
    '',
    'To avoid any interruption, please log in to your account and complete a renewal payment before your subscription ends.',
    '',
    'If you have any questions or need assistance, our support team is available to help.',
    '',
    'Best regards,',
    'The Nursing Exam Keys International Institute Team'
  ].join('\n');

  const urgencyColor = daysRemaining <= 2 ? '#dc2626' : daysRemaining <= 4 ? '#d97706' : '#2563eb';
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:${urgencyColor};">${daysRemaining === 1 ? '⚠️ Your Subscription Expires Tomorrow!' : `Your Subscription Expires in ${daysRemaining} Days`}</h2>
      <p>Hello ${displayName},</p>
      <p>${daysRemaining === 1
        ? 'This is a reminder that your <strong>Nursing Exam Keys International Institute subscription will expire <span style="color:#dc2626;font-weight:bold;">TOMORROW</span></strong>.'
        : `This is a reminder that your <strong>Nursing Exam Keys International Institute subscription will expire in <span style="color:${urgencyColor};font-weight:bold;">${daysRemaining} days</span></strong>.`}</p>
      <div style="margin:16px 0;padding:16px;border-radius:8px;background:#f0f9ff;border:1px solid #bae6fd;">
        <p style="margin:0 0 4px;"><strong>Subscription end date:</strong></p>
        <p style="margin:0;font-size:1.1rem;font-weight:bold;color:#0369a1;">${expiryDate}</p>
      </div>
      <p>Once your subscription expires, your access to <strong>all learning materials, practice tests, live classes, and study resources</strong> will be terminated.</p>
      <p>To avoid any interruption, please log in to your account and complete a renewal payment before your subscription ends.</p>
      <p style="margin-top:16px;color:#6b7280;">If you have any questions or need assistance, our support team is available to help.</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>The Nursing Exam Keys International Institute Team</p>
    </div>
  `;

  try {
    await transporter.sendMail({ from: getMailFrom(), to, subject, text, html });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return { sent: false, reason: _cat.reason, hint: _cat.hint, error: error?.message };
  }
};

/**
 * Email to ADMIN: daily digest of students whose subscription expires TOMORROW.
 * Single email with a table of all such students.
 */
const sendExpiringTomorrowAdminDigestEmail = async ({ to, students }) => {
  if (!isEmailConfigured()) return { sent: false, reason: 'not_configured' };
  const transporter = createTransporter();
  if (!transporter) return { sent: false, reason: 'transporter_unavailable' };

  if (!students || students.length === 0) return { sent: false, reason: 'no_students' };

  const count = students.length;
  const subject = count === 1
    ? '[Expiring Tomorrow] 1 Student Subscription Ending'
    : `[Expiring Tomorrow] ${count} Student Subscriptions Ending`;

  const studentRows = students.map(s => {
    const pkg = s.package === 'general_plus_one' ? 'General + Tutor' : 'General Class';
    const expiry = new Date(s.subscriptionEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `  Name: ${s.name}  |  Email: ${s.email}  |  Package: ${pkg}  |  Expires: ${expiry}  |  Phone: ${s.phone || 'N/A'}`;
  });

  const text = [
    'Hello Nursing Exam Keys Admin,',
    '',
    `The following ${count} student subscription(s) will expire TOMORROW. Please prepare to remove them from active classes if they do not renew.`,
    '',
    ...studentRows,
    '',
    'These students have been receiving daily reminder emails to renew. If any of them complete a renewal payment, their account will be reactivated automatically and you will receive a separate notification.',
    '',
    'Best regards,',
    'Nursing Exam Keys International Institute — Automated System'
  ].join('\n');

  const tableRows = students.map(s => {
    const pkg = s.package === 'general_plus_one' ? 'General + Tutor' : 'General Class';
    const expiry = new Date(s.subscriptionEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `<tr>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e7eb;">${s.name}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e7eb;"><a href="mailto:${s.email}">${s.email}</a></td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e7eb;">${s.phone || 'N/A'}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e7eb;">${pkg}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e7eb;font-weight:bold;">${expiry}</td>
    </tr>`;
  }).join('');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:700px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#d97706;">⚠️ ${count} Student Subscription(s) Expiring Tomorrow</h2>
      <p>Hello Nursing Exam Keys Admin,</p>
      <p>The following student subscription(s) will expire <strong>tomorrow</strong>. Please prepare to remove them from active classes if they do not renew.</p>
      <table style="margin:16px 0;border-collapse:collapse;width:100%;border:1px solid #e5e7eb;border-radius:8px;">
        <thead>
          <tr style="background:#f9fafb;">
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #d1d5db;">Name</th>
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #d1d5db;">Email</th>
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #d1d5db;">Phone</th>
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #d1d5db;">Package</th>
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #d1d5db;">Expires</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
      <p style="color:#6b7280;font-size:0.9rem;">These students have been receiving daily reminder emails to renew. If any of them complete a renewal payment, their account will be reactivated automatically and you will receive a separate notification.</p>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>Nursing Exam Keys International Institute — Automated System</p>
    </div>
  `;

  try {
    await transporter.sendMail({ from: getMailFrom(), to, subject, text, html });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return { sent: false, reason: _cat.reason, hint: _cat.hint, error: error?.message };
  }
};

/**
 * Email to ADMIN when an existing student completes a renewal payment.
 * Includes phone, price paid, package, email.
 */
const sendRenewalPaymentAdminEmail = async ({
  to,
  studentName,
  studentEmail,
  studentPhone,
  package,
  packageLabel,
  amount,
  currency,
  bucketLabel,
  ipCountry,
  txRef,
  flutterwaveTxId,
  subscriptionEndDate
}) => {
  if (!isEmailConfigured()) return { sent: false, reason: 'not_configured' };
  const transporter = createTransporter();
  if (!transporter) return { sent: false, reason: 'transporter_unavailable' };

  const detectedCountryDisplay = formatDetectedCountry(ipCountry);

  const expiryIso = (subscriptionEndDate instanceof Date ? subscriptionEndDate : subscriptionEndDate ? new Date(subscriptionEndDate) : new Date()).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const subject = `[Renewal Payment] ${studentName} <${studentEmail}> — ${packageLabel} — ${detectedCountryDisplay}`;

  const text = [
    'Hello Nursing Exam Keys Admin,',
    '',
    'An existing student has completed a renewal payment.',
    '',
    'Student details:',
    `  Name:              ${studentName}`,
    `  Email:             ${studentEmail}`,
    `  Phone:             ${studentPhone || '(not provided)'}`,
    `  Package:           ${packageLabel}`,
    `  Detected country:      ${detectedCountryDisplay}`,
    `  Pricing bucket:    ${bucketLabel}`,
    `  Amount paid:       ${Number(amount).toLocaleString()} ${currency}`,
    `  Flutterwave txRef: ${txRef}`,
    `  Flutterwave txId:  ${flutterwaveTxId || 'N/A'}`,
    `  New subscription ends: ${expiryIso}`,
    '',
    'The student account has been reactivated automatically. No further action is required unless they have the tutor package — in that case, confirm their tutor assignment is still valid.',
    '',
    'Best regards,',
    'Nursing Exam Keys International Institute — Automated System'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 12px;color:#16a34a;">Renewal Payment — ${studentName}</h2>
      <p>Hello Nursing Exam Keys Admin,</p>
      <p>An existing student has completed a <strong>renewal payment</strong>. Their account has been reactivated automatically.</p>
      <h3 style="margin-top:20px;color:#111827;">Student details</h3>
      <table style="margin:12px 0;border-collapse:collapse;">
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Name:</td><td>${studentName}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Email:</td><td><a href="mailto:${studentEmail}">${studentEmail}</a></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Phone:</td><td><a href="tel:${studentPhone}">${studentPhone || '(not provided)'}</a></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Package:</td><td>${packageLabel}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Pricing bucket:</td><td>${bucketLabel}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Amount paid:</td><td><strong>${Number(amount).toLocaleString()} ${currency}</strong></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Detected country:</td><td>${detectedCountryDisplay}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Flutterwave txRef:</td><td><code>${txRef}</code></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">Flutterwave txId:</td><td><code>${flutterwaveTxId || 'N/A'}</code></td></tr>
        <tr><td style="padding:4px 16px 4px 0;font-weight:bold;">New subscription ends:</td><td>${expiryIso}</td></tr>
      </table>
      <div style="margin-top:16px;padding:12px;border-radius:8px;background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;">Account reactivated automatically. No further action required unless the student has the tutor package.</div>
      <p style="margin-top:24px;color:#6b7280;">Best regards,<br>Nursing Exam Keys International Institute — Automated System</p>
    </div>
  `;

  try {
    await transporter.sendMail({ from: getMailFrom(), to, subject, text, html });
    return { sent: true };
  } catch (error) {
    const _cat = categorizeSmtpError(error);
    return { sent: false, reason: _cat.reason, hint: _cat.hint, error: error?.message };
  }
};

// ── Persistent failure log for admin-visible email failures ──
// Every email send path must record failures here (not just console.error),
// so silent breakage can never go unnoticed again. Entries are resumable via
// server/scripts/resend_failed_admin_emails.js.
const persistEmailFailure = async (entry) => {
  try {
    const EmailFailureLog = require('../models/EmailFailureLog');
    await EmailFailureLog.create({ ...entry, lastAttemptAt: new Date() });
  } catch (e) {
    console.error('[EMAIL] failed to persist EmailFailureLog:', e.message);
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
  sendCPRReportEmail,
  sendNewStudentSignupAdminEmail,
  sendSubscriptionExpiredStudentEmail,
  sendSubscriptionExpiredAdminEmail,
  sendSubscriptionExpiringSoonStudentEmail,
  sendExpiringTomorrowAdminDigestEmail,
  sendRenewalPaymentAdminEmail,
  persistEmailFailure,
  getSenderForUser,
  generateSenderEmailForAdmin,
};
