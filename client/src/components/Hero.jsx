import React from 'react';
// NOTE: `Link` import removed 2026-08-18 — no longer needed after the green
// "Get Started" button was removed from the Hero. The CTA at the bottom of
// the landing page (Home.jsx final_cta) handles signup routing now.

const DEFAULT_CONTENT = {
  badgeText: '97% First-Time Pass Rate',
  titleBefore: 'Unlock Your ',
  titleHighlight: 'NCLEX Success',
  titleAfter: ' with Expert Coaching',
  description:
    'Nursing Exam Keys International Institute provides comprehensive training for nursing graduates to pass the NCLEX-RN/PN exams with confidence. Join thousands of successful nurses.',
  features: ['Personalized Study Plans', '10,000+ Practice Questions', 'Live Virtual Classes'],
  ctaText: 'Get Started',
  ctaUrl: '/signup',
  // NOTE: videoUrl is intentionally NO LONGER USED on the landing page.
  // The "story" section is now a pure text + optional image block.
  // The field is kept here so existing admin-saved configs don't break,
  // but it is never rendered. Search "no space for video" for context.
  videoUrl: '',
  imageUrl: '', // Optional image alongside the story text
  gradientStart: '#0d6efd',
  gradientEnd: '#6f42c1',
  titleHighlightColor: '#22c55e', // Green to match branding
};

const Hero = ({ content = {} }) => {
  const data = { ...DEFAULT_CONTENT, ...content };
  // Force videoUrl to empty — never render video on the landing page,
  // even if an old admin-saved config still has one.
  data.videoUrl = '';
  const features = Array.isArray(data.features) && data.features.length ? data.features : DEFAULT_CONTENT.features;

  // Determine what to show in the media section.
  // After the redesign (no video), we only show an image — and only if
  // the admin has set one. If no image is set, we show a tasteful gradient
  // panel with the badge icon so the layout doesn't collapse.
  const hasImage = data.imageUrl && data.imageUrl.trim() !== '';

  return (
    <section id="home" className="hero-section" style={{
      background: `linear-gradient(135deg, ${data.gradientStart} 0%, ${data.gradientEnd} 60%)`,
      color: 'white',
      padding: '80px 0',
      borderRadius: '0 0 50px 50px',
      marginTop: '80px'
    }}>
      <div className="container-fluid px-0">
        <div className="row align-items-center g-0 nki-hero-row">
          {/* Text Column - Left with padding */}
          <div className="col-lg-6 nki-hero-copy-col" data-aos="fade-right" style={{ paddingLeft: '3rem', paddingRight: '2rem' }}>
            <div className="success-badge mb-4" style={{
              background: 'rgba(255,255,255,0.2)',
              border: '1px solid white',
              color: 'white',
              padding: '8px 18px',
              borderRadius: '30px',
              display: 'inline-block'
            }}>
              <i className="fas fa-trophy me-2"></i>
              <span>{data.badgeText}</span>
            </div>
            <h1 className="hero-title display-3 fw-bold mb-4">
              {data.titleBefore}
              <span style={{ color: data.titleHighlightColor || '#22c55e', fontWeight: 800 }}>
                {data.titleHighlight}
              </span>
              {data.titleAfter}
            </h1>
            <p className="hero-description lead mb-4 fs-5">
              {data.description}
            </p>
            <div className="key-features mb-4">
              {features.map((feature, index) => (
                <div className="feature-item mb-2" key={`${feature}-${index}`}>
                  <i className="fas fa-check-circle text-success me-2"></i>
                  <span>{feature}</span>
                </div>
              ))}
            </div>
            {/* ⭐ GREEN "Get Started" BUTTON REMOVED 2026-08-18
                Per user spec: "Remove the green get started button since it's
                at the bottom already". The landing page already has a strong
                "Get Started" CTA in the final_cta section at the bottom of
                the page (Home.jsx). Having two identical CTAs diluted focus
                and pushed the hero too far down the fold.

                If a CTA is needed again later, render it here:
                  <Link to={data.ctaUrl} className="btn btn-primary btn-lg
                        px-5 py-3 nki-hero-cta-btn">
                    <i className="fas fa-user-plus me-2"></i>{data.ctaText}
                  </Link>
                The `ctaText` and `ctaUrl` fields on `DEFAULT_CONTENT` are
                intentionally kept so the Hero data shape stays stable — no
                admin-side breakage. */}
          </div>

          {/* Media Column - Right, flush to edge.
              No video — image only. If no image is set, render nothing
              (per user spec: remove the "Your NCLEX success story starts
              here" placeholder card that used to live here). */}
          <div className="col-lg-6 nki-hero-media-col" data-aos="fade-left" style={{ paddingRight: 0 }}>
            {hasImage && (
              <div className="hero-image nki-hero-media-shell" style={{
                borderRadius: '20px 0 0 20px',
                overflow: 'hidden',
                boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                width: '70%',
                marginLeft: 'auto',
                maxWidth: '100%'
              }}>
                <img
                  src={data.imageUrl}
                  alt="NCLEX Success"
                  // Above-the-fold image — tell the browser to fetch it
                  // IMMEDIATELY and at HIGH priority so it paints with the
                  // first render, not after. Combined with the 1-year
                  // Cache-Control on /api/uploads, repeat visits load
                  // this image in 0ms from the browser cache.
                  loading="eager"
                  fetchpriority="high"
                  decoding="async"
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    objectFit: 'cover'
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
