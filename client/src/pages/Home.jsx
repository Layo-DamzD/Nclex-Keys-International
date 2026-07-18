import React, { useEffect, useState } from 'react';
import AOS from 'aos';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Stats from '../components/Stats';
import Program from '../components/Program';
import Footer from '../components/Footer';
import BrainiacsSlideshow from '../components/BrainiacsSlideshow';
import PassersSlideshow from '../components/PassersSlideshow';
import LandingLayoutRenderer from '../components/LandingLayoutRenderer';
import useLandingPageContent from '../hooks/useLandingPageContent';
import preloadLandingImages from '../utils/preloadLandingImages';

// ─────────────────────────────────────────────────────────────────────────────
// LANDING PAGE SECTION ORDER (redesigned per user spec)
//
//   1. BrainiacsSlideshow  ← NEW, before the story (5s/slide, manual nav)
//   2. Hero (story)        ← video space removed
//   3. PassersSlideshow    ← NEW, directly under story (3s/6s/7s variable, manual nav)
//   4. Stats
//   5. Program
//
// NOTE: The old Testimonials section (which lived at the bottom) has been
// replaced by PassersSlideshow. PassersSlideshow uses the same data
// (`sections.testimonials.items`) so admin keeps managing content via
// LandingPageStudio — no admin-side changes needed.
// ─────────────────────────────────────────────────────────────────────────────
const HOME_SECTION_ORDER = ['brainiacs', 'hero', 'passers', 'stats', 'program'];

// Fallback content shown when the structured config fails to load entirely
const FallbackContent = () => (
  <>
    <BrainiacsSlideshow content={{ tutors: [] }} />
    <Hero />
    <PassersSlideshow content={{ items: [] }} />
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

  // Brainiacs config (tutors array — managed separately at /brainiac page)
  const {
    config: brainiacConfig,
    hasSavedConfig: hasBrainiacConfig,
    loading: brainiacLoading,
  } = useLandingPageContent('brainiac');

  const [renderError, setRenderError] = useState(null);

  const isStructured = homeConfig?.mode === 'structured';
  const sections = homeConfig?.sections || {};

  // ⭐ AGGRESSIVE IMAGE PRELOADING
  // As soon as we have EITHER config (even partial), start preloading every
  // image we can find. This runs on every config change so newly added
  // images get pulled in too. The util is idempotent — calling it twice
  // with the same URLs is harmless because the browser caches them.
  useEffect(() => {
    preloadLandingImages({
      homeConfig: hasHomeConfig ? homeConfig : null,
      brainiacConfig: hasBrainiacConfig ? brainiacConfig : null,
    });
  }, [homeConfig, brainiacConfig, hasHomeConfig, hasBrainiacConfig]);

  // Also do an EARLY preload on mount with whatever we have (possibly null)
  // so we don't wait for the API round-trip if the config is cached locally.
  useEffect(() => {
    preloadLandingImages({
      homeConfig: hasHomeConfig ? homeConfig : null,
      brainiacConfig: hasBrainiacConfig ? brainiacConfig : null,
    });
  }, []);

  useEffect(() => {
    AOS.refresh();
  }, [isStructured, homeConfig, brainiacConfig]);

  useEffect(() => {
    console.log('[Home] ====== RENDER ======');
    console.log('[Home] State:', {
      hasHomeConfig, homeLoading, homeError,
      hasBrainiacConfig, brainiacLoading,
      configMode: homeConfig?.mode, isStructured,
    });
    if (sections?.program?.cards) {
      console.log('[Home] Program cards count:', sections.program.cards.length);
    }
    const testimonialContent =
      sections.testimonials || sections.successStories || sections.success || sections.successStory || { items: [] };
    console.log('[Home] Passers items count:', testimonialContent?.items?.length || 0);
    console.log('[Home] Brainiac tutors count:', Array.isArray(brainiacConfig?.tutors) ? brainiacConfig.tutors.length : 0);
  }, [homeConfig, brainiacConfig, hasHomeConfig, hasBrainiacConfig, homeLoading, brainiacLoading, homeError, isStructured, sections]);

  // Error boundary - if render fails, show fallback
  useEffect(() => {
    const handleError = (event) => {
      console.error('[Home] Render error:', event.error);
      setRenderError(event.error);
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  const loading = homeLoading || brainiacLoading;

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

  // Non-structured (canvas) mode — render via the legacy LandingLayoutRenderer
  // Brainiacs + Passers slideshows only apply to the structured landing page.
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
  // Build the section components. Each section reads its content from the
  // homeConfig.sections object (or brainiacConfig for brainiacs).
  const testimonialContent =
    sections.testimonials ||
    sections.successStories ||
    sections.success ||
    sections.successStory ||
    { items: [] };

  const renderSection = (sectionKey) => {
    switch (sectionKey) {
      case 'brainiacs':
        return <BrainiacsSlideshow content={brainiacConfig || { tutors: [] }} key="brainiacs" />;
      case 'hero':
        return <Hero content={sections.hero} key="hero" />;
      case 'passers':
        return <PassersSlideshow content={testimonialContent} key="passers" />;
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
