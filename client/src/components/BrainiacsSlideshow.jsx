/**
 * BrainiacsSlideshow — auto-advancing slideshow for the "Meet Our Brainiacs"
 * section on the landing page.
 *
 * Spec (from user):
 *   - Appears BEFORE the story (Hero) section on the landing page
 *   - First slide is always a title slide reading "Meet Nursing Exam Keys Super Team"
 *   - Auto-advances every 5 seconds per slide
 *   - User can manually navigate forward/backward with the prev/next buttons
 *   - User will send the Brainiacs content (tutors) later — until then, the
 *     slideshow shows just the title slide
 *
 * Data source:
 *   Uses the existing `useLandingPageContent('brainiac')` config shape:
 *     {
 *       header: { title, subtitle },
 *       tutors: [{ name, role, bio, imageUrl, iconClass, colorClass, imageDisplayMode }]
 *     }
 *   When the admin adds tutors via LandingPageStudio, they automatically
 *   appear as slides here.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { resolveMediaCandidates } from '../utils/imageUpload';
import { optimizeMediaUrl, PRESETS as CLOUDINARY_PRESETS } from '../utils/cloudinary';

const SLIDE_INTERVAL_MS = 5000; // 5 seconds per slide (per user spec)

// Title slide is always first — it's the "cover" of the slideshow
const TITLE_SLIDE = {
  id: '__title_slide__',
  isTitleSlide: true,
  title: 'Meet the Nursing Exam Keys International Institute Super Team',
  subtitle: 'The brains behind your NCLEX success.',
};

// Build the slide list: title slide first, then each tutor as its own slide.
const buildSlides = (tutors = []) => {
  const slides = [TITLE_SLIDE];
  if (Array.isArray(tutors) && tutors.length) {
    tutors.forEach((tutor, idx) => {
      if (!tutor) return;
      slides.push({
        id: tutor.id || `tutor-${idx}`,
        isTitleSlide: false,
        name: tutor.name || '',
        role: tutor.role || '',
        bio: tutor.bio || '',
        imageUrl: tutor.imageUrl || '',
        iconClass: tutor.iconClass || 'fa-user',
        colorClass: tutor.colorClass || 'text-primary',
        imageDisplayMode: tutor.imageDisplayMode || 'circle',
      });
    });
  }
  return slides;
};

const resolveImageCandidates = (rawUrl) => resolveMediaCandidates(rawUrl);

// Cloudinary optimization preset for tutor card photos — 140x180 display
// × 2 for retina, face-anchored crop, auto format/quality. Non-Cloudinary
// URLs pass through optimizeMediaUrl unchanged.
const TUTOR_PRESET = CLOUDINARY_PRESETS.tutorCard;

// Resolve a raw URL to its candidates list AND apply Cloudinary optimization
// to each candidate. Used by both the preload effect and the <img src> so
// the URLs we preload match the URLs we render (otherwise the browser
// cache miss penalty defeats the whole point).
const resolveOptimizedCandidates = (rawUrl) =>
  resolveImageCandidates(rawUrl).map((url) => optimizeMediaUrl(url, TUTOR_PRESET));

const firstOptimizedUrl = (rawUrl) => resolveOptimizedCandidates(rawUrl)[0] || '';

const BrainiacsSlideshow = ({ content = {} }) => {
  const tutors = Array.isArray(content?.tutors) ? content.tutors : [];
  const slides = buildSlides(tutors);
  const total = slides.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loadedImages, setLoadedImages] = useState(new Set());
  const timerRef = useRef(null);

  const goTo = useCallback((index) => {
    if (total <= 1) return;
    // Wrap-around navigation
    const next = ((index % total) + total) % total;
    setCurrentIndex(next);
  }, [total]);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Preload every slide's image up-front so we can track which ones have
  // finished downloading. The slideshow must NOT auto-advance onto a slide
  // whose image hasn't loaded yet (per user spec).
  useEffect(() => {
    if (total === 0) return;
    slides.forEach((slide, idx) => {
      // Title slide has no image — treat as "loaded"
      if (slide.isTitleSlide || !slide.imageUrl) {
        setLoadedImages((prev) => prev.has(idx) ? prev : new Set([...prev, idx]));
        return;
      }
      const resolved = firstOptimizedUrl(slide.imageUrl);
      if (!resolved) {
        setLoadedImages((prev) => prev.has(idx) ? prev : new Set([...prev, idx]));
        return;
      }
      const img = new window.Image();
      img.onload = () => setLoadedImages((prev) => prev.has(idx) ? prev : new Set([...prev, idx]));
      img.onerror = () => setLoadedImages((prev) => prev.has(idx) ? prev : new Set([...prev, idx]));
      img.src = resolved;
    });
  }, [slides, total]);

  // Auto-advance every SLIDE_INTERVAL_MS unless:
  //   - only 1 slide
  //   - paused (hovered)
  //   - current slide has an image that hasn't finished loading yet
  // The last rule is per user spec: "if the image has not load slideshow
  // must not move". We hold on the current slide until its image is ready.
  useEffect(() => {
    if (total <= 1) return;
    if (isPaused) return;
    if (!loadedImages.has(currentIndex)) return;

    timerRef.current = setTimeout(() => {
      goNext();
    }, SLIDE_INTERVAL_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [currentIndex, isPaused, total, loadedImages, goNext]);

  // Keyboard nav (left/right arrows) when slideshow is focused or hovered
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
  }, [goPrev, goNext]);

  const handleImageFallback = (event) => {
    const target = event.currentTarget;
    const raw = target.getAttribute('data-raw-src') || '';
    const fallbackIndex = Number(target.getAttribute('data-fallback-index') || '0');
    // Use the OPTIMIZED candidate list so fallbacks also benefit from
    // Cloudinary transformations (f_auto, q_auto, w_…).
    const candidates = resolveOptimizedCandidates(raw);
    if (fallbackIndex + 1 >= candidates.length) {
      const fallbackName = encodeURIComponent(target.getAttribute('data-fallback-name') || 'Tutor');
      target.src = `https://ui-avatars.com/api/?name=${fallbackName}&background=E2E8F0&color=1E293B&size=256&rounded=true`;
      target.onerror = null;
      return;
    }
    target.setAttribute('data-fallback-index', String(fallbackIndex + 1));
    target.src = candidates[fallbackIndex + 1];
  };

  const current = slides[currentIndex] || slides[0];

  return (
    <section
      id="brainiacs-slideshow"
      className="brainiacs-slideshow-section"
      style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #312e81 100%)',
        color: 'white',
        padding: '70px 0 80px',
        marginTop: '80px',
        position: 'relative',
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Meet Our Brainiacs slideshow"
    >
      <div className="container">
        {/* Slide viewport */}
        <div
          className="brainiacs-slideshow-viewport"
          style={{
            position: 'relative',
            minHeight: { base: '380px', md: '440px' }.base,
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(8px)',
          }}
        >
          {current.isTitleSlide ? (
            // ── TITLE SLIDE ──
            <div
              key={current.id}
              className="brainiacs-slide brainiacs-title-slide"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '440px',
                padding: '48px 32px',
                textAlign: 'center',
                animation: 'brainiacsFadeIn 600ms ease-out',
              }}
            >
              <div style={{
                width: '88px', height: '88px', borderRadius: '50%',
                background: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '24px',
                border: '2px solid rgba(255,255,255,0.25)',
              }}>
                <i className="fas fa-users" style={{ fontSize: '2.2rem', color: 'white' }}></i>
              </div>
              <h2 style={{
                fontFamily: "'Roboto Slab', serif",
                fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
                fontWeight: 800,
                margin: '0 0 12px',
                letterSpacing: '-0.5px',
              }}>
                {current.title}
              </h2>
              {current.subtitle && (
                <p style={{
                  fontSize: 'clamp(1rem, 2vw, 1.2rem)',
                  opacity: 0.9,
                  margin: 0,
                  maxWidth: '600px',
                }}>
                  {current.subtitle}
                </p>
              )}
              {total > 1 && (
                <p style={{
                  marginTop: '24px',
                  fontSize: '0.85rem',
                  opacity: 0.7,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                }}>
                  {total - 1} Brainiac{total - 1 === 1 ? '' : 's'} to meet
                </p>
              )}
            </div>
          ) : (
            // ── TUTOR SLIDE ──
            <div
              key={current.id}
              className="brainiacs-slide brainiacs-tutor-slide"
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '40px',
                minHeight: '440px',
                padding: '40px 48px',
                animation: 'brainiacsFadeIn 600ms ease-out',
                flexWrap: 'wrap',
              }}
            >
              {/* Image / icon */}
              <div style={{
                flex: '0 0 auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {current.imageUrl ? (
                  <img
                    src={firstOptimizedUrl(current.imageUrl) || ''}
                    alt={current.name}
                    data-raw-src={current.imageUrl}
                    data-fallback-name={current.name || 'Tutor'}
                    data-fallback-index="0"
                    onError={handleImageFallback}
                    // Per user spec: rectangular and smaller. Fixed aspect
                    // ratio portrait card (140 x 180) — much smaller than the
                    // old 200x200 circle / 280px rect.
                    style={{
                      width: 140,
                      height: 180,
                      maxWidth: '100%',
                      borderRadius: 12,
                      objectFit: 'cover',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                      border: '3px solid rgba(255,255,255,0.2)',
                      display: 'block',
                    }}
                  />
                ) : (
                  <div style={{
                    width: 140, height: 180, borderRadius: 12,
                    background: 'rgba(255,255,255,0.12)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '3px solid rgba(255,255,255,0.2)',
                  }}>
                    <i className={`fas ${current.iconClass}`} style={{ fontSize: '3rem', color: 'white', opacity: 0.9 }}></i>
                  </div>
                )}
              </div>

              {/* Text */}
              <div style={{ flex: '1 1 320px', maxWidth: '520px' }}>
                {current.role && (
                  <p style={{
                    fontSize: '0.85rem',
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                    color: '#a5b4fc',
                    margin: '0 0 8px',
                    fontWeight: 600,
                  }}>
                    {current.role}
                  </p>
                )}
                {current.name && (
                  <h3 style={{
                    fontFamily: "'Roboto Slab', serif",
                    fontSize: 'clamp(1.6rem, 3.5vw, 2.2rem)',
                    fontWeight: 800,
                    margin: '0 0 16px',
                  }}>
                    {current.name}
                  </h3>
                )}
                {current.bio && (
                  <p style={{
                    fontSize: '1.05rem',
                    lineHeight: 1.7,
                    opacity: 0.92,
                    margin: 0,
                  }}>
                    {current.bio}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Prev / Next controls — always visible so user knows they can navigate */}
          {total > 1 && (
            <>
              <button
                type="button"
                className="brainiacs-nav-btn brainiacs-nav-prev"
                onClick={goPrev}
                aria-label="Previous slide"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '12px',
                  transform: 'translateY(-50%)',
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.18)',
                  border: '2px solid rgba(255,255,255,0.35)',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 5,
                  transition: 'background 200ms ease',
                  backdropFilter: 'blur(4px)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.32)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.18)'; }}
              >
                <i className="fas fa-chevron-left" style={{ fontSize: '1.1rem' }}></i>
              </button>
              <button
                type="button"
                className="brainiacs-nav-btn brainiacs-nav-next"
                onClick={goNext}
                aria-label="Next slide"
                style={{
                  position: 'absolute',
                  top: '50%',
                  right: '12px',
                  transform: 'translateY(-50%)',
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.18)',
                  border: '2px solid rgba(255,255,255,0.35)',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 5,
                  transition: 'background 200ms ease',
                  backdropFilter: 'blur(4px)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.32)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.18)'; }}
              >
                <i className="fas fa-chevron-right" style={{ fontSize: '1.1rem' }}></i>
              </button>
            </>
          )}

          {/* Slide indicator dots */}
          {total > 1 && (
            <div
              className="brainiacs-slide-dots"
              style={{
                position: 'absolute',
                bottom: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '8px',
                zIndex: 5,
              }}
            >
              {slides.map((slide, idx) => (
                <button
                  key={slide.id || idx}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={idx === currentIndex}
                  style={{
                    width: idx === currentIndex ? 28 : 10,
                    height: 10,
                    borderRadius: 5,
                    background: idx === currentIndex ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.4)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 300ms ease',
                    padding: 0,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Slide counter + helper text */}
        {total > 1 && (
          <div style={{
            textAlign: 'center',
            marginTop: '18px',
            fontSize: '0.85rem',
            opacity: 0.75,
          }}>
            Slide {currentIndex + 1} of {total} · Use arrows or hover to pause
          </div>
        )}
      </div>

      {/* Inline keyframes for the fade-in animation.
          We inject them here so the component is self-contained and doesn't
          depend on global CSS being loaded. */}
      <style>{`
        @keyframes brainiacsFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 768px) {
          .brainiacs-tutor-slide {
            flex-direction: column !important;
            gap: 20px !important;
            padding: 32px 20px !important;
            text-align: center;
          }
        }
      `}</style>
    </section>
  );
};

export default BrainiacsSlideshow;
export { TITLE_SLIDE, buildSlides, SLIDE_INTERVAL_MS };
