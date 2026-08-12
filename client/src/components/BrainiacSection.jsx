import React from 'react';
import { resolveMediaCandidates } from '../utils/imageUpload';
import { optimizeMediaUrl, PRESETS as CLOUDINARY_PRESETS } from '../utils/cloudinary';

const DEFAULT_BRAINIAC = {
  header: {
    title: 'Meet Our Brainiacs',
    subtitle: 'Meet the tutors guiding your NCLEX success.',
  },
  // No hardcoded dummy tutors — real tutors come from the saved DB config
  // served by the API. While loading, the page shows a spinner instead.
  tutors: [],
};

// Use shared utility for consistent image URL resolution
const resolveImageCandidates = (rawUrl) => resolveMediaCandidates(rawUrl);

// Cloudinary optimization preset for the tutor grid cards. Card display
// width is up to 260px (rectangular) or 120px (circle) — we request a
// 2x retina width of 520, face-anchored crop, auto format/quality.
// Non-Cloudinary URLs pass through optimizeMediaUrl unchanged.
const TUTOR_CARD_PRESET = CLOUDINARY_PRESETS.tutorCard;

// Resolve raw URL → candidates → optimized Cloudinary URLs.
// Both the preload list and the <img src> use this so the URLs match
// (cache hit on first render).
const resolveOptimizedCandidates = (rawUrl) =>
  resolveImageCandidates(rawUrl).map((url) => optimizeMediaUrl(url, TUTOR_CARD_PRESET));

const firstOptimizedUrl = (rawUrl) => resolveOptimizedCandidates(rawUrl)[0] || '';

const BrainiacSection = ({
  content = {},
  className = '',
  onSelectHeader,
  selectedHeader = false,
  onSelectTutor,
  selectedTutorIndex = -1,
  editorMode = false,
}) => {
  const header = { ...DEFAULT_BRAINIAC.header, ...(content.header || {}) };
  const tutors = Array.isArray(content.tutors) && content.tutors.length ? content.tutors : DEFAULT_BRAINIAC.tutors;

  const handleImageFallback = (event) => {
    const target = event.currentTarget;
    const raw = target.getAttribute('data-raw-src') || '';
    const currentIndex = Number(target.getAttribute('data-fallback-index') || '0');
    // Use the OPTIMIZED candidate list so fallbacks also benefit from
    // Cloudinary transformations (f_auto, q_auto, w_…).
    const candidates = resolveOptimizedCandidates(raw);
    if (currentIndex + 1 >= candidates.length) {
      const fallbackName = encodeURIComponent(target.getAttribute('data-fallback-name') || 'Tutor');
      target.src = `https://ui-avatars.com/api/?name=${fallbackName}&background=E2E8F0&color=1E293B&size=256&rounded=true`;
      target.onerror = null;
      return;
    }
    target.setAttribute('data-fallback-index', String(currentIndex + 1));
    target.src = candidates[currentIndex + 1];
  };

  return (
    <div className={className}>
      <div
        className={`brainiac-editor-selectable ${editorMode && selectedHeader ? 'selected' : ''}`}
        onClick={editorMode ? onSelectHeader : undefined}
      >
        <h1 className="brainiac-section-title text-center mb-3">{header.title}</h1>
        <p className="brainiac-section-subtitle text-center mb-5">{header.subtitle}</p>
      </div>

      <div className="row g-4">
        {tutors.map((tutor, index) => (
          <div className="col-12 col-md-6 col-lg-4 mb-3" key={tutor.id || index}>
            <div
              className={`card brainiac-tutor-card brainiac-editor-selectable ${editorMode && selectedTutorIndex === index ? 'selected' : ''}`}
              onClick={editorMode ? () => onSelectTutor?.(index) : undefined}
            >
              <div className="card-body text-center">
                {tutor.imageUrl ? (
                  <img
                    src={firstOptimizedUrl(tutor.imageUrl) || ''}
                    alt={tutor.name}
                    data-raw-src={tutor.imageUrl || ''}
                    data-fallback-name={tutor.name || 'Tutor'}
                    data-fallback-index="0"
                    onError={handleImageFallback}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    className="brainiac-tutor-img"
                    style={{
                      width: '100%',
                      maxWidth: tutor.imageDisplayMode === 'circle' ? 120 : 260,
                      height: tutor.imageDisplayMode === 'circle' ? 120 : 'auto',
                      borderRadius: tutor.imageDisplayMode === 'circle' ? '50%' : 12,
                      objectFit: 'cover',
                      marginBottom: 16
                    }}
                  />
                ) : (
                  <i className={`fas ${tutor.iconClass || 'fa-user'} fa-4x mb-3 ${tutor.colorClass || 'text-primary'}`}></i>
                )}
                <h5 className="brainiac-tutor-name">{tutor.name}</h5>
                <p className="brainiac-tutor-role text-muted">{tutor.role}</p>
                <p className="brainiac-tutor-bio">{tutor.bio}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BrainiacSection;
export { DEFAULT_BRAINIAC };
