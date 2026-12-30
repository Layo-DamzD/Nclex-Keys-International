import React, { useEffect } from 'react';
import AOS from 'aos';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PassersSlideshow from '../components/PassersSlideshow';
import SEO from '../components/SEO';
import useLandingPageContent from '../hooks/useLandingPageContent';

/**
 * TestimonialsPage — dedicated page for "Meet Our Passers" / testimonials.
 *
 * This page used to live inline on the Home/landing page as a full
 * PassersSlideshow section. Per user feedback (2026-08-18: "landing page is
 * too full"), the full slideshow now lives here and the landing page just
 * shows a short teaser card + "Click to know more" button.
 *
 * Data source is the SAME as the old inline section: it pulls the `home`
 * landing page config and reads `sections.testimonials` (or any of the
 * legacy aliases). Admin keeps managing content via LandingPageStudio — no
 * admin-side changes needed.
 */
const TestimonialsPage = () => {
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

  // Legacy alias resolution — same logic as Home.jsx used inline.
  const testimonialContent =
    sections.testimonials ||
    sections.successStories ||
    sections.success ||
    sections.successStory ||
    { items: [] };

  const footerContent = isStructured ? sections.footer : undefined;

  // Pull heading/subheading so we can show a page-level intro above the
  // slideshow (gives the dedicated page some breathing room compared to the
  // cramped inline version on the landing page).
  const heading = testimonialContent?.heading || 'Meet Our Passers';
  const subheading =
    testimonialContent?.subheading || 'Real nurses. Real success stories.';

  return (
    <div className="testimonials-page">
      <SEO
        title="Success Stories & Testimonials — Nursing Exam Keys International Institute"
        description="Hear from nurses who passed the NCLEX-RN and NCLEX-PN exams with Nursing Exam Keys International Institute. Real success stories from real graduates."
        canonicalPath="/testimonials"
      />
      <Navbar />
      <main className="testimonials-page-main" style={{ minHeight: '70vh' }}>
        {loading ? (
          <div className="container mt-5 pt-5">
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '300px' }}>
              <div className="text-center">
                <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-3 text-muted">Loading testimonials...</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Page intro — gives the dedicated page some breathing room.
                The PassersSlideshow component itself already renders its own
                section + heading, but on a dedicated page we want a slightly
                more spacious layout. We wrap the slideshow in a padded
                container so the dark gradient doesn't dominate the page. */}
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
                  <i className="fas fa-quote-left me-2" aria-hidden="true"></i>
                  SUCCESS STORIES
                </span>
                <h1
                  style={{
                    fontFamily: "'Roboto Slab', serif",
                    color: '#1d3557',
                    marginBottom: 12,
                    fontWeight: 700,
                  }}
                >
                  {heading}
                </h1>
                <p style={{ color: '#457b9d', maxWidth: '640px', margin: '0 auto', fontSize: '1.1rem', lineHeight: 1.7 }}>
                  {subheading}
                </p>
              </div>
            </section>

            <PassersSlideshow content={testimonialContent} />

            {/* Bottom CTA — back to home */}
            <section style={{ padding: '60px 0', background: 'white' }}>
              <div className="container text-center">
                <p style={{ color: '#6b7280', marginBottom: 20, fontSize: '1rem' }}>
                  Want to be our next success story?
                </p>
                <a href="/signup" className="btn btn-primary btn-lg" style={{
                  padding: '12px 32px',
                  borderRadius: 30,
                  fontWeight: 600,
                  background: 'linear-gradient(135deg, #0d6efd 0%, #6f42c1 100%)',
                  border: 'none',
                }}>
                  Start your NCLEX journey <i className="fas fa-arrow-right ms-2" aria-hidden="true"></i>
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

export default TestimonialsPage;
