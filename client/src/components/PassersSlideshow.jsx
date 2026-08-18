/**
 * PassersSlideshow — auto-advancing slideshow for "Meet Our Passers" on the
 * landing page. Placed directly under the story (Hero) section.
 *
 * Spec (from user):
 *   - Placed DIRECTLY under the story (Hero) section
 *   - Auto-advances with VARIABLE timing based on slide content type:
 *       • Image only (no text)  → 3 seconds
 *       • Text only (no image)  → 6 seconds
 *       • Image + text          → 7 seconds
 *   - User can manually navigate forward/backward
 *   - Reuses the existing testimonials data structure so admin keeps
 *     managing content via the LandingPageStudio editor — no admin changes
 *     needed.
 *
 * Data source:
 *   Same shape as Testimonials.jsx:
 *     {
 *       heading, subheading,
 *       items: [{ name, role, text, imageUrl, avatar, imageDisplayMode, rating }]
 *     }
 *   The `imageDisplayMode` field on each item can be:
 *     - 'standard'      → image+text (avatar + quote)  → 7s
 *     - 'imageOnly'     → image only                   → 3s
 *     - 'imageWithCaption' → image + caption text      → 7s
 *   Slides WITHOUT any image are text-only → 6s.
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { resolveMediaCandidates } from '../utils/imageUpload';
import { optimizeMediaUrl, PRESETS as CLOUDINARY_PRESETS } from '../utils/cloudinary';

// Cloudinary optimization presets for the three slide layouts in this component:
// - imageOnly / imageWithCaption → WIDE (limit width, no upscale)
// - standard (avatar + quote)     → AVATAR (160×160 circle, face crop)
// Non-Cloudinary URLs pass through optimizeMediaUrl unchanged.
const WIDE_PRESET = CLOUDINARY_PRESETS.storyWide;
const AVATAR_PRESET = CLOUDINARY_PRESETS.avatar;

// Pick the right preset for a slide based on its display mode.
const presetForItem = (item) => {
  if (!item) return WIDE_PRESET;
  const mode = item.imageDisplayMode || (item.imageOnly ? 'imageOnly' : 'standard');
  return (mode === 'imageOnly' || mode === 'imageWithCaption') ? WIDE_PRESET : AVATAR_PRESET;
};

// Per-content-type intervals (per user spec)
const INTERVAL_IMAGE_ONLY_MS = 3000;  // 3s
const INTERVAL_TEXT_ONLY_MS = 6000;   // 6s
const INTERVAL_IMAGE_TEXT_MS = 7000;  // 7s

// Decide how long a slide should stay based on its content.
const computeSlideInterval = (item) => {
  if (!item) return INTERVAL_TEXT_ONLY_MS;
  const hasImage = Boolean(item.imageUrl || item.avatar);
  const hasText = Boolean(item.text || item.quote);
  if (hasImage && hasText) return INTERVAL_IMAGE_TEXT_MS;
  if (hasImage) return INTERVAL_IMAGE_ONLY_MS;
  return INTERVAL_TEXT_ONLY_MS;
};

// Resolve image URL candidates (handles /api/uploads/ paths, etc.) then apply
// Cloudinary optimization (f_auto / q_auto / w_<n> / c_fill / g_face) to each.
// Non-Cloudinary URLs pass through optimizeMediaUrl unchanged.
const resolveOptimizedCandidates = (rawUrl, preset) =>
  resolveMediaCandidates(rawUrl).map((url) => optimizeMediaUrl(url, preset));

// Pick the first optimized candidate URL for a given item.
const firstOptimizedUrl = (rawUrl, preset) =>
  resolveOptimizedCandidates(rawUrl, preset)[0] || '';

const parseMaybeJson = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
};

const normalizeItems = (value) => {
  const parsed = parseMaybeJson(value);
  if (Array.isArray(parsed)) return parsed.filter(Boolean);
  if (parsed && typeof parsed === 'object') return Object.values(parsed).filter(Boolean);
  return [];
};

const PassersSlideshow = ({ content = {} }) => {
  const items = useMemo(
    () => normalizeItems(
      content?.items ??
      content?.stories ??
      content?.testimonials ??
      (Array.isArray(content) ? content : null)
    ),
    [content]
  );

  const heading = content?.heading || 'Meet Our Passers';
  const subheading = content?.subheading || 'Real nurses. Real success stories.';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loadedImages, setLoadedImages] = useState(new Set());
  // ⭐ ROLLER / LOADER STATE
  // Per user spec 2026-08-18: "add roller to the success story so that all
  // success story can load first before it shows number one then move to the
  // next in that way they won't see a blank page".
  //
  // We keep a spinner overlay visible until either:
  //   (a) ALL slide images are loaded (success OR error) — preferred, gives
  //       a perfectly smooth first-paint with no blank-card flash, OR
  //   (b) the current (first) slide's image is loaded — acceptable minimum
  //       for slow connections where waiting for ALL images is too long, OR
  //   (c) a 3.5s safety timeout fires — guarantees we never block the UI
  //       forever if a URL hangs.
  const [isReady, setIsReady] = useState(false);
  const timerRef = useRef(null);

  const total = items.length;

  // Preload all images immediately so the slideshow can advance without
  // showing broken/empty slides on first load.
  useEffect(() => {
    if (total === 0) return;
    items.forEach((item, idx) => {
      const url = item.imageUrl || item.avatar;
      if (!url) {
        setLoadedImages((prev) => new Set([...prev, idx]));
        return;
      }
      const resolved = firstOptimizedUrl(url, presetForItem(item));
      if (!resolved) {
        setLoadedImages((prev) => new Set([...prev, idx]));
        return;
      }
      const img = new window.Image();
      img.onload = () => setLoadedImages((prev) => new Set([...prev, idx]));
      img.onerror = () => setLoadedImages((prev) => new Set([...prev, idx]));
      img.src = resolved;
    });
  }, [items, total]);

  // ⭐ ROLLER GATE — flip `isReady` to true ONLY when ALL slide images
  // have finished loading (or errored). Per user spec 2026-08-18:
  // "Ten image does not load finish … the entire 19 does not load finish
  // before the spinner disappears" — the spinner MUST stay visible until
  // every single image has resolved, so the user can navigate forward
  // without ever seeing a half-loaded slide.
  //
  // Triggers:
  //   (a) loadedImages.size >= total → ALL resolved → ready ✅ (PRIMARY)
  //   (b) SCALED last-resort safety timeout → only fires if a URL hangs
  //       indefinitely. The timeout SCALES WITH the number of images:
  //         Math.max(15000, total * 1500)
  //       i.e. at least 15s, plus 1.5s per image. So:
  //         • 10 images → 15s minimum
  //         • 19 images → 28.5s
  //         • 30 images → 45s
  //         • 100 images → 150s
  //       This way "more than 19" still gets a generous allowance for
  //       slow connections, while a single hung URL still releases the
  //       UI in finite time. If this fires, the user will see a degraded
  //       experience on the hung slide but the rest will work.
  useEffect(() => {
    if (total === 0) return;
    if (isReady) return;

    // ALL slides resolved → ready immediately.
    if (loadedImages.size >= total) {
      setIsReady(true);
      return;
    }

    // SCALED last-resort safety timeout. Re-runs as loadedImages changes
    // so it gets cleared the moment all images resolve (no early reveal).
    const safetyMs = Math.max(15000, total * 1500);
    const safety = setTimeout(() => {
      console.warn(
        `[PassersSlideshow] Safety timeout fired after ${safetyMs}ms — ` +
        `${loadedImages.size} of ${total} images resolved. ` +
        `The remaining ${total - loadedImages.size} may be hung.`
      );
      setIsReady(true);
    }, safetyMs);
    return () => clearTimeout(safety);
  }, [total, loadedImages, isReady]);

  // Clamp currentIndex if items shrink (defensive — shouldn't normally happen)
  useEffect(() => {
    if (currentIndex > total - 1) setCurrentIndex(0);
  }, [total, currentIndex]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goTo = useCallback((index) => {
    if (total <= 1) return;
    const next = ((index % total) + total) % total;
    setCurrentIndex(next);
  }, [total]);

  // Auto-advance with VARIABLE interval based on current slide content.
  // We re-run this effect every time currentIndex changes so the timeout
  // matches the CURRENT slide's interval, not a fixed one.
  const currentInterval = total > 0 ? computeSlideInterval(items[currentIndex]) : INTERVAL_TEXT_ONLY_MS;

  useEffect(() => {
    if (total <= 1) return;
    if (isPaused) return;
    // Don't start the timer until the current slide's image has loaded
    // (or 3s fallback if it's still loading / has no image)
    const currentHasImage = Boolean(items[currentIndex]?.imageUrl || items[currentIndex]?.avatar);
    if (currentHasImage && !loadedImages.has(currentIndex)) return;

    timerRef.current = setTimeout(() => {
      goNext();
    }, currentInterval);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [currentIndex, isPaused, total, loadedImages, currentInterval, items, goNext]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
  }, [goPrev, goNext]);

  const handleImageFallback = (event, preset) => {
    const target = event.currentTarget;
    const raw = target.getAttribute('data-raw-src') || '';
    const fallbackIndex = Number(target.getAttribute('data-fallback-index') || '0');
    // OPTIMIZED candidates — fallbacks also benefit from Cloudinary transforms.
    const candidates = resolveOptimizedCandidates(raw, preset);
    if (fallbackIndex + 1 >= candidates.length) return;
    target.setAttribute('data-fallback-index', String(fallbackIndex + 1));
    target.src = candidates[fallbackIndex + 1];
  };

  if (total === 0) {
    // Don't render the section at all if there are no passers yet.
    // (User hasn't added any testimonials — section will appear once they do.)
    return null;
  }

  const current = items[currentIndex];

  const renderSlide = (item, idx) => {
    const slideDisplayMode = item.imageDisplayMode || (item.imageOnly ? 'imageOnly' : 'standard');
    const slideHasImage = Boolean(item.imageUrl || item.avatar);

    // Image-only slide (full-bleed image, no caption)
    if (slideDisplayMode === 'imageOnly' && slideHasImage) {
      return (
        <div
          key={item.id || idx}
          className="passers-slide passers-slide-image-only"
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'passersFadeIn 500ms ease-out',
          }}
        >
          <img
            src={firstOptimizedUrl(item.imageUrl || item.avatar, WIDE_PRESET)}
            data-raw-src={item.imageUrl || item.avatar || ''}
            data-fallback-index="0"
            onError={(e) => handleImageFallback(e, WIDE_PRESET)}
            alt={item.name || 'NCLEX passer'}
            loading={idx === 0 ? 'eager' : 'lazy'}
            style={{
              maxWidth: '100%',
              maxHeight: '560px',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              borderRadius: 12,
              display: 'block',
            }}
          />
        </div>
      );
    }

    // Image + caption (image with text below)
    if (slideDisplayMode === 'imageWithCaption' && slideHasImage) {
      return (
        <div
          key={item.id || idx}
          className="passers-slide passers-slide-image-caption"
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            animation: 'passersFadeIn 500ms ease-out',
            background: 'white',
            borderRadius: 16,
            overflow: 'hidden',
            boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
          }}
        >
          <img
            src={firstOptimizedUrl(item.imageUrl || item.avatar, WIDE_PRESET)}
            data-raw-src={item.imageUrl || item.avatar || ''}
            data-fallback-index="0"
            onError={(e) => handleImageFallback(e, WIDE_PRESET)}
            alt={item.name || 'NCLEX passer'}
            loading={idx === 0 ? 'eager' : 'lazy'}
            style={{
              width: '100%',
              maxHeight: '480px',
              objectFit: 'contain',
              objectPosition: 'center',
              backgroundColor: '#fafafa',
              display: 'block',
            }}
          />
          <div style={{ padding: '20px 28px', textAlign: 'center', width: '100%' }}>
            {item.name && <h5 style={{ marginBottom: 6, color: '#1d3557', fontWeight: 700 }}>{item.name}</h5>}
            {item.role && <small style={{ color: '#6b7280', display: 'block', marginBottom: 8 }}>{item.role}</small>}
            {item.text && <p style={{ margin: 0, color: '#457b9d', fontStyle: 'italic' }}>"{item.text}"</p>}
          </div>
        </div>
      );
    }

    // Standard slide (avatar + quote + name)
    return (
      <div
        key={item.id || idx}
        className="passers-slide passers-slide-standard"
        style={{
          width: '100%',
          background: 'white',
          padding: '36px 40px',
          borderRadius: 16,
          boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
          textAlign: 'center',
          animation: 'passersFadeIn 500ms ease-out',
        }}
      >
        {(slideHasImage || item.name || item.role) && (
          <div className="d-flex align-items-center justify-content-center mb-3" style={{ gap: 14 }}>
            {slideHasImage && (
              <img
                src={firstOptimizedUrl(item.imageUrl || item.avatar, AVATAR_PRESET)}
                data-raw-src={item.imageUrl || item.avatar || ''}
                data-fallback-index="0"
                onError={(e) => handleImageFallback(e, AVATAR_PRESET)}
                alt={item.name || 'NCLEX passer'}
                loading={idx === 0 ? 'eager' : 'lazy'}
                style={{ width: 70, height: 70, borderRadius: '50%', objectFit: 'cover' }}
              />
            )}
            {(item.name || item.role) && (
              <div style={{ textAlign: 'left' }}>
                {item.name && <h5 style={{ margin: 0, color: '#1d3557', fontWeight: 700 }}>{item.name}</h5>}
                {item.role && <small style={{ color: '#6b7280' }}>{item.role}</small>}
              </div>
            )}
          </div>
        )}
        {item.text && (
          <p style={{
            fontStyle: 'italic',
            color: '#457b9d',
            fontSize: '1.05rem',
            lineHeight: 1.7,
            margin: '0 0 12px',
          }}>
            "{item.text}"
          </p>
        )}
        {Number.isFinite(Number(item.rating)) && Number(item.rating) > 0 && (
          <div style={{ color: '#ffc107' }}>
            {[...Array(5)].map((_, i) => (
              <i
                key={i}
                className={`fas fa-star${i >= Math.floor(item.rating || 0) ? (item.rating % 1 !== 0 && i === Math.floor(item.rating) ? '-half-alt' : '') : ''}`}
              ></i>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      id="passers"
      className="passers-slideshow-section"
      // Dark gradient background to match the Brainiacs slideshow aesthetic
      // (per user spec: "since brainiac background is black why not give
      // success story too a background"). Indigo→navy so it harmonizes with
      // the Brainiacs section above without being identical.
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
        color: 'white',
        padding: '70px 0 80px',
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Meet Our Passers slideshow"
    >
      <div className="container">
        <div className="section-header text-center mb-5">
          <h2 style={{ fontFamily: "'Roboto Slab', serif", color: 'white', marginBottom: 8 }}>
            {heading}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.85)', margin: 0 }}>{subheading}</p>
        </div>

        <div
          className="passers-slideshow-viewport"
          style={{
            position: 'relative',
            maxWidth: '760px',
            margin: '0 auto',
            minHeight: '320px',
          }}
        >
          {/* ⭐ ROLLER OVERLAY
              Visible while images preload. The spinner stays until ALL
              slides are loaded (or 15s last-resort safety fires).
              Per user spec: "the entire 19 does not load finish before
              the spinner disappears" — so we wait for every image and
              show live progress (X of 19) so the user knows it's working. */}
          {!isReady && (
            <div
              className="passers-loader-overlay"
              role="status"
              aria-live="polite"
              aria-label={`Loading success stories — ${loadedImages.size} of ${total} ready`}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 10,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                background: 'rgba(255, 255, 255, 0.96)',
                borderRadius: 16,
                minHeight: '320px',
              }}
            >
              <div
                className="passers-roller spinner-border"
                style={{
                  width: 56,
                  height: 56,
                  borderWidth: 5,
                  color: '#0d6efd',
                }}
                role="status"
              >
                <span className="visually-hidden">Loading…</span>
              </div>
              <p style={{
                color: '#1d3557',
                fontWeight: 600,
                fontSize: '1rem',
                margin: 0,
                textAlign: 'center',
              }}>
                Loading success stories…
              </p>
              {/* Live progress counter so the user can see the spinner
                  is genuinely waiting for every image, not stuck. */}
              {total > 1 && (
                <p style={{
                  color: '#0d6efd',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  margin: 0,
                  fontVariantNumeric: 'tabular-nums',
                }}>
                  {loadedImages.size} of {total} ready
                </p>
              )}
              <small style={{ color: '#6b7280' }}>
                Loading all stories first so you get a smooth experience
              </small>
            </div>
          )}

          {/* Reveal the slide + controls only after the roller overlay
              is gone, so the user never sees a blank/broken first slide. */}
          {isReady && (
            <>
              {renderSlide(current, currentIndex)}

              {/* Prev / Next controls */}
              {total > 1 && (
                <>
                  <button
                    type="button"
                    className="passers-nav-btn passers-nav-prev"
                    onClick={goPrev}
                    aria-label="Previous passer"
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '-12px',
                      transform: 'translateY(-50%)',
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: 'white',
                      border: '1px solid #e5e7eb',
                      color: '#1d3557',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 5,
                      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                      transition: 'all 200ms ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = '#1d3557'; e.currentTarget.style.color = 'white'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; e.currentTarget.style.color = '#1d3557'; }}
                  >
                    <i className="fas fa-chevron-left" style={{ fontSize: '1.1rem' }}></i>
                  </button>
                  <button
                    type="button"
                    className="passers-nav-btn passers-nav-next"
                    onClick={goNext}
                    aria-label="Next passer"
                    style={{
                      position: 'absolute',
                      top: '50%',
                      right: '-12px',
                      transform: 'translateY(-50%)',
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: 'white',
                      border: '1px solid #e5e7eb',
                      color: '#1d3557',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 5,
                      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                      transition: 'all 200ms ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = '#1d3557'; e.currentTarget.style.color = 'white'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; e.currentTarget.style.color = '#1d3557'; }}
                  >
                    <i className="fas fa-chevron-right" style={{ fontSize: '1.1rem' }}></i>
                  </button>
                </>
              )}

              {/* Slide indicator dots */}
              {total > 1 && (
                <div
                  className="passers-slide-dots"
                  style={{
                    display: 'flex',
                    gap: '8px',
                    justifyContent: 'center',
                    marginTop: '24px',
                  }}
                >
                  {items.map((item, idx) => (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={() => goTo(idx)}
                      aria-label={`Go to passer ${idx + 1}`}
                      aria-current={idx === currentIndex}
                      style={{
                        width: idx === currentIndex ? 28 : 10,
                        height: 10,
                        borderRadius: 5,
                        background: idx === currentIndex ? '#1d3557' : 'rgba(29, 53, 87, 0.3)',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 300ms ease',
                        padding: 0,
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Slide counter */}
        {isReady && total > 1 && (
          <div style={{
            textAlign: 'center',
            marginTop: '14px',
            fontSize: '0.85rem',
            color: '#6b7280',
          }}>
            {currentIndex + 1} of {total} · Use arrows or hover to pause
          </div>
        )}
      </div>

      <style>{`
        @keyframes passersFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  );
};

export default PassersSlideshow;
export { computeSlideInterval, INTERVAL_IMAGE_ONLY_MS, INTERVAL_TEXT_ONLY_MS, INTERVAL_IMAGE_TEXT_MS };
