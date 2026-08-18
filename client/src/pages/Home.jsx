import React, { useEffect, useState } from 'react';
import AOS from 'aos';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Stats from '../components/Stats';
import Program from '../components/Program';
import Footer from '../components/Footer';
import SectionTeaser from '../components/SectionTeaser';
import LandingLayoutRenderer from '../components/LandingLayoutRenderer';
import useLandingPageContent from '../hooks/useLandingPageContent';
import preloadLandingImages from '../utils/preloadLandingImages';

// ─────────────────────────────────────────────────────────────────────────────
// LANDING PAGE SECTION ORDER (redesigned per user spec 2026-08-18)
//
// The landing page used to embed the FULL Brainiacs slideshow (vision &
// mission) and the FULL Passers slideshow (testimonials) inline. User
// feedback: "my mum said her landing page is too full that all those
// testimony braniacs vision and mission should have their own separate
// page that when they it will just be. A short text then they will click
// to know more then it will take them to testimony page and the rest".
//
// New layout:
//   1. Hero (story)                  — kept
//   2. Brainiacs teaser             ← short text + "Click to know more" → /brainiac
//   3. Testimonials teaser          ← short text + "Click to know more" → /testimonials
//   4. Stats                         — kept
//   5. Program                       — kept
//
// The full Brainiacs content (tutors, vision, mission) lives on /brainiac.
// The full Passers slideshow lives on /testimonials. Both dedicated pages
// reuse the same admin-managed data (LandingPageStudio) — no admin-side
// changes needed.
// ─────────────────────────────────────────────────────────────────────────────
const HOME_SECTION_ORDER = ['hero', 'brainiacs_teaser', 'testimonials_teaser', 'stats', 'program'];

// Fallback content shown when the structured config fails to load entirely
const FallbackContent = () => (
  <>
    <Hero />
    <SectionTeaser
      id="brainiacs-teaser"
      iconClass="fas fa-user-graduate"
      heading="Meet the Brainiacs"
      description="Our NCLEX Keys Super Team — expert tutors and our AI study companion Brainiac — built to guide you to a first-time pass."
      buttonText="Meet the Brainiacs"
      buttonTo="/brainiac"
    />
    <SectionTeaser
      id="testimonials-teaser"
      iconClass="fas fa-quote-right"
      heading="Success Stories"
      description="Real nurses. Real results. Hear from graduates who turned their NCLEX dream into reality with NCLEX Keys."
      buttonText="Read success stories"
      buttonTo="/testimonials"
      variant="dark"
    />
    <Stats />
    <Program />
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
  // We still preload hero / stats / program images so they appear instantly
  // when the user lands. We no longer preload brainiacs/passers images here
  // because those sections moved to dedicated pages — preloading them on
  // the landing page would waste bandwidth for users who never click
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
      console.log('[Home] Program cards count:', sections.program.cards.length);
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
  // Section teasers only apply to the structured landing page.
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

  // ── Structured mode: render sections in the new order ──
  // Each section reads its content from the homeConfig.sections object.
  // Brainiacs + Passers are NO LONGER rendered inline — they live on
  // dedicated pages (/brainiac and /testimonials). The landing page just
  // shows teaser cards with "Click to know more" buttons.
  const renderSection = (sectionKey) => {
    switch (sectionKey) {
      case 'hero':
        return <Hero content={sections.hero} key="hero" />;
      case 'brainiacs_teaser':
        return (
          <SectionTeaser
            id="brainiacs-teaser"
            key="brainiacs_teaser"
            iconClass="fas fa-user-graduate"
            heading="Meet the Brainiacs"
            description="Our NCLEX Keys Super Team — expert tutors and our AI study companion Brainiac — built to guide you to a first-time pass."
            buttonText="Meet the Brainiacs"
            buttonTo="/brainiac"
          />
        );
      case 'testimonials_teaser':
        return (
          <SectionTeaser
            id="testimonials-teaser"
            key="testimonials_teaser"
            iconClass="fas fa-quote-right"
            heading="Success Stories"
            description="Real nurses. Real results. Hear from graduates who turned their NCLEX dream into reality with NCLEX Keys."
            buttonText="Read success stories"
            buttonTo="/testimonials"
            variant="dark"
          />
        );
      case 'stats':
        return <Stats content={sections.stats} key="stats" />;
      case 'program':
        return <Program content={sections.program} key="program" />;
      default:
        return null;
    }
  };

  return (
    <>
      <Navbar />
      {HOME_SECTION_ORDER.map(renderSection)}
      <Footer content={sections.footer} />
    </>
  );
};

export default Home;
