import React from 'react';
import { Link, useLocation } from 'react-router-dom';

// The book-a-free-session ticker — Boss B's order (v2, the "hidden footer"
// complaint). The old "Prefer to chat first?" line sat quietly at the foot
// of the booking form where nobody ever saw it. This is the opposite: a
// full-width overlay parked at the bottom of the page, the message gliding
// right-to-left across it non-stop — "Are you confused and don't know where
// to start? Book a free session" — and the whole bar is one big tap target
// straight into /book-boss-b.
//
// OWNER'S RULE: "it should only display at the door, not inside the house."
// This is a WHITELIST of the public marketing pages a visitor walks through
// BEFORE entering the app — Home, About, Contact, Testimonials, Why Choose,
// the public knowledge test and Brainiac. Everything else is the house and
// stays ticker-free: student login/signup, the dashboard, test + CAT
// sessions, reviews, password pages, the whole admin area (/portals), the
// renewal flow, and the booking page itself (the bar would just shout at a
// convert). A whitelist on purpose — any new internal page is automatically
// quiet without anyone remembering to blacklist it.
//
// Motion respects prefers-reduced-motion (the track simply holds still,
// centered) and pauses while hovered so the text can be read calmly. The
// animated track is aria-hidden; screen readers get one static sentence.
const TICKER_MESSAGE = 'Are you confused and don\u2019t know where to start? Book a free session';

// The doors. '/' matches Home ONLY (exact); the others also match subpaths.
const TICKER_DOOR_PATHS = [
  '/about',
  '/contact',
  '/testimonials',
  '/why-choose-nclex-keys',
  '/test-your-knowledge',
  '/brainiac',
];

const BookFreeTicker = () => {
  const { pathname } = useLocation();
  const path = String(pathname || '/');
  const atTheDoor = path === '/' || TICKER_DOOR_PATHS.some(
    (door) => path === door || path.startsWith(door + '/')
  );
  if (!atTheDoor) {
    return null;
  }

  // One group of the message, repeated enough times to comfortably out-width
  // any screen; the track renders TWO identical groups back to back and the
  // animation slides the whole track by exactly one group's width (-50%), so
  // the loop is seamless and always drifts right-to-left.
  const group = (
    <>
      {[0, 1, 2].map(i => (
        <React.Fragment key={i}>
          <span className="nki-ticker-msg">
            <i className="fas fa-circle-question me-2" aria-hidden="true"></i>
            {TICKER_MESSAGE}
          </span>
          <span className="nki-ticker-dot" aria-hidden="true">
            <i className="fas fa-calendar-check" aria-hidden="true"></i>
          </span>
        </React.Fragment>
      ))}
    </>
  );

  return (
    <>
      <style>{`
        .nki-ticker {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 1040;
          display: block;
          overflow: hidden;
          white-space: nowrap;
          padding: 10px 0 calc(10px + env(safe-area-inset-bottom, 0px));
          background: linear-gradient(90deg, #6f42c1 0%, #e83e8c 55%, #fd7eb6 100%);
          color: #fff;
          font-weight: 700;
          font-size: 0.98rem;
          text-decoration: none;
          box-shadow: 0 -6px 18px rgba(29, 53, 87, 0.18);
        }
        .nki-ticker-track {
          display: inline-flex;
          align-items: center;
          width: max-content;
          animation: nkiTickerSlide 22s linear infinite;
        }
        .nki-ticker-msg { padding: 0 18px; }
        .nki-ticker-dot { padding: 0 18px; opacity: 0.85; font-size: 0.85rem; }
        .nki-ticker:hover,
        .nki-ticker:focus { color: #fff; text-decoration: none; }
        .nki-ticker:hover .nki-ticker-track { animation-play-state: paused; }
        @keyframes nkiTickerSlide {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .nki-ticker-track { animation: none; }
        }
      `}</style>
      <Link
        to="/book-boss-b"
        className="nki-ticker"
        aria-label="Are you confused and don't know where to start? Book a free session with Boss B."
      >
        <span className="visually-hidden">
          {TICKER_MESSAGE} — tap to book with Boss B.
        </span>
        <div className="nki-ticker-track" aria-hidden="true">
          {group}
          {group}
        </div>
      </Link>
    </>
  );
};

export default BookFreeTicker;
