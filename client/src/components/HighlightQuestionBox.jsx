import React, { useMemo, useRef, useState } from 'react';

/**
 * HighlightQuestionBox — NGN-style highlight interaction used by
 * TestSession (standalone + case-study sub-questions) and CatSession.
 *
 * ONLY the relevant regions of the stem are highlightable — NOT the whole
 * text. A paragraph/block that contains one of the correctAnswer phrases
 * (e.g. the "ASSESSMENT FINDINGS" / chart section) is marked selectable and
 * shown with a dashed underline; narrative/background text is static and
 * ignores taps and drags. Within a selectable block, both interactions work:
 *   1. Tap any sentence to highlight it (tap again to remove).
 *   2. Press & drag (swipe) across words to highlight an exact phrase.
 *
 * Selection is a CUSTOM pointer-based implementation, NOT native browser
 * selection. Native selection is deliberately disabled (user-select: none):
 * on touch devices, native selection never engages on a swipe (the page just
 * scrolls), which is exactly why dragging appeared "broken" before. Pointer
 * capture keeps the drag alive even when the finger/cursor leaves the box.
 *
 * If no block contains any correct phrase (unexpected data), every sentence
 * falls back to selectable so the question can never become unanswerable.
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

const HighlightQuestionBox = ({ text, value, onChange, correctAnswer, disabled = false }) => {
  // value: array (current format) or string (legacy in-progress restore)
  const selected = useMemo(() => {
    if (Array.isArray(value)) return value.map(norm).filter(Boolean);
    const s = norm(value);
    return s ? [s] : [];
  }, [value]);

  // Normalized correct phrases ('|'-separated string or array)
  const phrases = useMemo(() => {
    const raw = Array.isArray(correctAnswer)
      ? correctAnswer
      : String(correctAnswer || '').split('|');
    return raw.map(norm).filter(Boolean).map((p) => p.toLowerCase());
  }, [correctAnswer]);

  // Stem split into blocks (paragraph/section chunks separated by blank lines)
  const blocks = useMemo(
    () => String(text || '').split(/\n{2,}/).map((part) => splitSegments(part)),
    [text]
  );

  // eligibility[bi][si] = true when that sentence is interactive. A block is
  // selectable as a whole when ANY correct phrase occurs inside it — the
  // correct findings AND their distractor neighbours become tappable, while
  // pure narrative blocks stay static.
  const eligibility = useMemo(() => {
    const anchorBlocks = new Set();
    const anchorMatrix = blocks.map((block) =>
      block.map((seg) => {
        if (seg.type !== 'sentence') return false;
        const t = norm(seg.text).toLowerCase();
        if (!t) return false;
        return phrases.some((p) => t.includes(p) || (p.includes(t) && t.length >= 8));
      })
    );
    anchorMatrix.forEach((row, bi) => {
      if (row.some(Boolean)) anchorBlocks.add(bi);
    });
    // Fallback: no phrase found anywhere → all sentences selectable
    if (anchorBlocks.size === 0) {
      return blocks.map((block) => block.map((seg) => seg.type === 'sentence'));
    }
    return anchorMatrix.map((row, bi) =>
      anchorBlocks.has(bi) ? row.map(() => true) : row
    );
  }, [blocks, phrases]);

  // Token model for SELECTABLE sentences only: flat word list with global
  // indices so a drag can span words, lines and sentences within the
  // selectable regions. rangeMap[bi][si] = { start, end, text } | null
  const { tokens, rangeMap } = useMemo(() => {
    const list = [];
    const map = blocks.map((block, bi) =>
      block.map((seg, si) => {
        if (seg.type !== 'sentence' || !eligibility[bi]?.[si]) return null;
        const words = String(seg.text).split(/\s+/).filter(Boolean);
        if (!words.length) return null;
        const start = list.length;
        words.forEach((w) => list.push({ word: w, sentence: norm(seg.text) }));
        return { start, end: list.length - 1, text: norm(seg.text) };
      })
    );
    return { tokens: list, rangeMap: map };
  }, [blocks, eligibility]);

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
    if (idx == null) return; // pressed on static text — ignore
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
      // TAP → toggle the whole selectable sentence that contains the word
      const sentence = tokens[d.anchor]?.sentence;
      if (!sentence) return;
      emit(
        isSelected(sentence)
          ? selected.filter((s) => s.toLowerCase() !== sentence.toLowerCase())
          : [...selected, sentence]
      );
      return;
    }
    // DRAG → highlight the exact word range.
    // But if the drag spans MULTIPLE sentences, joining all their words into
    // one phrase produces a chip whose text doesn't match any single
    // sentence — so on re-render the chip shows but no sentence gets the
    // "selected" yellow fill, and the visual diverges from the chips panel.
    // Fix: when the drag covers >1 unique sentence, decompose into one chip
    // per covered sentence (tap-style selections). When the drag stays
    // inside ONE sentence, keep the precise-phrase behaviour (lets a user
    // highlight just "weight gain of 1.4 kg" instead of the whole sentence).
    const lo = Math.min(d.anchor, d.current);
    const hi = Math.max(d.anchor, d.current);
    const covered = tokens.slice(lo, hi + 1);
    const uniqueSentences = [];
    const seen = new Set();
    for (const t of covered) {
      const key = (t.sentence || '').toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        uniqueSentences.push(t.sentence);
      }
    }

    if (uniqueSentences.length > 1) {
      // Multi-sentence drag → toggle each covered sentence as its own chip.
      // Sentences already selected stay selected; sentences not yet selected
      // get added. (Treat the drag as "select these sentences" — not "toggle"
      // — because a drag is an additive gesture, not a tap.)
      const existing = new Set(selected.map((s) => s.toLowerCase()));
      const merged = [...selected];
      for (const sent of uniqueSentences) {
        if (!existing.has(sent.toLowerCase())) merged.push(sent);
      }
      emit(merged);
      return;
    }

    // Single-sentence drag → emit the exact dragged phrase as one chip.
    const phrase = covered.map((t) => t.word).join(' ');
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
        <strong>How to highlight:</strong> tap a dashed sentence to highlight it, or press &amp; drag
        across words inside the dashed sections for an exact phrase. Plain text is not selectable.
        Tap a highlight or a chip below to remove it.
      </p>
      <div
        ref={boxRef}
        className="hl-text-box hl-phrase-box"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => commitDrag(true)}
        onPointerCancel={() => commitDrag(false)}
      >
        {blocks.map((block, bi) => (
          <React.Fragment key={bi}>
            {bi > 0 && <span style={{ whiteSpace: 'pre-wrap' }}>{'\n\n'}</span>}
            {block.map((seg, si) => {
              if (seg.type === 'gap') {
                return <span key={si} style={{ whiteSpace: 'pre-wrap' }}>{seg.text}</span>;
              }
              const range = rangeMap[bi]?.[si];
              if (!range) {
                // Static (non-highlightable) narrative text
                return (
                  <span key={si} className="hl-sentence-static" style={{ whiteSpace: 'pre-wrap' }}>
                    {seg.text}
                  </span>
                );
              }
              const sentenceSel = isSelected(range.text);
              // Also flag individual words that belong to a selected phrase
              // (covers the single-sentence drag case where the chip is a
              // sub-phrase of the sentence, not the whole sentence). Without
              // this, the chip would appear below but no word inside the
              // sentence would render as highlighted — visual divergence.
              const sentenceText = norm(range.text).toLowerCase();
              const selectedPhrasesInSentence = selected
                .map((s) => norm(s))
                .filter((s) => s && s !== norm(range.text) && sentenceText.includes(s.toLowerCase()));
              // Pre-compute which word-index ranges inside this sentence are
              // covered by a selected sub-phrase. Each entry = [startWordIdx, endWordIdx]
              // in local (per-sentence) word coordinates.
              const coveredWordRanges = [];
              for (const phrase of selectedPhrasesInSentence) {
                const phraseWords = phrase.split(/\s+/).filter(Boolean);
                const sentenceWords = tokens
                  .slice(range.start, range.end + 1)
                  .map((t) => t.word);
                for (let i = 0; i + phraseWords.length <= sentenceWords.length; i++) {
                  const matches = phraseWords.every(
                    (w, j) => w.toLowerCase() === sentenceWords[i + j].toLowerCase()
                  );
                  if (matches) {
                    coveredWordRanges.push([i, i + phraseWords.length - 1]);
                  }
                }
              }
              const isWordCovered = (localIdx) =>
                coveredWordRanges.some(([a, b]) => localIdx >= a && localIdx <= b);

              return (
                <span
                  key={si}
                  className={`hl-sentence hl-sentence-selectable${sentenceSel ? ' hl-sentence-selected' : ''}`}
                >
                  {tokens.slice(range.start, range.end + 1).map((t, wi) => {
                    const gi = range.start + wi;
                    const inDrag = dragRange && gi >= dragRange[0] && gi <= dragRange[1];
                    const inSelectedPhrase = !sentenceSel && isWordCovered(wi);
                    return (
                      <React.Fragment key={gi}>
                        {wi > 0 && ' '}
                        <span
                          data-widx={gi}
                          className={`hl-word${inDrag ? ' hl-word-drag' : ''}${inSelectedPhrase ? ' hl-word-selected' : ''}`}
                        >
                          {t.word}
                        </span>
                      </React.Fragment>
                    );
                  })}
                </span>
              );
            })}
          </React.Fragment>
        ))}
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
