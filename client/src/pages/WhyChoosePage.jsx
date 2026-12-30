import React, { useEffect } from 'react';
import AOS from 'aos';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Program from '../components/Program';
import SEO from '../components/SEO';
import useLandingPageContent from '../hooks/useLandingPageContent';

/**
 * WhyChoosePage — dedicated page for "Why Choose Nursing Exam Keys?".
 *
 * This page used to live inline on the Home/landing page as the full Program
 * section (heading + 11 benefit cards + Mission & Vision). Per GPT user
 * feedback (2026-08-18: "the landing page should be a gateway, not an
 * explainer"), the full Program section now lives here and the landing page
 * just shows a short teaser card + "Learn More" button that navigates here.
 *
 * Data source is the SAME as the old inline section: pulls the `home`
 * landing page config and reads `sections.program`. Admin keeps managing
 * content via LandingPageStudio — no admin-side changes needed.
 */
const WhyChoosePage = () => {
  const {
    config: homeConfig,
    hasSavedConfig,
    loading,
  } = useLandingPageContent('home');

  useEffect(() => {
    AOS.refresh();
  }, [homeConfig]);

  const sections = homeConfig?.sections || {};
  const isStructured = homeConfig?.mode === 'structured';
  const footerContent = isStructured ? sections.footer : undefined;
  const programContent = sections.program || {};

  return (
    <div className="why-choose-page">
      <SEO
        title="Why Choose Nursing Exam Keys? — Strategic NCLEX Coaching"
        description="Discover the 11 reasons nurses choose Nursing Exam Keys International Institute: strategic coaching, expert mentorship, proven success, comprehensive content, and our mission & vision."
        canonicalPath="/why-choose-nclex-keys"
      />
      <Navbar />
      <main className="why-choose-page-main" style={{ minHeight: '70vh' }}>
        {loading ? (
          <div className="container mt-5 pt-5">
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '300px' }}>
              <div className="text-center">
                <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-3 text-muted">Loading content...</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Page intro — gives the dedicated page some breathing room
                above the Program section. The Program component itself
                already renders its own section header, but on a dedicated
                page we want a slightly more spacious layout. */}
            <section style={{ padding: '100px 0 40px', background: 'white' }}>
              <div className="container text-center">
                <span
                  className="badge mb-3"
                  style={{
                    background: 'rgba(13, 110, 253, 0.1)',
                    color: '#0d6efd',
                    padding: '8px 16px',
                    borderRadius: 20,
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    letterSpacing: '0.04em',
                  }}
                >
                  <i className="fas fa-star me-2" aria-hidden="true"></i>
                  WHY Nursing Exam Keys
                </span>
                <h1
                  style={{
                    fontFamily: "'Roboto Slab', serif",
                    color: '#1d3557',
                    marginBottom: 12,
                    fontWeight: 700,
                  }}
                >
                  Why Choose Nursing Exam Keys?
                </h1>
                <p style={{ color: '#457b9d', maxWidth: '640px', margin: '0 auto', fontSize: '1.1rem', lineHeight: 1.7 }}>
                  Strategic, intensive coaching that transforms NCLEX preparation into confident success.
                </p>
              </div>
            </section>

            {/* The full Program component — renders the 11 benefit cards
                plus the Mission & Vision block. Reuses the same admin-managed
                data shape so any content edits in LandingPageStudio
                automatically appear here. */}
            <Program content={programContent} />

            {/* Bottom CTA — funnel visitors toward signup */}
            <section style={{ padding: '60px 0', background: 'white' }}>
              <div className="container text-center">
                <p style={{ color: '#6b7280', marginBottom: 20, fontSize: '1rem' }}>
                  Ready to put these advantages to work for your NCLEX?
                </p>
                <a href="/signup" className="btn btn-primary btn-lg" style={{
                  padding: '12px 32px',
                  borderRadius: 30,
                  fontWeight: 600,
                  background: 'linear-gradient(135deg, #0d6efd 0%, #6f42c1 100%)',
                  border: 'none',
                }}>
                  Get Started <i className="fas fa-arrow-right ms-2" aria-hidden="true"></i>
                </a>
              </div>
            </section>
          </>
        )}
      </main>
      <Footer content={footerContent} />
    </div>
  );
};

export default WhyChoosePage;
