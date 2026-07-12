/**
 * ProctoringReviewPanel — admin-facing review of proctoring data for a single
 * TestResult. Shows:
 *   - Summary card (face verified, snapshot count, recording duration, auto-submitted flag)
 *   - Violations log table
 *   - Snapshot gallery (thumbnails → click to view full-size in modal)
 *   - Screen recording video player (if recordingUrl exists)
 *
 * Usage:
 *   <ProctoringReviewPanel testResult={testResult} />
 *
 * Where testResult.proctoring = { snapshots, violations, recordingUrl, ... }
 */

import React, { useState, useMemo } from 'react';
import axios from 'axios';

export default function ProctoringReviewPanel({ testResult, onUpdate }) {
  const [selectedSnapshot, setSelectedSnapshot] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState('');
  const [deleteMsg, setDeleteMsg] = useState('');
  const proctoring = testResult?.proctoring;
  const resultId = testResult?._id;

  if (!proctoring || (typeof proctoring === 'object' && Object.keys(proctoring).length === 0)) {
    return (
      <div style={{
        padding: '16px', background: '#f8fafc', borderRadius: '8px',
        border: '1px solid #e2e8f0', color: '#64748b', textAlign: 'center'
      }}>
        <i className="fas fa-shield-alt" style={{ marginRight: '8px', opacity: 0.5 }} />
        No proctoring data — this test was not proctored.
      </div>
    );
  }

  // Handle legacy Mixed-type proctoring (just an object with autoSubmitted flag etc.)
  const snapshots = Array.isArray(proctoring.snapshots) ? proctoring.snapshots : [];
  const violations = Array.isArray(proctoring.violations) ? proctoring.violations : [];
  const recordingUrl = proctoring.recordingUrl;
  const recordingDuration = proctoring.recordingDurationSeconds || 0;
  const faceVerified = proctoring.faceVerified;
  const faceScore = proctoring.faceScore || 0;
  const autoSubmitted = proctoring.autoSubmitted;
  const autoSubmitReason = proctoring.autoSubmitReason;
  const snapshotCount = proctoring.snapshotCount || snapshots.length;
  const completedAt = proctoring.completedAt;

  // Delete handler — calls server to remove proctoring media
  const handleDelete = async (type) => {
    const confirmMap = {
      snapshots: 'Delete ALL snapshots? This cannot be undone.',
      recording: 'Delete the screen recording? This cannot be undone.',
      webcam: 'Delete the webcam recording? This cannot be undone.',
      all: 'Delete ALL proctoring media (snapshots + recordings)? Violations log will be kept. This cannot be undone.'
    };
    if (!window.confirm(confirmMap[type] || 'Delete?')) return;
    setDeleteLoading(type);
    setDeleteMsg('');
    try {
      const token = sessionStorage.getItem('adminToken');
      const url = type === 'all'
        ? `/api/student/proctoring/admin/${resultId}/all`
        : type === 'webcam'
        ? `/api/student/proctoring/admin/${resultId}/webcam-recording`
        : `/api/student/proctoring/admin/${resultId}/${type}`;
      await axios.delete(url, { headers: { Authorization: `Bearer ${token}` } });
      setDeleteMsg(`✓ ${type === 'all' ? 'All media' : type === 'recording' ? 'Screen recording' : type === 'webcam' ? 'Webcam recording' : 'Snapshots'} deleted`);
      // Notify parent to refresh the test result
      if (onUpdate) onUpdate();
    } catch (err) {
      setDeleteMsg(`✗ Delete failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setDeleteLoading('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* ── Delete message ── */}
      {deleteMsg && (
        <div style={{
          padding: '8px 12px', borderRadius: '8px',
          background: deleteMsg.startsWith('✓') ? '#dcfce7' : '#fee2e2',
          color: deleteMsg.startsWith('✓') ? '#166534' : '#991b1b',
          fontSize: '0.82rem', fontWeight: 600
        }}>
          {deleteMsg}
        </div>
      )}

      {/* ── Delete buttons (superadmin only — parent gates this) ── */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {snapshots.length > 0 && (
          <DeleteButton label="Delete Snapshots" icon="camera" loading={deleteLoading === 'snapshots'} onClick={() => handleDelete('snapshots')} />
        )}
        {recordingUrl && (
          <DeleteButton label="Delete Screen Recording" icon="desktop" loading={deleteLoading === 'recording'} onClick={() => handleDelete('recording')} />
        )}
        {proctoring.webcamRecordingUrl && (
          <DeleteButton label="Delete Webcam Recording" icon="video" loading={deleteLoading === 'webcam'} onClick={() => handleDelete('webcam')} />
        )}
        {(snapshots.length > 0 || recordingUrl || proctoring.webcamRecordingUrl) && (
          <DeleteButton label="Delete All Media" icon="trash" loading={deleteLoading === 'all'} onClick={() => handleDelete('all')} danger />
        )}
      </div>

      {/* ── Summary card ── */}
      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
        color: '#fff', borderRadius: '12px', padding: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <i className="fas fa-shield-alt" style={{ fontSize: '20px', color: '#34d399' }} />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
            Proctoring Summary
          </h3>
          {autoSubmitted && (
            <span style={{
              marginLeft: 'auto', padding: '4px 10px', borderRadius: '12px',
              background: '#dc2626', color: '#fff', fontSize: '0.7rem', fontWeight: 700
            }}>
              <i className="fas fa-exclamation-triangle" /> AUTO-SUBMITTED
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
          <SummaryStat
            icon="user-shield"
            label="Face Verified"
            value={faceVerified === true ? '✓ Yes' : faceVerified === false ? '✗ No' : '—'}
            color={faceVerified === true ? '#34d399' : faceVerified === false ? '#f87171' : '#94a3b8'}
          />
          <SummaryStat
            icon="camera"
            label="Snapshots"
            value={snapshotCount}
            color="#60a5fa"
          />
          <SummaryStat
            icon="exclamation-triangle"
            label="Violations"
            value={violations.length}
            color={violations.length >= 3 ? '#f87171' : violations.length > 0 ? '#fbbf24' : '#34d399'}
          />
          <SummaryStat
            icon="clock"
            label="Recording"
            value={recordingUrl ? formatDuration(recordingDuration) : '—'}
            color={recordingUrl ? '#34d399' : '#94a3b8'}
          />
        </div>

        {faceScore > 0 && (
          <div style={{ marginTop: '12px', fontSize: '0.8rem', color: '#94a3b8' }}>
            Face match score: <strong style={{ color: '#fff' }}>{faceScore.toFixed(2)}</strong>
          </div>
        )}

        {autoSubmitted && autoSubmitReason && (
          <div style={{
            marginTop: '12px', padding: '10px 12px', borderRadius: '8px',
            background: 'rgba(220, 38, 38, 0.15)', border: '1px solid #dc2626',
            fontSize: '0.82rem', color: '#fecaca'
          }}>
            <strong>Auto-submit reason:</strong> {autoSubmitReason}
          </div>
        )}

        {completedAt && (
          <div style={{ marginTop: '8px', fontSize: '0.75rem', color: '#94a3b8' }}>
            Proctoring ended: {new Date(completedAt).toLocaleString()}
          </div>
        )}
      </div>

      {/* ── Violations log ── */}
      <div style={{
        background: '#fff', borderRadius: '12px', padding: '20px',
        border: '1px solid #e2e8f0'
      }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
          <i className="fas fa-list-ul" style={{ marginRight: '8px', color: '#4338ca' }} />
          Violations Log ({violations.length})
        </h3>

        {violations.length === 0 ? (
          <div style={{
            padding: '20px', textAlign: 'center', color: '#64748b',
            background: '#f8fafc', borderRadius: '8px', fontSize: '0.85rem'
          }}>
            <i className="fas fa-check-circle" style={{ marginRight: '6px', color: '#34d399' }} />
            No violations detected — student followed all proctoring rules.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                  <th style={{ padding: '8px 12px', fontWeight: 700, color: '#475569' }}>#</th>
                  <th style={{ padding: '8px 12px', fontWeight: 700, color: '#475569' }}>Type</th>
                  <th style={{ padding: '8px 12px', fontWeight: 700, color: '#475569' }}>Message</th>
                  <th style={{ padding: '8px 12px', fontWeight: 700, color: '#475569' }}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {violations.map((v, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '8px 12px', color: '#64748b', fontWeight: 700 }}>{i + 1}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <ViolationBadge type={v.type} />
                    </td>
                    <td style={{ padding: '8px 12px', color: '#1e293b' }}>{v.message || '—'}</td>
                    <td style={{ padding: '8px 12px', color: '#64748b', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {v.timestamp ? new Date(v.timestamp).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Snapshot gallery ── */}
      <div style={{
        background: '#fff', borderRadius: '12px', padding: '20px',
        border: '1px solid #e2e8f0'
      }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
          <i className="fas fa-camera" style={{ marginRight: '8px', color: '#4338ca' }} />
          Webcam Snapshots ({snapshots.length})
        </h3>

        {snapshots.length === 0 ? (
          <div style={{
            padding: '20px', textAlign: 'center', color: '#64748b',
            background: '#f8fafc', borderRadius: '8px', fontSize: '0.85rem'
          }}>
            No snapshots captured.
          </div>
        ) : (
          <>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
              gap: '10px'
            }}>
              {snapshots.map((snap, i) => (
                <SnapshotThumb
                  key={i}
                  snap={snap}
                  index={i}
                  onClick={() => setSelectedSnapshot(snap)}
                />
              ))}
            </div>
            <div style={{ marginTop: '8px', fontSize: '0.75rem', color: '#64748b' }}>
              Click any snapshot to view full size.
            </div>
          </>
        )}
      </div>

      {/* ── Screen recording ── */}
      {recordingUrl && (
        <div style={{
          background: '#fff', borderRadius: '12px', padding: '20px',
          border: '1px solid #e2e8f0'
        }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
            <i className="fas fa-video" style={{ marginRight: '8px', color: '#4338ca' }} />
            Screen Recording
          </h3>
          <video
            src={recordingUrl}
            controls
            style={{ width: '100%', borderRadius: '8px', background: '#000' }}
          />
          <div style={{ marginTop: '8px', fontSize: '0.78rem', color: '#64748b' }}>
            Duration: {formatDuration(recordingDuration)} •
            {' '}<a href={recordingUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#4338ca' }}>
              Open in new tab <i className="fas fa-external-link-alt" style={{ fontSize: '0.7rem' }} />
            </a>
          </div>
        </div>
      )}

      {/* ── Snapshot lightbox modal ── */}
      {selectedSnapshot && (
        <div
          onClick={() => setSelectedSnapshot(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.9)', zIndex: 10000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '20px', cursor: 'pointer'
          }}
        >
          <div style={{ maxWidth: '90vw', maxHeight: '90vh', position: 'relative' }}>
            <img
              src={selectedSnapshot.url}
              alt="Snapshot"
              style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: '8px' }}
            />
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              padding: '12px 16px', color: '#fff',
              background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
              borderRadius: '0 0 8px 8px'
            }}>
              <strong>Snapshot</strong> • Reason: {selectedSnapshot.reason || 'periodic'} •
              {' '}{selectedSnapshot.timestamp ? new Date(selectedSnapshot.timestamp).toLocaleString() : ''}
            </div>
            <button
              onClick={() => setSelectedSnapshot(null)}
              style={{
                position: 'absolute', top: '8px', right: '8px',
                width: '32px', height: '32px', borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)', border: 'none',
                color: '#fff', cursor: 'pointer', fontSize: '1rem'
              }}
            >
              <i className="fas fa-times" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryStat({ icon, label, value, color }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.08)', borderRadius: '8px', padding: '10px 12px'
    }}>
      <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
        <i className={`fas fa-${icon}`} style={{ marginRight: '4px' }} />
        {label}
      </div>
      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: color || '#fff' }}>
        {value}
      </div>
    </div>
  );
}

function ViolationBadge({ type }) {
  const colorMap = {
    tab_switch:           { bg: '#fef3c7', color: '#92400e', icon: 'window-restore' },
    window_blur:          { bg: '#fef3c7', color: '#92400e', icon: 'window-minimize' },
    right_click:          { bg: '#fed7aa', color: '#7c2d12', icon: 'mouse' },
    copy:                 { bg: '#fed7aa', color: '#7c2d12', icon: 'copy' },
    paste:                { bg: '#fed7aa', color: '#7c2d12', icon: 'paste' },
    cut:                  { bg: '#fed7aa', color: '#7c2d12', icon: 'cut' },
    devtools:             { bg: '#fee2e2', color: '#991b1b', icon: 'tools' },
    view_source:          { bg: '#fee2e2', color: '#991b1b', icon: 'code' },
    fullscreen_exit:      { bg: '#fee2e2', color: '#991b1b', icon: 'compress' },
    screen_share_stopped: { bg: '#fee2e2', color: '#991b1b', icon: 'desktop' }
  };
  const c = colorMap[type] || { bg: '#e0e7ff', color: '#3730a3', icon: 'exclamation-triangle' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      padding: '2px 8px', borderRadius: '10px',
      background: c.bg, color: c.color, fontSize: '0.72rem', fontWeight: 700
    }}>
      <i className={`fas fa-${c.icon}`} />
      {type}
    </span>
  );
}

function SnapshotThumb({ snap, index, onClick }) {
  const [loadFailed, setLoadFailed] = useState(false);
  if (!snap.url || loadFailed) {
    return (
      <div style={{
        width: '100%', aspectRatio: '4/3', background: '#f1f5f9',
        borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#94a3b8', fontSize: '0.7rem', textAlign: 'center', padding: '4px'
      }}>
        <div>
          <i className="fas fa-image" style={{ fontSize: '1.2rem', opacity: 0.4, display: 'block', marginBottom: '4px' }} />
          #{index + 1}<br />
          {snap.reason || 'periodic'}
          {!snap.url && <><br /><span style={{ fontSize: '0.65rem' }}>(no URL)</span></>}
        </div>
      </div>
    );
  }
  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative', cursor: 'pointer', borderRadius: '8px',
        overflow: 'hidden', aspectRatio: '4/3', border: '1px solid #e2e8f0'
      }}
    >
      <img
        src={snap.url}
        alt={`Snapshot ${index + 1}`}
        onError={() => setLoadFailed(true)}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '4px 6px', fontSize: '0.6rem', color: '#fff',
        background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
        fontWeight: 600
      }}>
        #{index + 1} • {snap.reason || 'periodic'}
      </div>
    </div>
  );
}

function formatDuration(seconds) {
  if (!seconds || seconds < 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function DeleteButton({ label, icon, onClick, loading, danger }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      style={{
        display: 'flex', alignItems: 'center', gap: '6px',
        padding: '6px 12px', borderRadius: '6px', border: 'none',
        background: loading ? '#cbd5e1' : danger ? '#dc2626' : '#475569',
        color: '#fff', fontWeight: 700, fontSize: '0.78rem', cursor: loading ? 'not-allowed' : 'pointer'
      }}
    >
      <i className={`fas fa-${loading ? 'spinner fa-spin' : icon}`} />
      {loading ? 'Deleting…' : label}
    </button>
  );
}
