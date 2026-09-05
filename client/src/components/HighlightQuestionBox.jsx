import React, { useMemo, useRef, useState } from 'react';

/**
 * HighlightQuestionBox — NGN-style highlight interaction used by
 * TestSession (standalone + case-study sub-questions) and CatSession.
 *
 * Two ways to select (both always available, mobile & desktop):
 *   1. Tap any sentence to highlight the whole sentence (tap again to remove).
 *   2. Press & drag (swipe) across any words — across lines, sentences or
 *      paragraphs — to highlight an exact custom phrase.
 *
 * Selection is a CUSTOM pointer-based implementation, NOT native browser
 * selection. Native selection is deliberately disabled (user-select: none):
 * on touch devices, native selection never engages on a swipe (the page just
 * scrolls), which is exactly why dragging appeared "broken" before. Pointer
 * capture keeps the drag alive even when the finger/cursor leaves the box.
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
// `\.(?=\d)` keeps decimal numbers ("38.4°C", "5.1-cm") inside one sentence,
// and the tempered terminator `((?!\.\d)[.!?…])+` refuses to treat a dot
// followed by a digit as a sentence end (so "38.9" never splits into "38."+"9").
const splitSegments = (text) => {
  const out = [];
  const raw = String(text || '');
  // 1) sentence ending with terminator(s)  2) newline run
  // 3) unterminated sentence running to a newline / end of text
  const re = /(?:[^.!?\n]|\.(?=\d))+((?!\.\d)[.!?…])+["')\]]*|\n+|(?:[^.!?\n]|\.(?=\d))+(?=\n|$)/g;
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

// Movement (px) before a press becomes a drag instead of a tap
const DRAG_THRESHOLD = 6;

const HighlightQuestionBox = ({ text, value, onChange, disabled = false }) => {
  // value: array (current format) or string (legacy in-progress restore)
  const selected = useMemo(() => {
    if (Array.isArray(value)) return value.map(norm).filter(Boolean);
    const s = norm(value);
    return s ? [s] : [];
  }, [value]);

  const segments = useMemo(() => splitSegments(text), [text]);

  // Flat word-token model: every word in the box gets a global index, so a
  // drag can span words, lines, sentences and paragraphs seamlessly.
  // sentenceWordRanges[sentIdx] = [firstTokenIdx, lastTokenIdx] | null
  const { tokens, sentenceWordRanges } = useMemo(() => {
    const list = [];
    const ranges = [];
    segments.forEach((seg) => {
      if (seg.type !== 'sentence') { ranges.push(null); return; }
      const words = String(seg.text).split(/\s+/).filter(Boolean);
      if (!words.length) { ranges.push(null); return; }
      const start = list.length;
      words.forEach((w) => list.push({ word: w, sentIdx: ranges.length }));
      ranges.push([start, list.length - 1]);
    });
    return { tokens: list, sentenceWordRanges: ranges };
  }, [segments]);

  // drag: { anchor, current, moved } | null (idle)
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const boxRef = useRef(null);

  const emit = (next) => {
    if (disabled) return;
    const clean = next.map(norm).filter(Boolean);
    // de-duplicate, keep order
    const seen = new Set();
    const out = clean.filter((s) => (seen.has(s.toLowerCase()) ? false : (seen.add(s.toLowerCase()), true)));
    onChange(out.length ? out : undefined);
  };

  const isSelected = (phrase) => selected.some((s) => s.toLowerCase() === norm(phrase).toLowerCase());

  const removePhrase = (phrase) => {
    if (disabled) return;
    emit(selected.filter((s) => s.toLowerCase() !== norm(phrase).toLowerCase()));
  };

  // Real element under the pointer. On touch, pointer events are implicitly
  // captured to the element that received pointerdown, so e.target stays
  // fixed for the whole gesture — elementFromPoint is the reliable way to
  // know which word the finger is currently over.
  const tokenFromPoint = (clientX, clientY) => {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el || !el.closest) return null;
    const span = el.closest('[data-widx]');
    if (!span || !boxRef.current || !boxRef.current.contains(span)) return null;
    const idx = parseInt(span.getAttribute('data-widx'), 10);
    return Number.isFinite(idx) ? idx : null;
  };

  const handlePointerDown = (e) => {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const idx = tokenFromPoint(e.clientX, e.clientY);
    if (idx == null) return;
    // Keep receiving move/up events even if the pointer leaves the box.
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    dragRef.current = { anchor: idx, current: idx, startX: e.clientX, startY: e.clientY, moved: false };
    setDrag({ anchor: idx, current: idx, moved: false });
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) <= DRAG_THRESHOLD) return;
    const idx = tokenFromPoint(e.clientX, e.clientY);
    const current = idx != null ? idx : d.current;
    dragRef.current = { ...d, current, moved: true };
    setDrag({ anchor: d.anchor, current, moved: true });
  };

  const commitDrag = (commit) => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d || !commit || disabled) return;
    if (!d.moved) {
      // TAP → toggle the whole sentence that contains the tapped word
      const sentIdx = tokens[d.anchor]?.sentIdx;
      const sentence = norm(segments[sentIdx]?.text || '');
      if (!sentence) return;
      emit(
        isSelected(sentence)
          ? selected.filter((s) => s.toLowerCase() !== sentence.toLowerCase())
          : [...selected, sentence]
      );
      return;
    }
    // DRAG → highlight the exact word range as one phrase
    const lo = Math.min(d.anchor, d.current);
    const hi = Math.max(d.anchor, d.current);
    const phrase = tokens.slice(lo, hi + 1).map((t) => t.word).join(' ');
    if (!phrase || isSelected(phrase)) return;
    emit([...selected, phrase]);
  };

  const dragRange = drag && drag.moved
    ? [Math.min(drag.anchor, drag.current), Math.max(drag.anchor, drag.current)]
    : null;

  return (
    <div className="highlight-container">
      <p className="text-muted mb-2">
        <i className="fas fa-highlighter me-2"></i>
        <strong>How to highlight:</strong> tap a sentence to highlight it, or press &amp; drag across exact
        words (every word can be highlighted). Tap a highlight or a chip below to remove it.
      </p>
      <div
        ref={boxRef}
        className="hl-text-box hl-phrase-box"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => commitDrag(true)}
        onPointerCancel={() => commitDrag(false)}
      >
        {segments.map((seg, segIdx) => {
          if (seg.type === 'gap') {
            return <span key={segIdx} style={{ whiteSpace: 'pre-wrap' }}>{seg.text}</span>;
          }
          const range = sentenceWordRanges[segIdx];
          if (!range) {
            return <span key={segIdx} style={{ whiteSpace: 'pre-wrap' }}>{seg.text}</span>;
          }
          const sentenceSel = isSelected(seg.text);
          return (
            <span
              key={segIdx}
              className={`hl-sentence${sentenceSel ? ' hl-sentence-selected' : ''}`}
            >
              {tokens.slice(range[0], range[1] + 1).map((t, wi) => {
                const gi = range[0] + wi;
                const inDrag = dragRange && gi >= dragRange[0] && gi <= dragRange[1];
                return (
                  <React.Fragment key={gi}>
                    {wi > 0 && ' '}
                    <span data-widx={gi} className={`hl-word${inDrag ? ' hl-word-drag' : ''}`}>
                      {t.word}
                    </span>
                  </React.Fragment>
                );
              })}
            </span>
          );
        })}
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
