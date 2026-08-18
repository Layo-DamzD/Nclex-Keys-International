import React from 'react';
import { Link } from 'react-router-dom';

/**
 * SectionTeaser — compact "teaser" card used on the Home/landing page to
 * advertise a section that has been moved to its OWN dedicated page.
 *
 * The landing page used to embed the full Brainiacs slideshow and the full
 * Passers slideshow inline. Per user feedback (2026-08-18: "landing page
 * is too full"), those sections now live on their own pages (/brainiac and
 * /testimonials respectively) and the landing page just shows a short
 * teaser + "Click to know more" button that navigates to the dedicated page.
 *
 * Props:
 *   id              – optional section id for anchor navigation
 *   iconClass       – Font Awesome icon class, e.g. 'fa-user-graduate'
 *   heading         – short title (1-3 words ideally)
 *   description     – 1-3 sentence teaser copy
 *   buttonText      – CTA label, e.g. 'Meet the Brainiacs'
 *   buttonTo        – internal route, e.g. '/brainiac'
 *   variant         – 'light' (default) or 'dark'
 *                     - 'light' → soft gray panel with brand-colored icon
 *                     - 'dark'  → brand gradient panel with white text
 *   backgroundColor – optional override for the panel background
 *   headingColor    – optional override for the heading color
 *   textColor       – optional override for the description color
 */
const SectionTeaser = ({
  id,
  iconClass = 'fas fa-star',
  heading,
  description,
  buttonText = 'Click to know more',
  buttonTo = '/',
  variant = 'light',
  backgroundColor,
  headingColor,
  textColor,
}) => {
  const isDark = variant === 'dark';

  const panelStyle = {
    padding: '72px 0',
    background:
      backgroundColor ||
      (isDark
        ? 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)'
        : 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)'),
    color: isDark ? 'white' : '#1d3557',
    borderTop: isDark ? 'none' : '1px solid #e5e7eb',
    borderBottom: isDark ? 'none' : '1px solid #e5e7eb',
  };

  const iconBubbleStyle = {
    width: 64,
    height: 64,
    borderRadius: '50%',
    background: isDark
      ? 'rgba(255,255,255,0.18)'
      : 'linear-gradient(135deg, #0d6efd 0%, #6f42c1 100%)',
    border: isDark ? '1px solid rgba(255,255,255,0.35)' : 'none',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    boxShadow: isDark ? 'none' : '0 10px 24px rgba(13, 110, 253, 0.25)',
  };

  const headingStyle = {
    fontFamily: "'Roboto Slab', serif",
    color: headingColor || (isDark ? 'white' : '#1d3557'),
    margin: 0,
    fontSize: '2rem',
    fontWeight: 700,
    letterSpacing: '-0.01em',
  };

  const descStyle = {
    color: textColor || (isDark ? 'rgba(255,255,255,0.88)' : '#457b9d'),
    maxWidth: '640px',
    fontSize: '1.05rem',
    lineHeight: 1.7,
    margin: 0,
  };

  // Use Link for internal routes (no full page reload) and a normal <a> for
  // external URLs (so we don't break the back button).
  const isInternal = buttonTo && buttonTo.startsWith('/');
  const ctaClass = isDark ? 'btn btn-light btn-lg' : 'btn btn-primary btn-lg';
  const ctaStyle = {
    padding: '12px 32px',
    borderRadius: 30,
    marginTop: 4,
    fontWeight: 600,
    border: 'none',
    background: isDark
      ? 'white'
      : 'linear-gradient(135deg, #0d6efd 0%, #6f42c1 100%)',
    color: isDark ? '#1d3557' : 'white',
    boxShadow: isDark
      ? '0 8px 24px rgba(0,0,0,0.25)'
      : '0 8px 24px rgba(13, 110, 253, 0.25)',
  };

  const CTA = isInternal ? Link : 'a';

  return (
    <section id={id} className="section-teaser" style={panelStyle}>
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '20px',
          }}
        >
          <div style={iconBubbleStyle}>
            <i className={iconClass}></i>
          </div>
          <h2 style={headingStyle}>{heading}</h2>
          <p style={descStyle}>{description}</p>
          <CTA to={buttonTo} href={buttonTo} className={ctaClass} style={ctaStyle}>
            {buttonText} <i className="fas fa-arrow-right ms-2" aria-hidden="true"></i>
          </CTA>
        </div>
      </div>
    </section>
  );
};

export default SectionTeaser;
