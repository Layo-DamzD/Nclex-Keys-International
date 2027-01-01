import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { BOSSB_WHATSAPP, BOT_API_URL } from '../config/bossb';

// ─────────────────────────────────────────────────────────────────────────────
// BOOK A 15-MINUTE CONSULTATION WITH BOSS B
//
// The form posts straight to the DamzD WhatsApp bot (POST /api/book on the
// Render service). The bot alerts Boss B on WhatsApp the second a booking
// lands — her name, number, chosen day and time — and auto-replies the
// booker with the message she set (.setbookmsg from her own WhatsApp).
// The service list is fetched live from the bot (GET /api/book) with a
// static fallback, so a sleeping or unreachable bot can never block the
// form from rendering.
// ─────────────────────────────────────────────────────────────────────────────

const FALLBACK_SERVICES = [
  'NCLEX-RN Tutoring',
  'NCLEX-PN Tutoring',
  'Personalized Study Plan',
  'Practice Questions Review',
  'General Consultation',
];

// Bookable windows (Africa/Lagos): 09:00 – 17:30, every 30 minutes.
const TIME_SLOTS = (() => {
  const slots = [];
  for (let h = 9; h <= 17; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    slots.push(`${String(h).padStart(2, '0')}:30`);
  }
  return slots;
})();

const inputStyle = {
  borderRadius: 12,
  padding: '12px 14px',
  border: '1px solid #d7dce5',
  fontSize: '1rem',
  width: '100%',
  background: '#fff',
};

const BookWithBossB = () => {
  const [services, setServices] = useState(FALLBACK_SERVICES);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    service: FALLBACK_SERVICES[0],
    date: '',
    time: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);   // { ok, id?, message? }
  const [servicesLive, setServicesLive] = useState(false);

  // Pull the live service list from the bot — best effort.
  useEffect(() => {
    let alive = true;
    fetch(`${BOT_API_URL}/api/book`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (alive && data?.ok && Array.isArray(data.services) && data.services.length) {
          setServices(data.services.map(s => String(s)));
          setForm(f => (data.services.includes(f.service) ? f : { ...f, service: String(data.services[0]) }));
          setServicesLive(true);
        }
      })
      .catch(() => { /* the fallback list stays */ });
    return () => { alive = false; };
  }, []);

  // The calendar cannot offer yesterday.
  const minDate = useMemo(() => {
    const d = new Date();
    const lagos = new Date(d.getTime() + (60 * 60 * 1000)); // UTC+1
    return lagos.toISOString().slice(0, 10);
  }, []);

  const set = (field) => (event) => setForm(f => ({ ...f, [field]: event.target.value }));
  const pickSlot = (slot) => setForm(f => ({ ...f, time: slot }));

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (!form.name.trim() || !form.phone.trim() || !form.date || !form.time) {
      setResult({ ok: false, message: 'Please fill your name, WhatsApp number, day and time.' });
      return;
    }
    setSubmitting(true);
    setResult(null);
    const payload = JSON.stringify({
      name: form.name.trim(),
      phone: form.phone.trim(),
      service: form.service,
      date: form.date,
      time: form.time,
      notes: form.notes.trim(),
    });
    const postBooking = () => fetch(`${BOT_API_URL}/api/book`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
    }).then(async (r) => ({ res: r, data: await r.json().catch(() => null) }))
      .catch(() => null);
    try {
      let outcome = await postBooking();
      // Render's free tier sleeps the bot after idle minutes — the first POST
      // can die in the cold-start window (or arrive as a 502/503). One quiet
      // retry after a short wait covers the wake-up. And the "WhatsApp us
      // instead" line stays gone for good: a failed attempt just asks for a
      // second tap, nothing more.
      if (!outcome || outcome.res.status >= 500) {
        await new Promise(r => setTimeout(r, 4000));
        outcome = await postBooking();
      }
      if (outcome?.res.status === 201 && outcome?.data?.ok) {
        setResult({
          ok: true,
          id: outcome.data.id,
          message: outcome.data.message || 'Booking received — Boss B has been notified.',
        });
      } else if (outcome?.data?.error) {
        setResult({ ok: false, message: outcome.data.error });
      } else if (outcome) {
        setResult({ ok: false, message: `Booking failed (HTTP ${outcome.res.status}) — please try again.` });
      } else {
        setResult({ ok: false, message: 'The booking service did not answer just now — please tap Book again in a few seconds.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO
        title="Book a 15-Minute Consultation with Boss B"
        description="Book a free 15-minute one-on-one consultation with Boss B, lead consultant at Nursing Exam Keys International Institute. Pick your day and time — she confirms personally on WhatsApp."
        canonicalPath="/book-boss-b"
      />
      <Navbar />

      {/* Hero */}
      <section style={{
        background: 'linear-gradient(135deg, #6f42c1 0%, #e83e8c 60%)',
        color: 'white',
        padding: '110px 0 50px',
        marginTop: '80px',
        borderRadius: '0 0 50px 50px',
      }}>
        <div className="container text-center">
          <div className="d-flex align-items-center justify-content-center mb-3">
            <div style={{
              width: 84,
              height: 84,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.18)',
              border: '2px solid rgba(255,255,255,0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.3rem',
              fontWeight: 700,
            }} aria-hidden="true">B</div>
          </div>
          <h1 className="display-5 fw-bold mb-2">Boss B</h1>
          <p className="lead opacity-90 mb-0">
            15-minute one-on-one consultation — free, personal, no pressure.
          </p>
        </div>
      </section>

      {/* Form / success */}
      <section className="py-5" style={{ background: '#f8fafc' }}>
        <div className="container" style={{ maxWidth: 720 }}>
          {result?.ok ? (
            <div className="card border-0 shadow-sm" style={{ borderRadius: 20 }}>
              <div className="card-body text-center p-5">
                <div style={{ fontSize: '3.4rem', lineHeight: 1 }} role="img" aria-label="check mark">✅</div>
                <h3 className="mt-3" style={{ fontFamily: "'Roboto Slab', serif", color: '#1d3557' }}>
                  Booking Confirmed for Review
                </h3>
                <p className="text-muted mb-2">{result.message}</p>
                <div className="my-4 p-3 rounded-4" style={{
                  background: '#f0f6ff',
                  border: '1px dashed #9ec2f8',
                  fontSize: '1.05rem',
                  color: '#1d3557',
                }}>
                  Booking ID: <b>{result.id}</b>
                </div>
                <p className="text-muted mb-4">
                  Boss B has received your request on WhatsApp and will confirm your
                  slot shortly. Keep the booking ID for any changes.
                </p>
                <div className="d-flex gap-3 justify-content-center flex-wrap">
                  <Link to="/" className="btn btn-outline-primary" style={{ borderRadius: 25, padding: '10px 28px' }}>
                    Back to Home
                  </Link>
                  <a
                    href={`https://wa.me/${BOSSB_WHATSAPP}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-success"
                    style={{ borderRadius: 25, padding: '10px 28px' }}
                  >
                    <i className="fab fa-whatsapp me-2"></i>Message Boss B
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <form className="card border-0 shadow-sm" style={{ borderRadius: 20 }} onSubmit={submit}>
              <div className="card-body p-4 p-md-5">
                <h3 className="mb-1" style={{ fontFamily: "'Roboto Slab', serif", color: '#1d3557' }}>
                  Book Your Session
                </h3>
                <p className="text-muted mb-4">
                  Pick a day and a time — Boss B gets it on WhatsApp instantly and
                  auto-confirms you with her reply.
                </p>

                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="bossb-name">Your Name</label>
                  <input
                    id="bossb-name"
                    className="form-control"
                    style={inputStyle}
                    placeholder="e.g. Chidinma Okafor"
                    value={form.name}
                    onChange={set('name')}
                    maxLength={80}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="bossb-phone">WhatsApp Number</label>
                  <input
                    id="bossb-phone"
                    className="form-control"
                    style={inputStyle}
                    inputMode="tel"
                    placeholder="e.g. 0803 123 4567 or +234 803 123 4567"
                    value={form.phone}
                    onChange={set('phone')}
                    maxLength={20}
                    required
                  />
                  <div className="form-text">Nigerian numbers with or without the 234 prefix both work.</div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="bossb-service">What should we talk about?</label>
                  <select
                    id="bossb-service"
                    className="form-select"
                    style={inputStyle}
                    value={form.service}
                    onChange={set('service')}
                  >
                    {services.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {servicesLive && (
                    <div className="form-text text-success">
                      <i className="fas fa-circle-check me-1"></i>live service list
                    </div>
                  )}
                </div>

                <div className="row g-3 mb-1">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold" htmlFor="bossb-date">Preferred Day</label>
                    <input
                      id="bossb-date"
                      type="date"
                      className="form-control"
                      style={inputStyle}
                      min={minDate}
                      value={form.date}
                      onChange={set('date')}
                      required
                    />
                  </div>
                  <div className="col-md-6 d-flex align-items-end">
                    <div className="w-100">
                      <label className="form-label fw-semibold" htmlFor="bossb-notes">Notes (optional)</label>
                      <input
                        id="bossb-notes"
                        className="form-control"
                        style={inputStyle}
                        placeholder="e.g. weekends only, evenings"
                        value={form.notes}
                        onChange={set('notes')}
                        maxLength={300}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 mb-2">
                  <label className="form-label fw-semibold" htmlFor="bossb-time">Preferred Time (WAT)</label>
                  <input id="bossb-time" className="visually-hidden" value={form.time} onChange={() => {}} />
                  <div className="d-grid gap-2" style={{
                    gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',
                    display: 'grid',
                  }}>
                    {TIME_SLOTS.map(slot => {
                      const active = form.time === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => pickSlot(slot)}
                          className="btn"
                          style={{
                            borderRadius: 12,
                            padding: '9px 6px',
                            fontWeight: 700,
                            fontSize: '0.92rem',
                            border: active ? '2px solid #6f42c1' : '1px solid #d7dce5',
                            background: active ? '#6f42c1' : '#fff',
                            color: active ? '#fff' : '#1d3557',
                          }}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                  <div className="form-text">All times are WAT — West Africa Time, Nigeria's clock (UTC+1).</div>
                </div>

                {result && !result.ok && (
                  <div className="alert alert-danger mt-3 mb-0" style={{ borderRadius: 12 }} role="alert">
                    <i className="fas fa-triangle-exclamation me-2"></i>{result.message}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-lg w-100 mt-4"
                  disabled={submitting}
                  style={{
                    borderRadius: 30,
                    padding: '14px 20px',
                    fontWeight: 700,
                    fontSize: '1.05rem',
                    background: submitting ? '#b9a4dd' : 'linear-gradient(135deg, #6f42c1, #e83e8c)',
                    border: 'none',
                    color: '#fff',
                  }}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Sending to Boss B…
                    </>
                  ) : (
                    <>
                      <i className="fas fa-calendar-check me-2"></i>Book My 15-Minute Consultation
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
};

export default BookWithBossB;
