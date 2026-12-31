import React from 'react';
import { Link } from 'react-router-dom';
import PwaInstallButton from './PwaInstallButton';

const Navbar = () => {
  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white fixed-top shadow-sm py-2">
      <div className="container-fluid px-4 nki-navbar-shell">
{/* Logo - replace the icon with image */}
<Link className="navbar-brand p-0 nki-navbar-brand" to="/">
  <div className="d-flex align-items-center">
    <img src="/images/logo.png.jpg" alt="Nursing Exam Keys International Institute" height="50" className="me-2 nki-navbar-logo" />
    <div>
      <span className="fw-bold nki-navbar-brand-title nki-navbar-brand-nclex" style={{ fontSize: '1.8rem', color: '#1a5fb4', lineHeight: 1.2 }}>Nursing Exam</span>
      <span className="fw-bold nki-navbar-brand-title nki-navbar-brand-keys" style={{ fontSize: '1.8rem', color: '#28a745', lineHeight: 1.2 }}>&nbsp;Keys</span>
      <div className="text-muted small nki-navbar-brand-tagline" style={{ fontSize: '0.8rem', marginTop: '-5px' }}>International Institute</div>
    </div>
  </div>
</Link>

        {/* Mobile action bar - always visible below navbar on small screens (2-column grid) */}
        <div className="nki-mobile-action-bar d-lg-none">
          <Link className="btn nki-mobile-action-btn nki-mobile-action-test" to="/test-your-knowledge">
            <i className="fas fa-clipboard-check me-1"></i>Public Test
          </Link>
          <Link className="btn nki-mobile-action-btn nki-mobile-action-login" to="/login">
            <i className="fas fa-sign-in-alt me-1"></i>Login
          </Link>
        </div>
        {/* Desktop navbar - collapsible, only on lg+ */}
        <div className="collapse navbar-collapse d-lg-flex" id="navbarNav">
          <ul className="navbar-nav ms-auto align-items-center nki-navbar-actions">
            <li className="nav-item">
              <PwaInstallButton
                variant="navbar"
                className="me-2 nki-navbar-install-btn"
                label="Install App"
                compactLabel="Install"
              />
            </li>
            <li className="nav-item">
              <Link className="btn btn-outline-success me-2 nki-navbar-knowledge-btn" to="/test-your-knowledge">
                <i className="fas fa-clipboard-check me-1"></i>Test Your Knowledge
              </Link>
            </li>
            <li className="nav-item">
              <Link
                className="btn me-2 nki-navbar-bossb-btn"
                to="/book-boss-b"
                style={{
                  borderRadius: 25,
                  fontWeight: 700,
                  color: '#fff',
                  background: 'linear-gradient(135deg, #6f42c1, #e83e8c)',
                  border: 'none',
                  padding: '8px 18px',
                }}
              >
                <i className="fas fa-calendar-check me-1"></i>Book with Boss B
              </Link>
            </li>
            {/* Login button - solid blue, on right edge */}
            <li className="nav-item">
              <Link className="btn btn-primary nki-navbar-login-btn" to="/login">
                <i className="fas fa-sign-in-alt me-1"></i>Login
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
