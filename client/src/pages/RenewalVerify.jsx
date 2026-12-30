import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import SEO from '../components/SEO';

/**
 * Post-payment confirmation page for RENEWALS (/renew/verify?ref=NCX-…).
 *
 * Both gateways redirect here after checkout (server passes redirectPath
 * '/renew/verify' for renewal payments — signup payments keep using
 * /signup/verify). Polls /api/payment/status/:txRef, which proactively
 * verifies with the gateway even if the webhook hasn't landed yet, and
 * fulfills the renewal (extends the subscription) once captured.
 */
const SUPPORT_WA = 'https://wa.me/2347037367480?text=' + encodeURIComponent(
  'Hello Nursing Exam Keys, I just made a renewal payment but I am not sure it went through. My txRef: '
);

const RenewalVerify = () => {
  const [searchParams] = useSearchParams();
  const txRef = searchParams.get('ref') || '';
  const flwTxId = searchParams.get('transaction_id') || searchParams.get('flw_tx_id') || '';

  const [status, setStatus] = useState(txRef ? 'loading' : 'no_ref'); // loading | pending | captured | failed | not_found | timeout | poll_error
  const pollStartRef = useRef(Date.now());
  const failedPollAttemptsRef = useRef(0);

  useEffect(() => {
    if (!txRef) return;
    let cancelled = false;
    let interval = null;

    const stop = () => clearInterval(interval);

    const checkStatus = async () => {
      if (Date.now() - pollStartRef.current > 5 * 60 * 1000) {
        stop();
        if (!cancelled) setStatus('timeout');
        return;
      }
      try {
        const params = flwTxId ? { flw_tx_id: flwTxId } : {};
        const res = await axios.get(`/api/payment/status/${txRef}`, { params });
        if (cancelled) return;
        failedPollAttemptsRef.current = 0;
        const s = res.data.status;
        if (s === 'captured') {
          stop();
          setStatus('captured');
        } else if (s === 'failed') {
          stop();
          setStatus('failed');
        } else {
          setStatus('pending');
        }
      } catch {
        // network hiccup — keep polling unless it keeps failing
        if (!cancelled) {
          failedPollAttemptsRef.current += 1;
          if (failedPollAttemptsRef.current >= 8) {
            stop();
            setStatus('poll_error');
          }
        }
      }
    };

    checkStatus();
    interval = setInterval(checkStatus, 5000);
    return () => { cancelled = true; stop(); };
  }, [txRef, flwTxId]);

  const cardWrap = (children) => (
    <div className="lamp-login-page lamp-on intro-dismissed">
      <SEO title="Renewal Payment Status" description="Checking your Nursing Exam Keys renewal payment status." noIndex />
      <div className="lamp-login-bg-noise" aria-hidden="true" />
      <div className="lamp-login-vignette" aria-hidden="true" />
      <div className="lamp-login-layout">
        <div className="lamp-login-card is-visible">
          <div className="lamp-login-card-glow" aria-hidden="true" />
          <div className="lamp-login-header">
            <div className="lamp-login-brand-mark"><i className="fas fa-redo-alt"></i></div>
            <div><h1>Renewal Payment</h1><p>Checking your payment status…</p></div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );

  if (status === 'captured') {
    return cardWrap(
      <>
        <div className="alert alert-success mt-3" role="alert">
          <i className="fas fa-check-circle me-2"></i>
          <strong>Payment confirmed!</strong> Your 30-day subscription has been renewed.
        </div>
        <p className="mt-3 mb-1">You can log in now — everything is active again.</p>
        <Link to={`/login`} className="btn lamp-login-submit-btn w-100 py-3 fw-bold mt-2">
          <i className="fas fa-sign-in-alt me-2"></i>Log in to your account
        </Link>
        <div className="text-center mt-3 small text-muted">txRef: {txRef}</div>
      </>
    );
  }

  if (status === 'failed' || status === 'not_found') {
    return cardWrap(
      <>
        <div className="alert alert-danger mt-3" role="alert">
          <i className="fas fa-times-circle me-2"></i>
          {status === 'failed'
            ? 'The payment did not go through (declined or cancelled at checkout). You have not been charged.'
            : 'We could not find this payment reference.'}
        </div>
        <a href={SUPPORT_WA + encodeURIComponent(txRef)} target="_blank" rel="noreferrer"
          className="btn btn-primary w-100 py-2 fw-bold mt-2">
          <i className="fab fa-whatsapp me-2"></i>Message us on WhatsApp (+234 703 736 7480)
        </a>
        <Link to="/renew" className="btn lamp-login-submit-btn w-100 py-3 fw-bold mt-2">
          <i className="fas fa-redo-alt me-2"></i>Try again
        </Link>
        <div className="text-center mt-3 small text-muted">txRef: {txRef}</div>
      </>
    );
  }

  if (status === 'timeout' || status === 'poll_error' || status === 'no_ref') {
    return cardWrap(
      <>
        <div className="alert alert-warning mt-3" role="alert">
          <i className="fas fa-hourglass-half me-2"></i>
          {status === 'no_ref'
            ? 'No payment reference was provided.'
            : 'We could not confirm your payment automatically yet. If you completed the checkout, do not worry — give it a couple of minutes, then log in. Your access activates as soon as the payment is confirmed.'}
        </div>
        <a href={SUPPORT_WA + encodeURIComponent(txRef)} target="_blank" rel="noreferrer"
          className="btn btn-primary w-100 py-2 fw-bold mt-2">
          <i className="fab fa-whatsapp me-2"></i>Message us on WhatsApp (+234 703 736 7480)
        </a>
        <Link to={`/login`} className="btn lamp-login-submit-btn w-100 py-3 fw-bold mt-2">
          <i className="fas fa-sign-in-alt me-2"></i>Go to login
        </Link>
        {txRef && <div className="text-center mt-3 small text-muted">txRef: {txRef}</div>}
      </>
    );
  }

  // loading / pending
  return cardWrap(
    <div className="text-center mt-4 mb-3">
      <div className="mb-3"><i className="fas fa-spinner fa-spin fa-2x text-primary"></i></div>
      <p className="mb-1">Confirming your payment with the payment provider…</p>
      <p className="small text-muted">This usually takes a few seconds. Please keep this page open.</p>
      {txRef && <div className="small text-muted mt-2">txRef: {txRef}</div>}
    </div>
  );
};

export default RenewalVerify;
