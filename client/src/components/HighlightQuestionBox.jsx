import React, { useMemo } from 'react';

/**
 * HighlightQuestionBox — NGN-style highlight interaction used by
 * TestSession (standalone + case-study sub-questions) and CatSession.
 *
 * Two ways to select (both always available):
 *   1. Tap any sentence to highlight it (tap again to remove) — best on mobile.
 *   2. Press & drag (or long-press + selection handles) across exact words to
 *      highlight a custom phrase — desktop & precise mobile selection.
 *
 * The answer is an ARRAY of selected phrase strings. Grading (server) does
 * normalized one-to-one containment matching against correctAnswer's
 * '|'-separated phrases, so slightly over-selecting (e.g. grabbing the whole
 * sentence that contains a correct phrase) still scores.
 */

// Collapse whitespace for comparison/storage
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// Split text into tappable sentence-ish segments, preserving newlines and
// section headers. Each segment: { type: 'gap'|'sentence', text }
// NOTE: `\\.(?=\\d)` keeps decimal numbers ("38.4°C", "5.1-cm") inside one
// sentence instead of splitting mid-number.
const splitSegments = (text) => {
  const out = [];
  const raw = String(text || '');
  // 1) sentence ending with terminator(s)  2) newline run
  // 3) unterminated sentence running to a newline / end of text
  // `\.(?=\d)` keeps decimal numbers ("38.4°C", "5.1-cm") inside one sentence.
  const re = /(?:[^.!?\n]|\.(?=\d))+[.!?…]+["')\]]*|\n+|(?:[^.!?\n]|\.(?=\d))+(?=\n|$)/g;
  let last = 0;
  let m;
  while ((m = re.exec(raw)) !== null) {
    if (m.index > last) out.push({ type: 'gap', text: raw.slice(last, m.index) });
    const seg = m[0];
    if (/^\n+$/.test(seg)) {
      out.push({ type: 'gap', text: seg });
    } else if (seg.trim()) {
      out.push({ type: 'sentence', text: seg });
    } else {
      out.push({ type: 'gap', text: seg });
    }
    last = m.index + seg.length;
    if (re.lastIndex === m.index) re.lastIndex++; // zero-length safety
  }
  if (last < raw.length) out.push({ type: 'gap', text: raw.slice(last) });
  return out;
};

const HighlightQuestionBox = ({ text, value, onChange, disabled = false }) => {
  // value: array (current format) or string (legacy in-progress restore)
  const selected = useMemo(() => {
    if (Array.isArray(value)) return value.map(norm).filter(Boolean);
    const s = norm(value);
    return s ? [s] : [];
  }, [value]);

  const segments = useMemo(() => splitSegments(text), [text]);

  const emit = (next) => {
    if (disabled) return;
    const clean = next.map(norm).filter(Boolean);
    // de-duplicate, keep order
    const seen = new Set();
    const out = clean.filter((s) => (seen.has(s.toLowerCase()) ? false : (seen.add(s.toLowerCase()), true)));
    onChange(out.length ? out : undefined);
  };

  const isSelected = (phrase) => selected.some((s) => s.toLowerCase() === norm(phrase).toLowerCase());

  const toggleSentence = (sentence) => {
    if (disabled) return;
    // After a drag-selection the browser keeps the range; a click on it should
    // NOT toggle the sentence (the mouseup handler already stored the phrase).
    const sel = window.getSelection ? window.getSelection() : null;
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed && String(sel.toString()).trim()) return;
    emit(
      isSelected(sentence)
        ? selected.filter((s) => s.toLowerCase() !== norm(sentence).toLowerCase())
        : [...selected, sentence]
    );
  };

  const captureSelection = () => {
    if (disabled) return;
    const sel = window.getSelection ? window.getSelection() : null;
    if (!sel || sel.rangeCount === 0) return;
    const picked = norm(sel.toString());
    if (!picked || picked.length < 2) return;
    if (isSelected(picked)) return;
    emit([...selected, picked]);
    try { sel.removeAllRanges(); } catch { /* ignore */ }
  };

  const removePhrase = (phrase) => {
    if (disabled) return;
    emit(selected.filter((s) => s.toLowerCase() !== norm(phrase).toLowerCase()));
  };

  return (
    <div className="highlight-container">
      <p className="text-muted mb-2">
        <i className="fas fa-highlighter me-2"></i>
        <strong>How to highlight:</strong> tap any sentence to highlight it, or press &amp; drag across exact words. Tap a highlight to remove it.
      </p>
      <div
        className="hl-text-box hl-phrase-box"
        onMouseUp={captureSelection}
        onTouchEnd={captureSelection}
      >
        {segments.map((seg, idx) =>
          seg.type === 'gap' ? (
            <span key={idx} style={{ whiteSpace: 'pre-wrap' }}>{seg.text}</span>
          ) : (
            <span
              key={idx}
              className={`hl-sentence${isSelected(seg.text) ? ' hl-sentence-selected' : ''}`}
              onClick={() => toggleSentence(seg.text)}
            >
              {seg.text}
            </span>
          )
        )}
      </div>

      <div className="hl-selected-panel mt-3">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>
            Highlighted ({selected.length})
          </span>
          {selected.length > 0 && !disabled && (
            <button
              type="button"
              className="btn btn-sm btn-link p-0"
              style={{ fontSize: '0.8rem', textDecoration: 'none' }}
              onClick={() => emit([])}
            >
              Clear all
            </button>
          )}
        </div>
        {selected.length === 0 ? (
          <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Nothing highlighted yet.</span>
        ) : (
          <div className="hl-chip-list">
            {selected.map((s, i) => (
              <span key={i} className="hl-chip" onClick={() => removePhrase(s)} title="Tap to remove">
                <i className="fas fa-highlighter me-1" style={{ opacity: 0.7 }}></i>
                {s}
                <i className="fas fa-times ms-2" style={{ opacity: 0.6 }}></i>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HighlightQuestionBox;
