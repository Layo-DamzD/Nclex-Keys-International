import React from 'react';

/**
 * RationaleContent — renders rationale text exactly as stored.
 * No markdown parsing, no formatting, no alignment.
 * Just plain text with line breaks preserved.
 *
 * Props:
 *   text       – the rationale string
 *   style      – optional style object for the wrapper
 *   className  – optional className for the wrapper
 */
const RationaleContent = ({ text, style, className }) => {
  if (!text) return null;

  return (
    <div className={className} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', ...style }}>
      {text}
    </div>
  );
};

export default RationaleContent;
