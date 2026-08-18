import React from 'react';
import { Link } from 'react-router-dom';

/**
 * SectionTeaser — compact "teaser" card used on the Home/landing page to
 * advertise a section that lives on its OWN dedicated page.
 *
 * Two render modes:
 *
 *  1. STANDALONE (default, `embedded=false`) — full-width <section> with
 *     container, used when the teaser is the only content on a page area
 *     (e.g. before Task 43, the Brainiacs + Testimonials teasers each
 *     took their own full-width section).
 *
 *  2. EMBEDDED (`embedded=true`) — just the card content (icon + heading
 *     + description + button) wrapped in a styled div, no <section>.
 *     Used when 3 teasers sit side-by-side in a grid (the new Home
 *     layout per GPT advice 2026-08-18).
 *
 * Variants:
 *   - 'light'  (default) — soft white panel with brand-colored icon
 *   - 'dark'   — indigo→navy gradient panel with white text
 *   - 'brand'  — brand blue→purple gradient panel with white text
 *
 * Props:
 *   id              – optional section id (only used when standalone)
 *   iconClass       – Font Awesome icon class, e.g. 'fa-user-graduate'
 *   heading         – short title
 *   description     – 1-3 sentence teaser copy
 *   buttonText      – CTA label
 *   buttonTo        – internal route (e.g. '/brainiac') or external URL
 *   variant         – 'light' | 'dark' | 'brand'
 *   embedded        – if true, render as a card (no <section> wrapper)
 *   backgroundColor – optional override for the panel background (standalone only)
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
  embedded = false,
  backgroundColor,
  headingColor,
  textColor,
}) => {
  const isDark = variant === 'dark';
  const isBrand = variant === 'brand';

  const brandGradient = 'linear-gradient(135deg, #0d6efd 0%, #6f42c1 100%)';
  const darkGradient = 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)';

  // Background per variant
  const cardBackground = backgroundColor
    || (isBrand ? brandGradient : isDark ? darkGradient : 'white');

  const cardColor = (isDark || isBrand) ? 'white' : '#1d3557';

  const iconBubbleBackground = (isDark || isBrand)
    ? 'rgba(255,255,255,0.18)'
    : brandGradient;
  const iconBubbleBorder = (isDark || isBrand)
    ? '1px solid rgba(255,255,255,0.35)'
    : 'none';

  const iconBubbleStyle = {
    width: 64,
    height: 64,
    borderRadius: '50%',
    background: iconBubbleBackground,
    border: iconBubbleBorder,
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    flexShrink: 0,
    boxShadow: (isDark || isBrand) ? 'none' : '0 10px 24px rgba(13, 110, 253, 0.25)',
  };

  const headingStyle = {
    fontFamily: "'Roboto Slab', serif",
    color: headingColor || cardColor,
    margin: 0,
    fontSize: embedded ? '1.5rem' : '2rem',
    fontWeight: 700,
    letterSpacing: '-0.01em',
    lineHeight: 1.25,
  };

  const descStyle = {
    color: textColor || ((isDark || isBrand) ? 'rgba(255,255,255,0.88)' : '#457b9d'),
    maxWidth: embedded ? 'none' : '640px',
    fontSize: '1.05rem',
    lineHeight: 1.7,
    margin: 0,
    flex: '1 1 auto',  // when embedded in a grid, push the button to the bottom
  };

  // CTA button styling
  const ctaStyle = {
    padding: '12px 28px',
    borderRadius: 30,
    marginTop: 4,
    fontWeight: 600,
    border: 'none',
    background: (isDark || isBrand) ? 'white' : brandGradient,
    color: (isDark || isBrand) ? '#1d3557' : 'white',
    boxShadow: (isDark || isBrand)
      ? '0 8px 24px rgba(0,0,0,0.25)'
      : '0 8px 24px rgba(13, 110, 253, 0.25)',
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
    flexShrink: 0,
  };
  const ctaClass = (isDark || isBrand) ? 'btn btn-light btn-lg' : 'btn btn-primary btn-lg';

  // Use Link for internal routes (no full page reload) and a normal <a> for
  // external URLs.
  const isInternal = buttonTo && buttonTo.startsWith('/');
  const CTA = isInternal ? Link : 'a';

  // Inner card content — shared between standalone and embedded modes
  const cardContent = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: '18px',
        height: embedded ? '100%' : undefined,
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
  );

  // EMBEDDED mode: return just the card wrapped in a styled div (no <section>)
  if (embedded) {
    return (
      <div
        id={id}
        className="section-teaser-card"
        style={{
          background: cardBackground,
          color: cardColor,
          borderRadius: 16,
          padding: '40px 28px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: (isDark || isBrand)
            ? '0 12px 40px rgba(0,0,0,0.25)'
            : '0 8px 30px rgba(0,0,0,0.08)',
          border: (isDark || isBrand) ? 'none' : '1px solid #e5e7eb',
          transition: 'transform 250ms ease, box-shadow 250ms ease',
        }}
      >
        {cardContent}
      </div>
    );
  }

  // STANDALONE mode: full-width <section> with container
  const panelStyle = {
    padding: '72px 0',
    background: cardBackground,
    color: cardColor,
    borderTop: (isDark || isBrand) ? 'none' : '1px solid #e5e7eb',
    borderBottom: (isDark || isBrand) ? 'none' : '1px solid #e5e7eb',
  };

  return (
    <section id={id} className="section-teaser" style={panelStyle}>
      <div className="container">
        {cardContent}
      </div>
    </section>
  );
};

export default SectionTeaser;
