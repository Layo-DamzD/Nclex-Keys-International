import React from 'react';
import { Link } from 'react-router-dom';

// Boss B consultation banner — the "book a 15-minute consultation" CTA band.
// Rendered on every landing-page mode (fallback / canvas / structured) right
// before the footer, so the booking door is always on the homepage.
const BossBConsultBanner = () => {
  return (
    <section style={{
      padding: '70px 0',
      background: 'linear-gradient(135deg, #6f42c1 0%, #e83e8c 100%)',
      color: 'white',
      textAlign: 'center',
    }}>
      <div className="container">
        <div className="d-flex align-items-center justify-content-center mb-3">
          <div style={{
            width: 74,
            height: 74,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.18)',
            border: '2px solid rgba(255,255,255,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            fontWeight: 700,
          }} aria-hidden="true">B</div>
        </div>
        <h2 style={{
          fontFamily: "'Roboto Slab', serif",
          fontSize: '2.2rem',
          fontWeight: 700,
          marginBottom: 12,
        }}>
          Book a 15-Minute Consultation with Boss B
        </h2>
        <p style={{
          fontSize: '1.1rem',
          maxWidth: 660,
          margin: '0 auto 28px',
          opacity: 0.92,
        }}>
          One-on-one with the lead consultant of Nursing Exam Keys International
          Institute. Pick a day and a time — she gets your request on WhatsApp
          instantly and confirms your slot personally.
        </p>
        <Link
          to="/book-boss-b"
          className="btn btn-light btn-lg"
          style={{
            padding: '14px 40px',
            borderRadius: 30,
            fontWeight: 700,
            color: '#6f42c1',
            fontSize: '1.05rem',
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
          }}
        >
          <i className="fas fa-calendar-check me-2" aria-hidden="true"></i>
          Book Your Free 15-Minute Session
        </Link>
      </div>
    </section>
  );
};

export default BossBConsultBanner;
