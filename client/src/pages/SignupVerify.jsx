/**
 * SignupVerify — post-payment OTP entry page.
 *
 * Flow (Task 50):
 *   1. User completed form on /signup → clicked "Pay with Flutterwave"
 *   2. Backend (/api/payment/init) resolved IP-locked price, called
 *      Flutterwave, returned paymentLink + txRef. Form data was stashed
 *      in localStorage under SIGNUP_FORM_STORAGE_KEY.
 *   3. User redirected to Flutterwave checkout → paid with card.
 *   4. Flutterwave redirected back to /signup/verify?ref=NCX-XXXXXX.
 *      AT THE SAME TIME, Flutterwave called our webhook
 *      (/api/payment/flutterwave-webhook). The webhook verified the
 *      signature + transaction, marked Payment.status='captured',
 *      and sent the OTP email.
 *
 *   This page:
 *     - Reads txRef from URL ?ref=NCX-XXXXXX
 *     - Polls /api/payment/status/:txRef until status='captured'
 *       (handles the race where Flutterwave redirect arrives before
 *       the webhook completes)
 *     - Once captured: shows OTP form
 *     - On submit: calls /api/auth/student/verify-otp-and-register
 *       with txRef + otp + stashed form data
 *     - On success: clears stash, navigates to /login
 */

import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import SEO from '../components/SEO';

const SIGNUP_FORM_STORAGE_KEY = 'nclexkeys:pending-signup-form';
const POLL_INTERVAL_MS = 3000;          // 3s between polls
const MAX_POLL_DURATION_MS = 10 * 60 * 1000;  // 10 min timeout
const MAX_FAILED_POLL_ATTEMPTS = 5;     // abort after 5 consecutive errors

const SignupVerify = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const txRef = searchParams.get('ref');
  // Flutterwave appends transaction_id to the redirect URL — use this for
  // instant verification instead of waiting for the slow webhook.
  const flwTxId = searchParams.get('transaction_id');

  const [paymentStatus, setPaymentStatus] = useState('loading'); // loading | pending | captured | failed | cancelled | not_found | no_ref
  const [paymentRecord, setPaymentRecord] = useState(null);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [signupComplete, setSignupComplete] = useState(false); // shows "rep will reach out" screen when true

  // ── OTP resend + missing-stash recovery state ──
  const [hasStash, setHasStash] = useState(true); // stashed signup form present on this device?
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMsg, setResendMsg] = useState('');
  const [resending, setResending] = useState(false);
  // Recovery form fields (used only when the stashed form data is missing)
  const [recName, setRecName] = useState('');
  const [recPassword, setRecPassword] = useState('');
  const [recConfirm, setRecConfirm] = useState('');
  const [recCountry, setRecCountry] = useState('');

  const pollStartRef = useRef(Date.now());
  const failedPollAttemptsRef = useRef(0);
  const intervalRef = useRef(null);

  // ── Poll for payment status until captured or timeout ──
  useEffect(() => {
    if (!txRef) {
      setPaymentStatus('no_ref');
      return;
    }

    let cancelled = false;

    const checkStatus = async () => {
      try {
        // Pass Flutterwave's transaction_id so the server can verify
        // immediately instead of waiting for the webhook
        const params = flwTxId ? { flw_tx_id: flwTxId } : {};
        const res = await axios.get(`/api/payment/status/${txRef}`, { params });
        if (cancelled) return;

        failedPollAttemptsRef.current = 0; // reset on successful fetch
        const status = res.data.status;
        setPaymentRecord(res.data);

        if (status === 'captured') {
          setPaymentStatus('captured');
          clearInterval(intervalRef.current);
          return;
        }
        if (status === 'failed' || status === 'cancelled' || status === 'refunded') {
          setPaymentStatus(status);
          clearInterval(intervalRef.current);
          return;
        }

        // pending — keep polling unless we've timed out
        if (Date.now() - pollStartRef.current > MAX_POLL_DURATION_MS) {
          setPaymentStatus('timeout');
          clearInterval(intervalRef.current);
        }
      } catch (err) {
        if (cancelled) return;
        failedPollAttemptsRef.current += 1;
        if (failedPollAttemptsRef.current >= MAX_FAILED_POLL_ATTEMPTS) {
          setError('Unable to reach the server to confirm payment status. Please refresh the page.');
          setPaymentStatus('poll_error');
          clearInterval(intervalRef.current);
          return;
        }
        // Otherwise wait and try again next tick
        if (err.response?.status === 404) {
          setPaymentStatus('not_found');
          clearInterval(intervalRef.current);
        }
      }
    };

    // Initial check immediately — first call includes flw_tx_id
    // so the server verifies with Flutterwave right away
    checkStatus();
    // Subsequent polls don't need flw_tx_id (server caches the result)
    intervalRef.current = setInterval(checkStatus, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [txRef]);

  // ── OTP submit handler ──
  const onVerify = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // Restore stashed form data — or fall back to the recovery form
      // (the stash disappears if the student switched device or browser)
      let stashed = null;
      try {
        const stashedRaw = localStorage.getItem(SIGNUP_FORM_STORAGE_KEY);
        stashed = stashedRaw ? JSON.parse(stashedRaw) : null;
      } catch { stashed = null; }

      const deviceId = (stashed && stashed.deviceId) || (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID() : `dev-${Date.now()}-${Math.random().toString(16).slice(2)}`);
      const ua = navigator?.userAgent || '';
      const platform = navigator?.platform || 'Unknown';
      let browser = 'Browser';
      if (/edg/i.test(ua)) browser = 'Edge';
      else if (/chrome/i.test(ua)) browser = 'Chrome';
      else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
      else if (/firefox/i.test(ua)) browser = 'Firefox';
      const deviceLabel = (stashed && stashed.deviceLabel) || `${browser} on ${platform}`.slice(0, 160);

      const name = stashed ? `${stashed.firstName || ''} ${stashed.lastName || ''}`.trim() : recName.trim();
      const password = stashed ? stashed.password : recPassword;
      const country = stashed ? stashed.country : recCountry.trim();
      const email = stashed ? stashed.email : (paymentRecord?.email || '');

      if (!stashed) {
        if (!name || !password || password.length < 6 || !country) {
          setError('Please fill in your full name, a password (at least 6 characters) and your country.');
          setLoading(false);
          return;
        }
        if (recPassword !== recConfirm) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
      }
      if (!email) {
        setError('We could not determine the email you paid with. Please contact support.');
        setLoading(false);
        return;
      }

      const payload = {
        name,
        email,
        password,
        program: stashed?.program,
        phone: stashed?.phone || '',
        country,
        examDate: stashed?.examDate || null,
        txRef,
        otp,
        deviceId,
        deviceLabel
      };

      const response = await axios.post('/api/auth/student/verify-otp-and-register', payload);

      // Success — show "rep will reach out within 24h" screen before login
      localStorage.removeItem(SIGNUP_FORM_STORAGE_KEY);
      setSignupComplete(true);
      // Auto-advance to /login after 8 seconds (user can also click "Continue to Login")
      // setTimeout handled by useEffect when signupComplete flips to true
      // Stash the response token if returned so /login can auto-fill
      if (response?.data?.token) {
        sessionStorage.setItem('nclexkeys:post-signup-token', response.data.token);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Resend OTP ──
  // The webhook only emails the code once with a short validity window, so a
  // student who misses it used to be stranded. This re-sends a fresh code to
  // the email on the payment record; the server accepts the txRef in place
  // of the access code for paid-but-unverified accounts.
  const onResendOtp = async () => {
    if (resending || resendCooldown > 0) return;
    let stashed = {};
    try { stashed = JSON.parse(localStorage.getItem(SIGNUP_FORM_STORAGE_KEY) || '{}'); } catch { stashed = {}; }
    const email = paymentRecord?.email || stashed.email;
    if (!email) {
      setResendMsg('We could not determine your email. Please contact support.');
      return;
    }
    setResending(true);
    setResendMsg('');
    try {
      await axios.post('/api/auth/student/send-otp', {
        email,
        name: stashed.firstName ? `${stashed.firstName} ${stashed.lastName || ''}`.trim() : undefined,
        txRef
      });
      setResendCooldown(60);
      setResendMsg(`A fresh code was sent to ${email}. Check your spam folder too.`);
    } catch (err) {
      setResendMsg(err.response?.data?.message || 'Could not resend the code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  // ── Detect missing stash once payment is confirmed ──
  // The signup form is stashed in localStorage before the Flutterwave
  // redirect. If the student switched device/browser (or cleared storage),
  // the stash is gone — the recovery form below lets them re-enter their
  // details instead of hitting a dead end after already paying.
  useEffect(() => {
    if (paymentStatus !== 'captured') return;
    let stashed = null;
    try { stashed = localStorage.getItem(SIGNUP_FORM_STORAGE_KEY); } catch { stashed = null; }
    setHasStash(Boolean(stashed));
  }, [paymentStatus]);

  // ── Resend cooldown countdown ──
  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Auto-redirect to /login 8 seconds after the success screen appears,
  // OR keep them on the success screen until they click "Continue to Login".
  // (8s is long enough to read the message, short enough to not feel trapped.)
  useEffect(() => {
    if (!signupComplete) return;
    const t = setTimeout(() => {
      navigate('/login', {
        state: { message: 'Registration successful! Please log in to continue.' }
      });
    }, 8000);
    return () => clearTimeout(t);
  }, [signupComplete, navigate]);

  // ── Render ──
  const renderBody = () => {
    // ── Signup success screen (shown BEFORE redirect to /login) ──
    // "An Nursing Exam Keys International Institute rep will reach out to you within 24 hours."
    if (signupComplete) {
      return (
        <div className="text-center">
          <i className="fas fa-check-circle fa-4x text-success mb-3"></i>
          <h2 className="h4 mb-3">Registration Successful!</h2>
          <p className="text-muted mb-4">
            Welcome to Nursing Exam Keys International Institute. Your account has been created and your subscription is now active.
          </p>
          <div className="alert alert-info" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af' }}>
            <i className="fas fa-headset me-2"></i>
            <strong>An Nursing Exam Keys International Institute representative will reach out to you within 24 hours.</strong>
            <div className="small mt-2" style={{ opacity: 0.8 }}>
              You'll be redirected to the login page shortly, or click the button below to continue now.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary w-100 py-3 fw-bold"
            onClick={() => navigate('/login', { state: { message: 'Registration successful! Please log in to continue.' } })}
          >
            Continue to Login <i className="fas fa-arrow-right ms-2" />
          </button>
        </div>
      );
    }

    if (paymentStatus === 'no_ref') {
      return (
        <div className="text-center">
          <i className="fas fa-exclamation-triangle fa-3x text-warning mb-3"></i>
          <h2 className="h4">Missing transaction reference</h2>
          <p className="text-muted">We couldn't find a transaction reference in the URL. Please return to the signup page to start again.</p>
          <Link to="/signup" className="btn btn-primary">Back to signup</Link>
        </div>
      );
    }

    if (paymentStatus === 'loading' || paymentStatus === 'pending') {
      return (
        <div className="text-center">
          <i className="fas fa-spinner fa-spin fa-3x text-primary mb-3"></i>
          <h2 className="h4">Confirming your payment…</h2>
          <p className="text-muted">Please wait while we confirm your payment with Flutterwave. This usually takes a few seconds.</p>
          {paymentRecord && (
            <div className="mt-3 small text-muted">
              Reference: <code>{txRef}</code>
              {paymentRecord.amount && paymentRecord.currency ? (
                <> • Amount: <strong>{paymentRecord.amount.toLocaleString()} {paymentRecord.currency}</strong></>
              ) : null}
            </div>
          )}
        </div>
      );
    }

    if (paymentStatus === 'captured') {
      return (
        <>
          <div className="text-center mb-4">
            <i className="fas fa-check-circle fa-3x text-success mb-3"></i>
            <h2 className="h4">Payment received!</h2>
            <p className="text-muted">
              We've sent a 6-digit verification code to<br />
              <strong>{paymentRecord?.email}</strong>
            </p>
          </div>

          {!hasStash && (
            <div className="alert alert-warning" style={{ fontSize: '0.9rem' }}>
              <strong>One more step:</strong> we couldn't find your signup form data on this device.
              Please re-enter your details below to finish creating your account — you will NOT be charged again.
            </div>
          )}

          <form onSubmit={onVerify}>
            {!hasStash && (
              <>
                <div className="mb-3">
                  <label className="form-label fw-bold">Full name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={recName}
                    onChange={(e) => setRecName(e.target.value)}
                    placeholder="First and last name"
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold">Create password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={recPassword}
                    onChange={(e) => setRecPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    minLength={6}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold">Confirm password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={recConfirm}
                    onChange={(e) => setRecConfirm(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold">Country</label>
                  <input
                    type="text"
                    className="form-control"
                    value={recCountry}
                    onChange={(e) => setRecCountry(e.target.value)}
                    placeholder="e.g. Nigeria"
                    required
                  />
                </div>
              </>
            )}
            <div className="mb-4">
              <label className="form-label fw-bold">Enter OTP</label>
              <input
                type="text"
                className="form-control form-control-lg text-center"
                placeholder="000000"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                style={{ letterSpacing: '0.5em', fontSize: '1.5rem' }}
                autoFocus
              />
            </div>
            {error && <div className="alert alert-danger">{error}</div>}
            <button
              type="submit"
              className="btn btn-primary w-100 py-3 fw-bold"
              disabled={loading || otp.length < 6}
            >
              {loading ? (
                <><i className="fas fa-spinner fa-spin me-2" /> Verifying…</>
              ) : (
                <>Verify OTP &amp; Complete Registration</>
              )}
            </button>
          </form>

          <div className="text-center mt-3">
            <button
              type="button"
              className="btn btn-link"
              style={{ textDecoration: 'none' }}
              onClick={onResendOtp}
              disabled={resending || resendCooldown > 0}
            >
              {resending
                ? 'Sending…'
                : resendCooldown > 0
                  ? `Resend code in ${resendCooldown}s`
                  : "Didn't get the code? Resend it"}
            </button>
            {resendMsg && <div className="small text-muted mt-1">{resendMsg}</div>}
          </div>
        </>
      );
    }

    if (paymentStatus === 'failed' || paymentStatus === 'cancelled') {
      return (
        <div className="text-center">
          <i className="fas fa-times-circle fa-3x text-danger mb-3"></i>
          <h2 className="h4">Payment {paymentStatus === 'cancelled' ? 'cancelled' : 'failed'}</h2>
          <p className="text-muted">
            Your payment was {paymentStatus === 'cancelled' ? 'cancelled' : 'not successful'}. No charges were applied.
            Please return to the signup page to try again.
          </p>
          <Link to="/signup" className="btn btn-primary">Back to signup</Link>
        </div>
      );
    }

    if (paymentStatus === 'not_found') {
      return (
        <div className="text-center">
          <i className="fas fa-search fa-3x text-warning mb-3"></i>
          <h2 className="h4">Transaction not found</h2>
          <p className="text-muted">
            We couldn't find a transaction with reference <code>{txRef}</code>.
            Please return to the signup page to start again.
          </p>
          <Link to="/signup" className="btn btn-primary">Back to signup</Link>
        </div>
      );
    }

    if (paymentStatus === 'timeout') {
      return (
        <div className="text-center">
          <i className="fas fa-clock fa-3x text-warning mb-3"></i>
          <h2 className="h4">Still confirming your payment…</h2>
          <p className="text-muted">
            We're still waiting for Flutterwave to confirm your payment.
            If you've already paid, please wait a few minutes and refresh this page.
            If you haven't paid yet, return to the signup page.
          </p>
          <div className="d-flex gap-2 justify-content-center">
            <button onClick={() => window.location.reload()} className="btn btn-primary">Refresh</button>
            <Link to="/signup" className="btn btn-outline-secondary">Back to signup</Link>
          </div>
        </div>
      );
    }

    if (paymentStatus === 'poll_error') {
      return (
        <div className="text-center">
          <i className="fas fa-wifi fa-3x text-warning mb-3"></i>
          <h2 className="h4">Connection problem</h2>
          <p className="text-muted">{error || 'We could not reach the server to confirm your payment.'}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">Try again</button>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="signup-clean-page" style={{ minHeight: '100vh', paddingTop: '60px', paddingBottom: '60px' }}>
      <SEO
        title="Verify Your Signup - Nursing Exam Keys"
        description="Enter the OTP sent to your email to complete your Nursing Exam Keys International Institute student signup."
        canonicalPath="/signup/verify"
      />
      <div className="signup-clean-card-shell" style={{ maxWidth: '500px', margin: '0 auto', padding: '0 16px' }}>
        <div className="signup-clean-card" style={{ background: '#fff', borderRadius: '12px', padding: '32px' }}>
          <div className="signup-clean-header" style={{ textAlign: 'center', marginBottom: '24px' }}>
            <h1 className="h3 mb-2">Verify Your Signup</h1>
            <p className="text-muted">Reference: <code>{txRef || '—'}</code></p>
          </div>
          <div className="signup-clean-form-wrap">
            {renderBody()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupVerify;
