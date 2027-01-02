import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import SEO from '../components/SEO';

const PACKAGE_OPTIONS = [
  { value: 'general', label: 'General Class', description: '30-day access to all Nursing Exam Keys learning materials.' },
  { value: 'general_plus_one', label: 'General Class Plus a Personal Tutor', description: '30-day access + a dedicated personal tutor for one-on-one guidance.' }
];

const StudentRenewal = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const prefillEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(prefillEmail);
  const [selectedPackage, setSelectedPackage] = useState('');
  const [priceQuote, setPriceQuote] = useState(null);
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceError, setPriceError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const clientCountryRef = useRef(null);
  // ── Payment gateway selection ──
  // US-detected users are auto-routed to Paystack (Flutterwave declines US
  // cards); Europe (GBP) is routed to Paystack too — the server silently
  // falls back to Flutterwave if the merchant's Paystack can't charge GBP.
  // Nigeria (₦) and Other Africa ($) default to Flutterwave.
  //
  // Stripe (international cards) is the DEFAULT for every non-NGN price when
  // the server has STRIPE_SECRET_KEY set: it accepts global Visa/Mastercard
  // and charges NATIVELY in USD/GBP/EUR — the fix for the owner's failed
  // GBP/EUR tests and the declined international cards. Nigeria students
  // never see it (Stripe cannot charge NGN cross-border).
  const [payMethodOverride, setPayMethodOverride] = useState(null); // null = auto
  const paystackAvailable = Boolean(priceQuote);
  const wantsPaystack = priceQuote && (priceQuote.ipCountry === 'US' || priceQuote.currency === 'GBP' || priceQuote.currency === 'EUR');
  const stripeAvailable = Boolean(priceQuote && priceQuote.stripeAvailable && priceQuote.currency !== 'NGN');
  const effectivePayMethod = payMethodOverride
    || (stripeAvailable ? 'stripe'
      : (wantsPaystack && paystackAvailable ? 'paystack' : 'flutterwave'));

  // Detect user's country via ipinfo.io (same approach as signup)
  useEffect(() => {
    const detectCountry = async () => {
      try {
        const res = await fetch('https://ipinfo.io/json?token=24e82a42e76747');
        const data = await res.json();
        if (data.country) {
          clientCountryRef.current = data.country.toUpperCase();
        }
      } catch {
        // Silent — server will fallback to CF-IPCountry or dollar bucket
      }
    };
    detectCountry();
  }, []);

  // Fetch price quote when package changes
  useEffect(() => {
    if (!selectedPackage) {
      setPriceQuote(null);
      return;
    }
    const fetchQuote = async () => {
      setPriceLoading(true);
      setPriceError('');
      try {
        const res = await axios.get('/api/payment/quote', {
          params: { package: selectedPackage, detected_country: clientCountryRef.current || undefined }
        });
        setPriceQuote(res.data);
      } catch {
        setPriceError('Could not load price. Please try again.');
      } finally {
        setPriceLoading(false);
      }
    };
    fetchQuote();
  }, [selectedPackage]);

  const handleRenew = async (e) => {
    e.preventDefault();
    if (!email || !selectedPackage) return;

    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/payment/renew', {
        email,
        package: selectedPackage,
        detected_country: clientCountryRef.current || undefined,
        method: effectivePayMethod
      });

      const { paymentLink } = response.data;
      if (!paymentLink) {
        throw new Error('No payment link returned');
      }

      // Redirect to the gateway checkout (Flutterwave / Paystack / Stripe)
      window.location.href = paymentLink;
    } catch (err) {
      const errData = err.response?.data || {};
      setError(errData.message || err.message || 'Failed to start payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lamp-login-page lamp-on intro-dismissed">
      <SEO title="Renew Subscription" description="Renew your Nursing Exam Keys International Institute subscription to continue accessing practice tests and study materials." canonicalPath="/renew" />

      <div className="lamp-login-bg-noise" aria-hidden="true" />
      <div className="lamp-login-vignette" aria-hidden="true" />

      <div className="lamp-login-layout">
        <div className="lamp-login-stage">
          <div className="lamp-login-cord" />
          <div className="lamp-login-lamp">
            <div className="lamp-login-shade" />
            <div className="lamp-login-stem" />
            <div className="lamp-login-base" />
          </div>
          <div className="lamp-login-light-cone" />
          <div className="lamp-login-light-haze" />
        </div>

        <div className="lamp-login-card is-visible">
          <div className="lamp-login-card-glow" aria-hidden="true" />

          <div className="lamp-login-header">
            <div className="lamp-login-brand-mark">
              <i className="fas fa-redo-alt"></i>
            </div>
            <div>
              <h1>Renew Subscription</h1>
              <p>Choose your plan and pay to regain access</p>
            </div>
          </div>

          {error && (
            <div className="lamp-login-alert" role="alert">
              <div>{error}</div>
            </div>
          )}

          <form onSubmit={handleRenew} className="lamp-login-form" autoComplete="on">
            <div className="form-group mb-3">
              <label className="form-label lamp-login-label">Email Address</label>
              <input
                type="email"
                className="form-control form-control-lg"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group mb-3">
              <label className="form-label lamp-login-label">Package <span className="text-danger">*</span></label>
              <select
                className="form-control form-control-lg"
                value={selectedPackage}
                onChange={(e) => setSelectedPackage(e.target.value)}
                required
              >
                <option value="">Select package</option>
                {PACKAGE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              {selectedPackage && (
                <div className="form-text mt-1 text-muted small">
                  {PACKAGE_OPTIONS.find(p => p.value === selectedPackage)?.description}
                </div>
              )}
            </div>

            {/* Price display */}
            {priceLoading ? (
              <div className="mb-3 small text-muted"><i className="fas fa-spinner fa-spin me-1" /> Loading price...</div>
            ) : priceError ? (
              <div className="mb-3 small text-danger">{priceError}</div>
            ) : priceQuote ? (
              <div className="mb-3">
                <div className="small text-muted mb-1">Amount due:</div>
                <strong className="text-dark fs-5">{priceQuote.formattedPrice}</strong>
                <div className="small text-muted mt-1">30-day access</div>
              </div>
            ) : null}

            {/* Gateway choice */}
            {priceQuote && paystackAvailable && (
              <div className="mb-3">
                <div className="text-center mb-2 small text-muted">Choose payment method:</div>
                <div className="d-flex gap-2 flex-wrap">
                  {stripeAvailable && (
                    <button
                      type="button"
                      onClick={() => setPayMethodOverride('stripe')}
                      className="btn flex-fill py-2"
                      style={{
                        fontSize: '0.82rem', fontWeight: 600,
                        border: effectivePayMethod === 'stripe' ? '2px solid #635bff' : '2px solid #e2e8f0',
                        background: effectivePayMethod === 'stripe' ? '#efeefe' : '#ffffff',
                        color: effectivePayMethod === 'stripe' ? '#4045f0' : '#475569',
                        borderRadius: '8px'
                      }}
                    >
                      International Card
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPayMethodOverride('flutterwave')}
                    className="btn flex-fill py-2"
                    style={{
                      fontSize: '0.82rem', fontWeight: 600,
                      border: effectivePayMethod === 'flutterwave' ? '2px solid #4f46e5' : '2px solid #e2e8f0',
                      background: effectivePayMethod === 'flutterwave' ? '#eef2ff' : '#ffffff',
                      color: effectivePayMethod === 'flutterwave' ? '#4f46e5' : '#475569',
                      borderRadius: '8px'
                    }}
                  >
                    Flutterwave
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethodOverride('paystack')}
                    className="btn flex-fill py-2"
                    style={{
                      fontSize: '0.82rem', fontWeight: 600,
                      border: effectivePayMethod === 'paystack' ? '2px solid #0ea5e9' : '2px solid #e2e8f0',
                      background: effectivePayMethod === 'paystack' ? '#e0f2fe' : '#ffffff',
                      color: effectivePayMethod === 'paystack' ? '#0369a1' : '#475569',
                      borderRadius: '8px'
                    }}
                  >
                    Paystack
                  </button>
                </div>
                {effectivePayMethod === 'stripe' && (
                  <div className="text-center mt-2" style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Visa/Mastercard from anywhere — pays in your own currency (USD/GBP/EUR). Powered by Stripe.
                  </div>
                )}
                {effectivePayMethod === 'paystack' && (
                  <div className="text-center mt-2" style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Accepts international &amp; US-issued cards.
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn lamp-login-submit-btn w-100 py-3 fw-bold mt-3"
              disabled={loading || !email || !selectedPackage || priceLoading}
            >
              <span className="lamp-login-submit-label">
                {loading ? (
                  <><i className="fas fa-spinner fa-spin me-2" /> Processing payment...</>
                ) : (
                  <><i className="fas fa-lock me-2" /> Pay {priceQuote?.formattedPrice || ''}{effectivePayMethod === 'paystack' ? ' with Paystack' : effectivePayMethod === 'stripe' ? ' with Card (Stripe)' : ''}</>
                )}
              </span>
            </button>
          </form>

          {/* Payment help — students whose card gets declined or who see an
              unexpected currency need an escape hatch (same WhatsApp line the
              signup page uses for access codes). */}
          <div className="text-center mt-3 small">
            <a
              href={`https://wa.me/2347037367480?text=${encodeURIComponent('Hello Nursing Exam Keys, I need help renewing my subscription.')}`}
              target="_blank" rel="noreferrer" className="lamp-login-link-accent"
            >
              <i className="fab fa-whatsapp me-1"></i>
              Card declined or price looks wrong? Message us on WhatsApp (+234 703 736 7480)
            </a>
          </div>

          <div className="lamp-login-footer-links">
            <div className="text-center mt-3">
              <Link to="/login" className="lamp-login-link-accent">
                <i className="fas fa-arrow-left me-2"></i>
                Back to Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentRenewal;
