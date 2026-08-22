import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { COUNTRIES } from '../constants/Countries';
import SEO from '../components/SEO';
import FaceCapture from '../components/FaceCapture';

// ── Task 50 — IP-locked pricing (Flutterwave) ──
// Package picker drives the price; the actual price is resolved by the SERVER
// from ipinfo.io (primary) / CF-IPCountry (fallback), NOT from the user-selected
// country dropdown. The dropdown is cosmetic — pricing is stealth-mode, no
// "Detected location" or "Price is locked" text is shown to the user.
const PACKAGE_OPTIONS = [
  { value: 'general', label: 'General Class', description: '30-day access to all NCLEX KEYS learning materials.' },
  { value: 'general_plus_one', label: 'General Class Plus a Personal Tutor', description: '30-day access + a dedicated personal tutor for one-on-one guidance.' }
];
const SIGNUP_FORM_STORAGE_KEY = 'nclexkeys:pending-signup-form';

const DEVICE_STORAGE_KEY = 'nclexkeys:student-device-id';
const getOrCreateDeviceId = () => {
  const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
  if (existing) return existing;
  const generated = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID()
    : `dev-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(DEVICE_STORAGE_KEY, generated);
  return generated;
};

const getDeviceLabel = () => {
  const platform = navigator?.platform || 'Unknown Platform';
  const ua = navigator?.userAgent || '';
  let browser = 'Browser';
  if (/edg/i.test(ua)) browser = 'Edge';
  else if (/chrome/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
  else if (/firefox/i.test(ua)) browser = 'Firefox';
  return `${browser} on ${platform}`.slice(0, 160);
};

// Self-contained falling hearts background for signup page.
const initLoveRainBackground = () => {
  const existing = document.getElementById('signup-love-rain-canvas');
  if (existing) existing.remove();

  const canvas = document.createElement('canvas');
  canvas.id = 'signup-love-rain-canvas';
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '4';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  const palette = ['#ff1f1f', '#e11d48', '#b91c1c'];
  let width = 0;
  let height = 0;
  let frameId = null;
  let hearts = [];

  const randomOpacity = () => 0.55 + Math.random() * 0.35;
  const colorWithOpacity = (hex, alpha) => {
    const val = parseInt(hex.slice(1), 16);
    const r = (val >> 16) & 255;
    const g = (val >> 8) & 255;
    const b = val & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  };

  const createHeart = (yOffset = 0) => {
    const size = 10 + Math.random() * 15;
    return {
      x: Math.random() * width,
      y: Math.random() * height + yOffset,
      baseX: Math.random() * width,
      size,
      speed: 1.4 + Math.random() * 3.2,
      swayAmp: 6 + Math.random() * 18,
      swayFreq: 0.0013 + Math.random() * 0.003,
      swayPhase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
      opacity: randomOpacity(),
    };
  };

  const rebuildHearts = () => {
    const targetCount = Math.max(140, Math.round((width * height) / 14000));
    hearts = Array.from({ length: targetCount }, () => createHeart(-height));
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuildHearts();
  };

  const drawHeart = (x, y, size, color) => {
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.3);
    ctx.bezierCurveTo(x, y, x - size * 0.5, y, x - size * 0.5, y + size * 0.3);
    ctx.bezierCurveTo(x - size * 0.5, y + size * 0.6, x, y + size * 0.9, x, y + size * 1.2);
    ctx.bezierCurveTo(x, y + size * 0.9, x + size * 0.5, y + size * 0.6, x + size * 0.5, y + size * 0.3);
    ctx.bezierCurveTo(x + size * 0.5, y, x, y, x, y + size * 0.3);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  const tick = (time) => {
    ctx.clearRect(0, 0, width, height);
    hearts.forEach((heart) => {
      heart.y += heart.speed;
      heart.x = heart.baseX + Math.sin(time * heart.swayFreq + heart.swayPhase) * heart.swayAmp;

      if (heart.x < -heart.size * 2) heart.x = width + heart.size;
      if (heart.x > width + heart.size * 2) heart.x = -heart.size;

      if (heart.y - heart.size * 2 > height) {
        Object.assign(heart, createHeart(-heart.size * 6));
      }

      ctx.shadowColor = colorWithOpacity(heart.color, Math.min(1, heart.opacity + 0.4));
      ctx.shadowBlur = 16;
      drawHeart(heart.x, heart.y, heart.size, colorWithOpacity(heart.color, heart.opacity));
      ctx.shadowBlur = 0;
    });

    frameId = window.requestAnimationFrame(tick);
  };

  resize();
  window.addEventListener('resize', resize);
  frameId = window.requestAnimationFrame(tick);

  return () => {
    if (frameId) window.cancelAnimationFrame(frameId);
    window.removeEventListener('resize', resize);
    canvas.remove();
  };
};

const StudentSignup = () => {
  // ── FACE VERIFICATION KILL SWITCH ──
  // Set to `false` to completely skip the face capture step at signup.
  // Students go directly from OTP verification → account creation.
  // Flipping this back to `true` re-enables the face capture step.
  // ACTIVATED 2026-08-13 — sign-up face verification is now live.
  const FACE_CAPTURE_ENABLED = true;

  const { register, handleSubmit, watch, formState: { errors }, getValues } = useForm({
    defaultValues: { package: 'general' }
  });
  const [signupError, setSignupError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState(1); // 1 = form, 2 = OTP verification (handled by /signup/verify page now)
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [resendDisabled, setResendDisabled] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [pendingOtp, setPendingOtp] = useState(null); // OTP stored between step 2 → 3
  const [faceDescriptor, setFaceDescriptor] = useState(null); // 128-dim Float32Array from face-api.js
  // ── Task 50 state ──
  const [packagePicked, setPackagePicked] = useState('general');
  const [priceQuote, setPriceQuote] = useState(null);
  const [priceQuoteLoading, setPriceQuoteLoading] = useState(false);
  const [priceQuoteError, setPriceQuoteError] = useState('');
  const navigate = useNavigate();
  const deviceId = useMemo(() => getOrCreateDeviceId(), []);
  const deviceLabel = useMemo(() => getDeviceLabel(), []);
  const pickedPackage = watch('package') || 'general';

  const password = watch('password');
  const email = watch('email');
  const accessHelpNumber = '+2347037367480';
  const accessHelpWaLink = `https://wa.me/${accessHelpNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hello, I need my student signup access code for NCLEX KEYS International Institute.'
  )}`;
  // Only show WhatsApp help for actual "wrong access code" errors, not generic messages
  const showAccessHelp = /Message.*WhatsApp.*access code/i.test(signupError) || /Message.*WhatsApp.*access code/i.test(otpError);

  useEffect(() => {
    document.body.classList.add('signup-love-rain-active');
    const cleanup = initLoveRainBackground();
    return () => {
      document.body.classList.remove('signup-love-rain-active');
      cleanup();
    };
  }, []);

  // ── Task 50 — IP-locked pricing with client-side country detection ──
  // Architecture: User → Cloudflare → Vercel → Cloudflare → Render.
  // The second CF hop overwrites CF-IPCountry, and Vercel mangles X-Forwarded-For.
  // So the BROWSER calls ipinfo.io directly (no proxy chain) to get the real
  // country code, then sends it to the backend. This is the ONLY reliable method.
  //
  // Price switching is instant: after the first /quote call, the bucket is cached
  // client-side. Subsequent package switches compute the price from the local
  // matrix with zero network round-trips.

  const bucketCacheRef = useRef(null); // { bucket, bucketLabel, ipCountry, ts }
  const clientCountryRef = useRef(null); // ISO 2-letter code detected by browser
  const BUCKET_CACHE_TTL_MS = 5 * 60 * 1000; // 5 min

  // Price matrix (mirrored from server config/pricing.js for instant client-side switching)
  const CLIENT_PRICE_MATRIX = {
    nigeria:       { general: { amount: 30000, currency: 'NGN' }, general_plus_one: { amount: 60000, currency: 'NGN' } },
    other_africa:  { general: { amount: 50,    currency: 'USD' }, general_plus_one: { amount: 80,    currency: 'USD' } },
    europe:        { general: { amount: 35,    currency: 'GBP' }, general_plus_one: { amount: 60,    currency: 'GBP' } },
    dollar:        { general: { amount: 60,    currency: 'USD' }, general_plus_one: { amount: 100,   currency: 'USD' } }
  };
  const CURRENCY_SYMBOLS = { NGN: '₦', GBP: '£', USD: '$' };

  function formatClientPrice(amount, currency) {
    const sym = CURRENCY_SYMBOLS[currency] || '';
    return `${sym}${Number(amount).toLocaleString('en-US')} ${currency}`;
  }

  // ── Detect country from browser (runs once on mount) ──
  // Returns a promise that resolves with the 2-letter country code (or null).
  // This runs in parallel with the first render — the quote effect awaits it.
  const countryPromiseRef = useRef(null);
  if (!countryPromiseRef.current) {
    countryPromiseRef.current = (async () => {
      try {
        const res = await axios.get('https://ipinfo.io/json', { timeout: 5000 });
        if (res.data?.country) {
          const cc = res.data.country.toUpperCase();
          clientCountryRef.current = cc;
          return cc;
        }
      } catch (e) {
        console.warn('[Quote] Client country detection failed:', e.message);
      }
      return null;
    })();
  }

  useEffect(() => {
    let cancelled = false;

    (async () => {
      // Wait for client country detection (resolves quickly, ~200ms)
      const detectedCountry = await countryPromiseRef.current;
      if (cancelled) return;

      // If we have a fresh bucket cache, compute price instantly (no network call)
      if (bucketCacheRef.current && (Date.now() - bucketCacheRef.current.ts) < BUCKET_CACHE_TTL_MS) {
        const { bucket, bucketLabel, ipCountry } = bucketCacheRef.current;
        const price = CLIENT_PRICE_MATRIX[bucket]?.[pickedPackage];
        if (price) {
          setPriceQuote({
            ipCountry: ipCountry || 'unknown',
            ipSource: 'client-cache',
            bucket,
            bucketLabel,
            package: pickedPackage,
            packageLabel: pickedPackage === 'general' ? 'General Class' : 'General Class Plus a Personal Tutor',
            amount: price.amount,
            currency: price.currency,
            formattedPrice: formatClientPrice(price.amount, price.currency),
            durationDays: 30
          });
          setPriceQuoteLoading(false);
          setPriceQuoteError('');
          return;
        }
      }

      // Fetch from server, passing client-detected country
      setPriceQuoteLoading(true);
      setPriceQuoteError('');
      try {
        const params = { package: pickedPackage, _t: Date.now() };
        if (detectedCountry) params.detected_country = detectedCountry;
        const res = await axios.get('/api/payment/quote', { params });
        if (!cancelled) {
          const data = res.data;
          setPriceQuote(data);
          bucketCacheRef.current = {
            bucket: data.bucket,
            bucketLabel: data.bucketLabel,
            ipCountry: data.ipCountry,
            ts: Date.now()
          };
        }
      } catch (err) {
        if (!cancelled) {
          setPriceQuoteError(err.response?.data?.message || 'Could not load pricing. Please refresh.');
        }
      } finally {
        if (!cancelled) setPriceQuoteLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [pickedPackage]);

  // Countdown timer for resend OTP
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setResendDisabled(false);
    }
  }, [countdown]);

  // ── Task 50 — Handle form submission: init Flutterwave payment ──
  // 1. Stash entire form data in localStorage so /signup/verify page can restore it after Flutterwave redirect
  // 2. Call /api/payment/init → server resolves IP bucket, returns Flutterwave checkout URL
  // 3. Redirect user to Flutterwave checkout
  // After payment, Flutterwave redirects to /signup/verify?ref=NCX-XXX where user enters OTP
  const onContinue = async (data) => {
    setLoading(true);
    setSignupError('');
    try {
      const fullData = { ...data, deviceId, deviceLabel };

      // Stash form data so /signup/verify can restore it
      localStorage.setItem(SIGNUP_FORM_STORAGE_KEY, JSON.stringify(fullData));

      // Init payment
      const response = await axios.post('/api/payment/init', {
        email: data.email,
        name: `${data.firstName} ${data.lastName}`,
        package: data.package,
        country: data.country,  // cosmetic only — server ignores this for pricing
        detected_country: clientCountryRef.current || undefined  // real IP-detected country from browser
      });

      const { paymentLink, txRef } = response.data;
      if (!paymentLink) {
        throw new Error('No payment link returned from server');
      }

      // Stash txRef too so /signup/verify can find it
      const stashed = JSON.parse(localStorage.getItem(SIGNUP_FORM_STORAGE_KEY) || '{}');
      stashed.txRef = txRef;
      localStorage.setItem(SIGNUP_FORM_STORAGE_KEY, JSON.stringify(stashed));

      // Redirect to Flutterwave checkout
      window.location.href = paymentLink;
    } catch (error) {
      // Surface the actual error so user can see what went wrong (env var missing, Flutterwave rejected, etc.)
      const errData = error.response?.data || {};
      const errMessage = errData.message || error.message || 'Failed to start payment';
      const errHint = errData.hint ? ` (${errData.hint})` : '';
      const errDetail = errData.error ? ` — ${errData.error}` : '';
      setSignupError(`${errMessage}${errHint}${errDetail}`);
      console.error('[PAYMENT INIT] failed:', { status: error.response?.status, data: errData, message: errMessage });
      // Clean up the stash on error
      localStorage.removeItem(SIGNUP_FORM_STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP verification — advances to face capture step (step 3) if face
  // capture is enabled, otherwise registers the user immediately.
  const onVerifyAndRegister = async () => {
    if (!otp || otp.length < 6) {
      setOtpError('Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);
    setOtpError('');

    try {
      setPendingOtp(otp);
      // If face capture is disabled, skip step 3 and register immediately
      // with faceDescriptor=null. This is the current production behavior.
      if (!FACE_CAPTURE_ENABLED) {
        await registerUser(getValues(), otp, null);
        return;
      }
      // Face capture enabled — advance to step 3 so user can capture face
      setStep(3);
    } catch (error) {
      setOtpError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Called when FaceCapture component captures a face in step 3
  const onFaceCaptured = async (descriptor) => {
    // descriptor is a Float32Array — convert to regular array for JSON transport
    const descriptorArray = Array.from(descriptor);
    setFaceDescriptor(descriptorArray);

    // Auto-submit registration after face capture
    setLoading(true);
    try {
      await registerUser(getValues(), pendingOtp, descriptorArray);
    } catch (error) {
      setOtpError(error.response?.data?.message || 'Registration failed');
      setStep(2); // back to OTP step on error
    } finally {
      setLoading(false);
    }
  };

  // Allow student to skip face capture (existing students / no camera)
  const onSkipFaceCapture = async () => {
    setLoading(true);
    try {
      await registerUser(getValues(), pendingOtp, null);
    } catch (error) {
      setOtpError(error.response?.data?.message || 'Registration failed');
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  // Register user with or without OTP + face descriptor
  const registerUser = async (data, otpValue, faceDesc = null) => {
    const payload = {
      name: `${data.firstName} ${data.lastName}`,
      email: data.email,
      password: data.password,
      program: data.program,
      phone: data.phone,
      country: data.country,
      examDate: data.examDate || null,
      accessCode: data.accessCode,
      deviceId,
      deviceLabel
    };

    if (otpValue) {
      payload.otp = otpValue;
    }

    // Include face descriptor if provided (128-dim array of numbers)
    if (faceDesc && Array.isArray(faceDesc) && faceDesc.length === 128) {
      payload.faceDescriptor = faceDesc;
    }

    // Always use verify-otp-and-register endpoint - it handles both cases
    // (with OTP when email configured, without OTP when email not configured)
    const response = await axios.post('/api/auth/student/verify-otp-and-register', payload);
    
    // Redirect to login page with success message
    navigate('/login', { state: { message: 'Registration successful! Please login to continue.' } });
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendDisabled) return;
    
    setLoading(true);
    setOtpError('');
    try {
      const data = getValues();
      await axios.post('/api/auth/student/send-otp', {
        email: data.email,
        name: `${data.firstName} ${data.lastName}`,
        accessCode: data.accessCode  // ⭐ Include access code for early validation
      });
      setResendDisabled(true);
      setCountdown(60);
    } catch (error) {
      setOtpError(error.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  // Go back to form step
  const handleBack = () => {
    setStep(1);
    setOtp('');
    setOtpError('');
  };

  return (
    <div className="signup-clean-page">
      <SEO title="Sign Up - Join NCLEX KEYS" description="Create your NCLEX KEYS International Institute student account. Get access to comprehensive NCLEX-RN and NCLEX-PN exam preparation resources." canonicalPath="/signup" />
      <div className="signup-clean-card-shell">
        <div className="signup-clean-card">
          <div className="signup-clean-header">
            <i className="fas fa-user-graduate signup-clean-header-icon" aria-hidden="true" />
            <h1>{step === 1 ? 'Signup' : step === 2 ? 'Verify Email' : 'Face Verification'}</h1>
            <p>{step === 1 ? 'Create your NCLEX KEYS International Institute account' : step === 2 ? `Enter the OTP sent to ${email}` : 'Capture your face to complete registration'}</p>
          </div>
          <div className="signup-clean-form-wrap">
            {step === 1 ? (
              // Step 1: Registration Form
              <>
                {signupError && (
                  <div className="alert alert-danger">
                    {showAccessHelp ? (
                      <a href={accessHelpWaLink} target="_blank" rel="noreferrer">
                        Message {accessHelpNumber} on WhatsApp to get your access code
                      </a>
                    ) : (
                      <div>{signupError}</div>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit(onContinue)} className="signup-clean-form">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">First Name</label>
                      <input
                        type="text"
                        className={`form-control ${errors.firstName ? 'is-invalid' : ''}`}
                        autoComplete="given-name"
                        {...register('firstName', { required: 'First name is required' })}
                      />
                      {errors.firstName && <div className="invalid-feedback">{errors.firstName.message}</div>}
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Last Name</label>
                      <input
                        type="text"
                        className={`form-control ${errors.lastName ? 'is-invalid' : ''}`}
                        autoComplete="family-name"
                        {...register('lastName', { required: 'Last name is required' })}
                      />
                      {errors.lastName && <div className="invalid-feedback">{errors.lastName.message}</div>}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">Email Address</label>
                    <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      autoComplete="email"
                      {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+$/i, message: 'Invalid email' } })}
                    />
                    {errors.email && <div className="invalid-feedback">{errors.email.message}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">Phone Number <span className="text-danger">*</span></label>
                    <input
                      type="tel"
                      className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                      autoComplete="tel"
                      {...register('phone', { required: 'Phone number is required' })}
                    />
                    {errors.phone && <div className="invalid-feedback d-block">{errors.phone.message}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">Country</label>
                    <select
                      className={`form-control ${errors.country ? 'is-invalid' : ''}`}
                      autoComplete="country-name"
                      {...register('country', { required: 'Country is required' })}
                    >
                      <option value="">Select country</option>
                      {COUNTRIES.map((country) => (
                        <option key={country} value={country}>{country}</option>
                      ))}
                    </select>
                    {errors.country && <div className="invalid-feedback">{errors.country.message}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">Program</label>
                    <select
                      className={`form-control ${errors.program ? 'is-invalid' : ''}`}
                      {...register('program', { required: 'Program is required' })}
                    >
                      <option value="">Select program</option>
                      <option value="NCLEX-RN">NCLEX-RN</option>
                      <option value="NCLEX-PN">NCLEX-PN</option>
                    </select>
                    {errors.program && <div className="invalid-feedback">{errors.program.message}</div>}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">Package <span className="text-danger">*</span></label>
                    <select
                      className={`form-control ${errors.package ? 'is-invalid' : ''}`}
                      {...register('package', {
                        required: 'Please pick a package',
                        onChange: (e) => setPackagePicked(e.target.value)
                      })}
                      defaultValue=""
                    >
                      <option value="">Select package</option>
                      {PACKAGE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {errors.package && <div className="invalid-feedback">{errors.package.message}</div>}

                    {/* Just show the amount — no "Detected location" or "Price is locked" text
                        (stealth-mode pricing: don't reveal we're checking IP) */}
                    {priceQuoteLoading ? (
                      <div className="mt-2 small text-muted"><i className="fas fa-spinner fa-spin me-1" /> Loading price…</div>
                    ) : priceQuoteError ? (
                      <div className="mt-2 small text-danger">{priceQuoteError}</div>
                    ) : priceQuote ? (
                      <div className="mt-2 small">
                        Amount due: <strong className="text-dark fs-6">{priceQuote.formattedPrice}</strong>
                      </div>
                    ) : null}
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">Expected Exam Date (optional but recommended)</label>
                    <input
                      type="date"
                      className="form-control"
                      {...register('examDate')}
                    />
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Password</label>
                      <div className="input-group">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                          autoComplete="new-password"
                          {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Minimum 8 characters' } })}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} />
                        </button>
                        {errors.password && <div className="invalid-feedback d-block">{errors.password.message}</div>}
                      </div>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Confirm Password</label>
                      <div className="input-group">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                          autoComplete="new-password"
                          {...register('confirmPassword', {
                            required: 'Please confirm password',
                            validate: value => value === password || 'Passwords do not match'
                          })}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        >
                          <i className={`fas ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'}`} />
                        </button>
                        {errors.confirmPassword && <div className="invalid-feedback d-block">{errors.confirmPassword.message}</div>}
                      </div>
                    </div>
                  </div>

                  <div className="form-check mb-4">
                    <input
                      type="checkbox"
                      className={`form-check-input ${errors.terms ? 'is-invalid' : ''}`}
                      id="terms"
                      {...register('terms', { required: 'You must agree to the terms' })}
                    />
                    <label className="form-check-label" htmlFor="terms">
                      I agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
                    </label>
                    {errors.terms && <div className="invalid-feedback d-block">{errors.terms.message}</div>}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100 py-3 fw-bold signup-clean-submit"
                    disabled={loading || priceQuoteLoading}
                  >
                    {loading ? (
                      <><i className="fas fa-spinner fa-spin me-2" /> Processing payment…</>
                    ) : (
                      <><i className="fas fa-lock me-2" /> Pay {priceQuote?.formattedPrice || ''}</>
                    )}
                  </button>
                </form>
              </>
            ) : step === 2 ? (
              // Step 2: OTP Verification
              <>
                {otpError && (
                  <div className="alert alert-danger">
                    {showAccessHelp ? (
                      <a href={accessHelpWaLink} target="_blank" rel="noreferrer">
                        Message {accessHelpNumber} on WhatsApp to get your access code
                      </a>
                    ) : (
                      <div>{otpError}</div>
                    )}
                  </div>
                )}

                <div className="text-center mb-4">
                  <i className="fas fa-envelope-open-text fa-3x text-primary mb-3"></i>
                  <p className="text-muted">
                    We&apos;ve sent a 6-digit verification code to<br />
                    <strong>{email}</strong>
                  </p>
                </div>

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
                  />
                </div>

                <div className="d-grid gap-2 mb-3">
                  <button
                    type="button"
                    className="btn btn-primary py-3 fw-bold"
                    onClick={onVerifyAndRegister}
                    disabled={loading || otp.length < 6}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Verifying...
                      </>
                    ) : (
                      'Verify & Complete Registration'
                    )}
                  </button>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    className="btn btn-link"
                    onClick={handleBack}
                    disabled={loading}
                  >
                    <i className="fas fa-arrow-left me-2"></i>Back to form
                  </button>
                </div>

                <div className="text-center mt-3">
                  <p className="text-muted mb-2">Didn&apos;t receive the code?</p>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={handleResendOtp}
                    disabled={resendDisabled || loading}
                  >
                    {resendDisabled ? `Resend OTP in ${countdown}s` : 'Resend OTP'}
                  </button>
                </div>
              </>
            ) : (
              // Step 3: Face Capture (for new student enrollment)
              <>
                {otpError && (
                  <div className="alert alert-danger">{otpError}</div>
                )}

                <div style={{
                  background: '#eef2ff', border: '1px solid #c7d2fe',
                  borderRadius: '8px', padding: '12px', marginBottom: '16px',
                  fontSize: '0.82rem', color: '#4338ca'
                }}>
                  <i className="fas fa-info-circle me-2"></i>
                  <strong>Face Verification Required</strong> — We use your face to verify your
                  identity on future logins from new devices. This keeps your account secure.
                </div>

                {loading ? (
                  <div style={{ textAlign: 'center', padding: '40px 0' }}>
                    <div style={{
                      width: '40px', height: '40px', borderRadius: '50%',
                      border: '4px solid #e0e7ff', borderTopColor: '#4338ca',
                      margin: '0 auto 12px', animation: 'spin 1s linear infinite'
                    }} />
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                    <p style={{ color: '#475569', fontSize: '0.85rem' }}>Creating your account…</p>
                  </div>
                ) : (
                  <FaceCapture
                    mode="enroll"
                    onCapture={onFaceCaptured}
                    buttonText="Capture Face & Create Account"
                  />
                )}

                <div style={{ marginTop: '16px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={onSkipFaceCapture}
                    disabled={loading}
                    style={{
                      padding: '6px 16px', border: 'none', background: 'transparent',
                      color: '#64748b', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline'
                    }}
                  >
                    Skip for now (enroll later)
                  </button>
                </div>
              </>
            )}

            <div className="login-link text-center mt-4 signup-clean-links">
              Already have an account? <Link to="/login">Login here</Link>
            </div>
            <div className="back-home text-center mt-3 signup-clean-links">
              <Link to="/" className="signup-clean-back-home">
                <i className="fas fa-arrow-left me-2"></i>Back to Homepage
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentSignup;
