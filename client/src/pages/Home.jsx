import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AOS from 'aos';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Stats from '../components/Stats';
import Footer from '../components/Footer';
import SectionTeaser from '../components/SectionTeaser';
import BossBConsultBanner from '../components/BossBConsultBanner';
import LandingLayoutRenderer from '../components/LandingLayoutRenderer';
import useLandingPageContent from '../hooks/useLandingPageContent';
import preloadLandingImages from '../utils/preloadLandingImages';

// ─────────────────────────────────────────────────────────────────────────────
// LANDING PAGE — "GATEWAY" STRUCTURE (per GPT advice + user mum feedback
// 2026-08-18: "landing page is too full … should be a gateway, rather than
// trying to explain everything there").
//
// NEW section order — short, scannable, click-through oriented:
//   1. Hero          — headline + 2-3 lines + 3 benefits + GET STARTED button
//   2. Stats         — credibility (Nurses Trained / Pass Rate / Questions / 24/7)
//   3. Three teasers — Why Choose Nursing Exam Keys? / Meet the Brainiacs / Success Stories
//                      (each teaser = short text + click-through button to its
//                       own dedicated page where the full content lives)
//   4. Final CTA     — "Ready to Start Your NCLEX Journey?" → Get Started
//   5. Footer
//
// What moved OFF the landing page:
//   - Full Program section (Why Choose + 11 benefit cards + Mission & Vision)
//     → now lives at /why-choose-nclex-keys
//   - Full Brainiacs slideshow (vision/mission + tutors) → already at /brainiac
//   - Full Passers slideshow (testimonials) → already at /testimonials
//
// No admin-side changes — the dedicated pages reuse the same admin-managed
// data (LandingPageStudio) the inline sections used.
// ─────────────────────────────────────────────────────────────────────────────
const HOME_SECTION_ORDER = ['hero', 'stats', 'three_teasers', 'final_cta'];

// Fallback content shown when the structured config fails to load entirely
const FallbackContent = () => (
  <>
    <Hero />
    <Stats />
    {/* Three-teaser row */}
    <section className="home-teasers-section" style={{ padding: '80px 0', background: '#f8fafc' }}>
      <div className="container">
        <div className="text-center mb-5">
          <h2 style={{ fontFamily: "'Roboto Slab', serif", color: '#1d3557', fontWeight: 700, marginBottom: 8 }}>
            Explore Nursing Exam Keys International Institute
          </h2>
          <p style={{ color: '#457b9d', maxWidth: '640px', margin: '0 auto' }}>
            Three ways to discover what makes our program different.
          </p>
        </div>
        <div className="row g-4 justify-content-center">
          <div className="col-md-4">
            <SectionTeaser
              iconClass="fas fa-bullseye"
              heading="Why Choose Nursing Exam Keys?"
              description="Strategic, intensive coaching from Nursing Exam Keys International Institute that transforms NCLEX preparation into confident success."
              buttonText="Learn More"
              buttonTo="/why-choose-nclex-keys"
              variant="light"
              embedded
            />
          </div>
          <div className="col-md-4">
            <SectionTeaser
              iconClass="fas fa-user-graduate"
              heading="Meet the Brainiacs"
              description="Meet the expert nurses and educators behind Nursing Exam Keys International Institute."
              buttonText="Meet Our Team"
              buttonTo="/brainiac"
              variant="brand"
              embedded
            />
          </div>
          <div className="col-md-4">
            <SectionTeaser
              iconClass="fas fa-quote-right"
              heading="Success Stories"
              description="Real nurses. Real results. Hear from graduates who turned their NCLEX dream into reality."
              buttonText="Read Success Stories"
              buttonTo="/testimonials"
              variant="dark"
              embedded
            />
          </div>
        </div>
      </div>
    </section>
    {/* Boss B consultation banner — the booking door sits right before the
        final CTA so every visitor passes it on the way out */}
    <BossBConsultBanner />
    {/* Final CTA */}
    <section className="home-final-cta" style={{
      padding: '100px 0',
      background: 'linear-gradient(135deg, #0d6efd 0%, #6f42c1 100%)',
      color: 'white',
      textAlign: 'center',
    }}>
      <div className="container">
        <h2 style={{
          fontFamily: "'Roboto Slab', serif",
          fontSize: '2.5rem',
          fontWeight: 700,
          marginBottom: 16,
        }}>
          Ready to Start Your NCLEX Journey?
        </h2>
        <p style={{
          fontSize: '1.15rem',
          maxWidth: '640px',
          margin: '0 auto 32px',
          opacity: 0.9,
        }}>
          Join thousands of nurses who passed their NCLEX-RN/PN with Nursing Exam Keys International Institute. Your success story starts here.
        </p>
        <Link to="/signup" className="btn btn-light btn-lg" style={{
          padding: '14px 40px',
          borderRadius: 30,
          fontWeight: 700,
          color: '#0d6efd',
          fontSize: '1.05rem',
        }}>
          Get Started <i className="fas fa-arrow-right ms-2" aria-hidden="true"></i>
        </Link>
      </div>
    </section>
  </>
);

const Home = () => {
  // Home page config (hero, stats, program, testimonials/passers)
  const {
    config: homeConfig,
    hasSavedConfig: hasHomeConfig,
    loading: homeLoading,
    error: homeError,
  } = useLandingPageContent('home');

  const [renderError, setRenderError] = useState(null);

  const isStructured = homeConfig?.mode === 'structured';
  const sections = homeConfig?.sections || {};

  // ⭐ AGGRESSIVE IMAGE PRELOADING
  // We still preload hero / stats images so they appear instantly when the
  // user lands. We no longer preload brainiacs / passers / program images
  // here because those sections moved to dedicated pages — preloading them
  // on the landing page would waste bandwidth for users who never click
  // through. Those pages do their own preloading.
  useEffect(() => {
    preloadLandingImages({
      homeConfig: hasHomeConfig ? homeConfig : null,
      brainiacConfig: null,
    });
  }, [homeConfig, hasHomeConfig]);

  useEffect(() => {
    preloadLandingImages({
      homeConfig: hasHomeConfig ? homeConfig : null,
      brainiacConfig: null,
    });
  }, []);

  useEffect(() => {
    AOS.refresh();
  }, [isStructured, homeConfig]);

  useEffect(() => {
    console.log('[Home] ====== RENDER ======');
    console.log('[Home] State:', {
      hasHomeConfig, homeLoading, homeError,
      configMode: homeConfig?.mode, isStructured,
    });
    if (sections?.program?.cards) {
      console.log('[Home] Program cards count (now on /why-choose-nclex-keys, not here):', sections.program.cards.length);
    }
  }, [homeConfig, hasHomeConfig, homeLoading, homeError, isStructured, sections]);

  // Error boundary - if render fails, show fallback
  useEffect(() => {
    const handleError = (event) => {
      console.error('[Home] Render error:', event.error);
      setRenderError(event.error);
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  const loading = homeLoading;

  // Max loading time fallback — show content after 3s even if API is slow
  const [maxLoadTimeReached, setMaxLoadTimeReached] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        console.log('[Home] Max load time reached, showing content');
        setMaxLoadTimeReached(true);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  if (loading && !maxLoadTimeReached) {
    return (
      <>
        <Navbar />
        <div style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '16px'
        }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p style={{ color: '#666' }}>Loading content...</p>
        </div>
      </>
    );
  }

  // Show error state if API failed - render fallback content
  if (homeError || renderError) {
    console.error('[Home] Error detected, showing fallback:', homeError || renderError);
    return (
      <>
        <Navbar />
        <FallbackContent />
        <Footer />
      </>
    );
  }

  // If still loading after max time, show fallback instead of blank
  if (loading && maxLoadTimeReached) {
    return (
      <>
        <Navbar />
        <FallbackContent />
        <Footer />
      </>
    );
  }

  // Non-structured (canvas) mode — render via the legacy LandingLayoutRenderer.
  // The gateway structure only applies to the structured landing page.
  if (!isStructured && homeConfig) {
    return (
      <>
        <Navbar />
        <Hero content={sections.hero} />
        <div className="landing-public-page">
          <div className="landing-public-scroll">
            <LandingLayoutRenderer config={homeConfig} />
          </div>
        </div>
        <BossBConsultBanner />
        <Footer />
      </>
    );
  }

  if (!homeConfig) {
    return (
      <>
        <Navbar />
        <FallbackContent />
        <Footer />
      </>
    );
  }

  // ── Structured mode: render the new "gateway" section order ──
  // Hero → Stats → 3 teasers (Why Choose / Brainiacs / Success Stories) →
  // Final CTA. The full content for each teaser lives on its own dedicated
  // page (/why-choose-nclex-keys, /brainiac, /testimonials).
  const renderSection = (sectionKey) => {
    switch (sectionKey) {
      case 'hero':
        return <Hero content={sections.hero} key="hero" />;
      case 'stats':
        return <Stats content={sections.stats} key="stats" />;
      case 'three_teasers':
        return (
          <section
            key="three_teasers"
            className="home-teasers-section"
            style={{ padding: '80px 0', background: '#f8fafc' }}
          >
            <div className="container">
              <div className="text-center mb-5" data-aos="fade-down">
                <h2 style={{ fontFamily: "'Roboto Slab', serif", color: '#1d3557', fontWeight: 700, marginBottom: 8 }}>
                  Explore Nursing Exam Keys International Institute
                </h2>
                <p style={{ color: '#457b9d', maxWidth: '640px', margin: '0 auto' }}>
                  Three ways to discover what makes our program different.
                </p>
              </div>
              <div className="row g-4 justify-content-center">
                {/* Why Choose Nursing Exam Keys? */}
                <div className="col-md-4" data-aos="zoom-in" data-aos-delay="80">
                  <SectionTeaser
                    iconClass="fas fa-bullseye"
                    heading="Why Choose Nursing Exam Keys?"
                    description="Strategic, intensive coaching that transforms NCLEX preparation into confident success."
                    buttonText="Learn More"
                    buttonTo="/why-choose-nclex-keys"
                    variant="light"
                    embedded
                  />
                </div>
                {/* Meet the Brainiacs — copy per GPT suggestion 2026-08-18:
                    personality retained, but clearer for new visitors who
                    may not know what "Brainiacs" means. */}
                <div className="col-md-4" data-aos="zoom-in" data-aos-delay="160">
                  <SectionTeaser
                    iconClass="fas fa-user-graduate"
                    heading="Meet the Brainiacs"
                    description="Meet the expert nurses and educators behind Nursing Exam Keys."
                    buttonText="Meet Our Team"
                    buttonTo="/brainiac"
                    variant="brand"
                    embedded
                  />
                </div>
                {/* Success Stories */}
                <div className="col-md-4" data-aos="zoom-in" data-aos-delay="240">
                  <SectionTeaser
                    iconClass="fas fa-quote-right"
                    heading="Success Stories"
                    description="Real nurses. Real results. Hear from graduates who turned their NCLEX dream into reality."
                    buttonText="Read Success Stories"
                    buttonTo="/testimonials"
                    variant="dark"
                    embedded
                  />
                </div>
              </div>
            </div>
          </section>
        );
      case 'final_cta':
        return (
          <section
            key="final_cta"
            className="home-final-cta"
            style={{
              padding: '100px 0',
              background: 'linear-gradient(135deg, #0d6efd 0%, #6f42c1 100%)',
              color: 'white',
              textAlign: 'center',
            }}
          >
            <div className="container">
              <h2
                style={{
                  fontFamily: "'Roboto Slab', serif",
                  fontSize: '2.5rem',
                  fontWeight: 700,
                  marginBottom: 16,
                }}
                data-aos="fade-up"
              >
                Ready to Start Your NCLEX Journey?
              </h2>
              <p
                style={{
                  fontSize: '1.15rem',
                  maxWidth: '640px',
                  margin: '0 auto 32px',
                  opacity: 0.9,
                }}
                data-aos="fade-up"
                data-aos-delay="100"
              >
                Join thousands of nurses who passed their NCLEX-RN/PN with Nursing Exam Keys International Institute. Your success story starts here.
              </p>
              <Link
                to="/signup"
                className="btn btn-light btn-lg"
                style={{
                  padding: '14px 40px',
                  borderRadius: 30,
                  fontWeight: 700,
                  color: '#0d6efd',
                  fontSize: '1.05rem',
                }}
                data-aos="zoom-in"
                data-aos-delay="200"
              >
                Get Started <i className="fas fa-arrow-right ms-2" aria-hidden="true"></i>
              </Link>
            </div>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Navbar />
      {HOME_SECTION_ORDER.map(renderSection)}
      <BossBConsultBanner />
      <Footer content={sections.footer} />
    </>
  );
};

export default Home;
