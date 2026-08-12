import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { optimizeMediaUrl, PRESETS as CLOUDINARY_PRESETS } from '../utils/cloudinary';

// Cloudinary optimization presets for the two image roles in this component:
// - AVATAR: small 60px circular profile pic in the standard testimonial card
// - WIDE:   full-width success-story image in imageOnly / imageWithCaption slides
// Non-Cloudinary URLs pass through optimizeMediaUrl unchanged.
const AVATAR_PRESET = CLOUDINARY_PRESETS.avatar;
const WIDE_PRESET = CLOUDINARY_PRESETS.storyWide;

const Testimonials = ({ content = {} }) => {
  const [loadedImages, setLoadedImages] = useState(new Set());
  const [currentSlide, setCurrentSlide] = useState(0);
  const carouselRef = useRef(null);

  const parseMaybeJson = (value) => {
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  };

  const normalizeItems = (value) => {
    const parsed = parseMaybeJson(value);
    if (Array.isArray(parsed)) return parsed.filter(Boolean);
    if (parsed && typeof parsed === 'object') return Object.values(parsed).filter(Boolean);
    return [];
  };

  const testimonials = normalizeItems(
    content?.items ??
    content?.stories ??
    content?.testimonials ??
    (Array.isArray(content) ? content : null)
  );
  
  if (testimonials.length === 0) {
    return null;
  }
  
  const heading = content.heading || 'Success Stories';
  const subheading = content.subheading || 'Hear from our graduates who passed NCLEX';

  const resolveMediaCandidates = (rawUrl) => {
    const original = String(rawUrl || '').trim();
    if (!original) return [];

    const normalized = original.replace(/\\/g, '/');
    const apiBase = String(axios.defaults.baseURL || import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
    const origin = window.location.origin.replace(/\/+$/, '');
    const candidates = [];

    const pushUnique = (value) => {
      const next = String(value || '').trim();
      if (!next) return;
      if (!candidates.includes(next)) candidates.push(next);
    };

    if (/^data:/i.test(normalized)) {
      pushUnique(normalized);
      return candidates;
    }

    if (/^https?:\/\//i.test(normalized)) {
      pushUnique(normalized);
      try {
        const parsed = new URL(normalized);
        if (parsed.pathname.includes('/api/uploads/')) {
          pushUnique(`${origin}${parsed.pathname}`);
          pushUnique(`${apiBase}${parsed.pathname}`);
        }
      } catch {
        // ignore parse failures
      }
    } else if (normalized.startsWith('//')) {
      pushUnique(`${window.location.protocol}${normalized}`);
    } else if (normalized.startsWith('/')) {
      pushUnique(`${origin}${normalized}`);
      pushUnique(`${apiBase}${normalized}`);
      pushUnique(normalized);
    } else {
      pushUnique(`${origin}/${normalized}`);
      pushUnique(`${apiBase}/${normalized}`);
      pushUnique(normalized);
    }

    const uploadMatch = normalized.match(/(?:^|\/)api\/uploads\/([^/?#]+)/i) || normalized.match(/(?:^|\/)uploads\/([^/?#]+)/i);
    if (uploadMatch?.[1]) {
      const fileName = uploadMatch[1];
      pushUnique(`${origin}/api/uploads/${fileName}`);
      pushUnique(`${apiBase}/api/uploads/${fileName}`);
    }

    return candidates;
  };

  const firstMediaUrl = (rawUrl, preset) => {
    // Resolve to the first candidate URL, then apply Cloudinary optimization
    // (f_auto / q_auto / w_<n> / c_fill / g_face) if the URL is a Cloudinary
    // delivery URL. Non-Cloudinary URLs are returned unchanged.
    const first = resolveMediaCandidates(rawUrl)[0] || '';
    if (!first) return '';
    return preset ? optimizeMediaUrl(first, preset) : first;
  };

  const handleImageFallback = (event, preset) => {
    const target = event.currentTarget;
    const raw = target.getAttribute('data-raw-src') || '';
    const index = Number(target.getAttribute('data-fallback-index') || '0');
    // OPTIMIZED candidates — fallbacks also benefit from Cloudinary transforms.
    const candidates = resolveMediaCandidates(raw).map((url) =>
      preset ? optimizeMediaUrl(url, preset) : url
    );
    if (index + 1 >= candidates.length) return;
    target.setAttribute('data-fallback-index', String(index + 1));
    target.src = candidates[index + 1];
  };

  const handleImageLoad = (index) => {
    setLoadedImages(prev => new Set([...prev, index]));
  };

  // Preload images with timeout fallback so carousel doesn't hang
  useEffect(() => {
    if (testimonials.length <= 1) return;
    
    // Check if any testimonials have images; if not, start immediately
    const hasAnyImages = testimonials.some((t) => t.imageUrl || t.avatar);
    const timeout = hasAnyImages ? setTimeout(() => {
      // Force mark all as loaded after 3 seconds
      testimonials.forEach((_, index) => handleImageLoad(index));
    }, 3000) : null;

    testimonials.forEach((testimonial, index) => {
      const imgUrl = testimonial.imageUrl || testimonial.avatar;
      if (imgUrl) {
        // Decide which preset to use for preloading based on display mode.
        // imageOnly / imageWithCaption → wide; everything else → avatar.
        const mode = testimonial.imageDisplayMode || (testimonial.imageOnly ? 'imageOnly' : 'standard');
        const preset = (mode === 'imageOnly' || mode === 'imageWithCaption') ? WIDE_PRESET : AVATAR_PRESET;
        const img = new window.Image();
        img.onload = () => handleImageLoad(index);
        img.onerror = () => handleImageLoad(index);
        img.src = firstMediaUrl(imgUrl, preset);
      } else {
        handleImageLoad(index);
      }
    });

    return () => clearTimeout(timeout);
  }, [testimonials]);

  // Auto-slide only after all images are loaded
  useEffect(() => {
    if (testimonials.length <= 1) return;
    if (loadedImages.size < testimonials.length) return;

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % testimonials.length);
    }, 5000); // Increased from 3000 to 5000ms

    return () => clearInterval(interval);
  }, [testimonials.length, loadedImages.size]);

  // Update Bootstrap carousel when slide changes
  useEffect(() => {
    if (carouselRef.current && window.bootstrap?.Carousel) {
      try {
        const carousel = new window.bootstrap.Carousel(carouselRef.current, {
          interval: 5000,
          ride: 'carousel'
        });
      } catch (err) {
        console.warn('[Testimonials] Bootstrap carousel init failed:', err);
      }
    }
  }, [loadedImages.size]);

  const renderTestimonialCard = (testimonial, index) => {
    const displayMode = testimonial.imageDisplayMode || (testimonial.imageOnly ? 'imageOnly' : 'standard');

    if ((displayMode === 'imageOnly' || displayMode === 'imageWithCaption') && (testimonial.imageUrl || testimonial.avatar)) {
      return (
        <div
          className="testimonial-card testimonial-card-image-only"
          style={{
            background: 'white',
            padding: '0',
            borderRadius: '0',
            boxShadow: '0 5px 20px rgba(0,0,0,0.05)',
            textAlign: 'center',
          }}
        >
          <img
            src={firstMediaUrl(testimonial.imageUrl || testimonial.avatar, WIDE_PRESET)}
            data-raw-src={testimonial.imageUrl || testimonial.avatar || ''}
            data-fallback-index="0"
            onError={(e) => handleImageFallback(e, WIDE_PRESET)}
            alt={testimonial.name || 'Success story'}
            loading={index === 0 ? 'eager' : 'lazy'}
            style={{
              width: '100%',
              maxHeight: '620px',
              objectFit: 'contain',
              objectPosition: 'center',
              backgroundColor: '#ffffff',
              borderRadius: '0',
              display: 'block'
            }}
          />
          {displayMode === 'imageWithCaption' ? (
            <div style={{ padding: '16px 20px', textAlign: 'left' }}>
              {testimonial.name ? <h5 style={{ marginBottom: 4 }}>{testimonial.name}</h5> : null}
              {testimonial.role ? <small style={{ color: '#6b7280', display: 'block', marginBottom: 8 }}>{testimonial.role}</small> : null}
              {testimonial.text ? <p style={{ margin: 0, color: '#457b9d' }}>{testimonial.text}</p> : null}
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div
        className="testimonial-card"
        style={{
          background: 'white',
          padding: '30px',
          borderRadius: '20px',
          boxShadow: '0 5px 20px rgba(0,0,0,0.05)',
          textAlign: 'center',
        }}
      >
        {(testimonial.avatar || testimonial.imageUrl || testimonial.name || testimonial.role) && (
          <div className="testimonial-header d-flex align-items-center justify-content-center mb-4">
            {(testimonial.avatar || testimonial.imageUrl) && (
              <img
                src={firstMediaUrl(testimonial.avatar || testimonial.imageUrl, AVATAR_PRESET)}
                data-raw-src={testimonial.avatar || testimonial.imageUrl || ''}
                data-fallback-index="0"
                onError={(e) => handleImageFallback(e, AVATAR_PRESET)}
                alt={testimonial.name || 'Success story'}
                loading={index === 0 ? 'eager' : 'lazy'}
                style={{ width: '60px', height: '60px', borderRadius: '50%', marginRight: '15px', objectFit: 'cover' }}
              />
            )}
            {(testimonial.name || testimonial.role) && (
              <div>
                {testimonial.name ? <h5>{testimonial.name}</h5> : null}
                {testimonial.role ? <small>{testimonial.role}</small> : null}
              </div>
            )}
          </div>
        )}
        {testimonial.text ? (
          <p className="testimonial-text" style={{ fontStyle: 'italic', color: '#457b9d' }}>
            "{testimonial.text}"
          </p>
        ) : null}
        {Number.isFinite(Number(testimonial.rating)) && Number(testimonial.rating) > 0 ? (
          <div className="rating mt-3" style={{ color: '#ffc107' }}>
            {[...Array(5)].map((_, i) => (
              <i
                key={i}
                className={`fas fa-star${
                  i >= Math.floor(testimonial.rating || 0)
                    ? testimonial.rating % 1 !== 0 && i === Math.floor(testimonial.rating)
                      ? '-half-alt'
                      : ''
                    : ''
                }`}
              ></i>
            ))}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <section
      id="success"
      className="success-section"
      style={{ background: 'linear-gradient(to bottom, white 0%, #f0f4ff 100%)', padding: '80px 0' }}
    >
      <div className="container">
        <div className="section-header text-center mb-5">
          <h2 style={{ fontFamily: "'Roboto Slab', serif", color: '#1d3557' }}>{heading}</h2>
          <p style={{ color: '#457b9d' }}>{subheading}</p>
        </div>
        <div id="testimonialCarousel" ref={carouselRef} className="carousel slide" data-bs-ride="carousel" data-bs-interval="5000" data-bs-pause="hover">
          <div className="carousel-inner">
            {testimonials.map((testimonial, index) => (
              <div key={testimonial.id || index} className={`carousel-item ${index === 0 ? 'active' : ''}`}>
                <div className="row justify-content-center">
                  <div className="col-md-8">{renderTestimonialCard(testimonial, index)}</div>
                </div>
              </div>
            ))}
          </div>
          {testimonials.length > 1 && (
            <>
              <button className="carousel-control-prev" type="button" data-bs-target="#testimonialCarousel" data-bs-slide="prev">
                <span className="carousel-control-prev-icon" aria-hidden="true"></span>
                <span className="visually-hidden">Previous</span>
              </button>
              <button className="carousel-control-next" type="button" data-bs-target="#testimonialCarousel" data-bs-slide="next">
                <span className="carousel-control-next-icon" aria-hidden="true"></span>
                <span className="visually-hidden">Next</span>
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
