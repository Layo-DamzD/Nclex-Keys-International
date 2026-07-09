/**
 * ProctoringViolationBanner — sticky top banner shown during a proctored test.
 *
 * Shows:
 *   - Current warning level (1, 2, or 3 = auto-submit fired)
 *   - Last violation message
 *   - Live recording indicator + duration
 *   - Snapshot count
 *
 * Color escalates: yellow (1) → orange (2) → red (3 = auto-submit fired)
 */

import React from 'react';

export default function ProctoringViolationBanner({ proctor }) {
  if (!proctor?.active) return null;

  const level = proctor.warningLevel;
  const lastViolation = proctor.violations[proctor.violations.length - 1];

  // No banner if no violations yet — just show the recording indicator
  if (level === 0) {
    return (
      <div style={{
        position: 'sticky', top: 0, zIndex: 1000,
        background: '#0f172a', color: '#fff',
        padding: '8px 16px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', fontSize: '0.8rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            width: '8px', height: '8px', borderRadius: '50%',
            background: '#dc2626', display: 'inline-block',
            animation: 'pulse 1.5s ease-in-out infinite'
          }} />
          <span style={{ fontWeight: 600 }}>REC</span>
          <span style={{ color: '#94a3b8' }}>
            {formatDuration(proctor.recordingDuration)}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: '#94a3b8' }}>
          <span><i className="fas fa-camera" /> {proctor.snapshotCount} snapshots</span>
          <span><i className="fas fa-shield-alt" /> Proctoring active</span>
        </div>
        <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }`}</style>
      </div>
    );
  }

  const colors = {
    1: { bg: '#fef3c7', border: '#f59e0b', text: '#92400e', icon: 'exclamation-triangle' },
    2: { bg: '#fed7aa', border: '#ea580c', text: '#7c2d12', icon: 'exclamation-circle' },
    3: { bg: '#fee2e2', border: '#dc2626', text: '#991b1b', icon: 'times-circle' }
  };
  const c = colors[level] || colors[1];

  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 1000,
      background: c.bg, color: c.text,
      borderBottom: `2px solid ${c.border}`,
      padding: '10px 16px', display: 'flex', alignItems: 'center',
      gap: '12px', fontSize: '0.85rem', fontWeight: 600
    }}>
      <i className={`fas fa-${c.icon}`} style={{ fontSize: '18px' }} />

      <div style={{ flex: 1 }}>
        {level < 3 ? (
          <>
            <strong>Warning {level} of 3:</strong>{' '}
            {lastViolation?.message || 'Proctoring violation detected'}
            {level === 2 && (
              <span style={{ marginLeft: '8px', color: c.text, opacity: 0.8 }}>
                — One more violation will auto-submit your test
              </span>
            )}
          </>
        ) : (
          <>
            <strong>Auto-submitting test…</strong>{' '}
            {lastViolation?.message || 'Maximum violations reached'}
          </>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.75rem', opacity: 0.85 }}>
        <span><i className="fas fa-camera" /> {proctor.snapshotCount}</span>
        <span><i className="fas fa-clock" /> {formatDuration(proctor.recordingDuration)}</span>
      </div>
    </div>
  );
}

function formatDuration(seconds) {
  if (!seconds || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
