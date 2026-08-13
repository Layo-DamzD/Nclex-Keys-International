/**
 * FaceVerifyLogcat — TEMPORARY DEBUG PANEL.
 *
 * Shows face-verification events emitted by `server/services/faceEventLogger.js`
 * so the admin can confirm the signup + new-device face verify flow works
 * end-to-end before activating full proctoring.
 *
 * Events surfaced (category='face_verify'):
 *   - face_signup_captured        (green)  — student enrolled descriptor at signup
 *   - face_login_challenge        (amber)  — login endpoint required face verify (new device)
 *   - face_verify_success         (green)  — new-device face match succeeded, device trusted
 *   - face_verify_failed          (red)    — face match failed (per attempt, with distance)
 *   - face_lockout_email_sent     (red)    — 3 failed attempts → lockout email sent
 *
 * Auto-refreshes every 5s (toggleable).
 *
 * ⚠️  REMOVAL INSTRUCTIONS (once the user confirms the flow works):
 *   1. Delete this file: client/src/components/admin/FaceVerifyLogcat.jsx
 *   2. Remove the sidebar entry from client/src/components/AdminSidebar.jsx
 *      (search for `face-verify-logcat`).
 *   3. Remove the import + render block from client/src/pages/AdminDashboard.jsx
 *      (search for `face-verify-logcat`).
 *   4. Optionally remove the emit calls in:
 *        - server/controllers/authController.js (signup capture + login challenge)
 *        - server/routes/faceDescriptorRoutes.js (trust-device, lockout, log-verify-failure)
 *      and delete server/services/faceEventLogger.js.
 *   5. Optionally drop the `category` + `eventType` fields from the SystemLog schema
 *      (server/models/SystemLog.js) — though leaving them does no harm.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

const REFRESH_INTERVAL_MS = 5000;

const EVENT_META = {
  face_signup_captured: {
    label: 'Signup Captured',
    color: '#16a34a',
    bg: '#dcfce7',
    icon: 'fa-user-plus',
    description: 'Student enrolled face descriptor at signup'
  },
  face_login_challenge: {
    label: 'Login Challenge',
    color: '#d97706',
    bg: '#fef3c7',
    icon: 'fa-shield-halved',
    description: 'Login required face verify (new device)'
  },
  face_verify_success: {
    label: 'Verify Success',
    color: '#16a34a',
    bg: '#dcfce7',
    icon: 'fa-circle-check',
    description: 'Face matched — device marked trusted'
  },
  face_verify_failed: {
    label: 'Verify Failed',
    color: '#dc2626',
    bg: '#fee2e2',
    icon: 'fa-circle-xmark',
    description: 'Face did not match (per attempt)'
  },
  face_lockout_email_sent: {
    label: 'Lockout Email',
    color: '#dc2626',
    bg: '#fee2e2',
    icon: 'fa-lock',
    description: '3 failed attempts → security email sent'
  }
};

const formatTime = (timestamp) => {
  if (!timestamp) return '-';
  const d = new Date(timestamp);
  return d.toLocaleString(undefined, {
    month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
};

const parseDetails = (raw) => {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(raw); } catch { return { _raw: String(raw).slice(0, 200) }; }
};

const FaceVerifyLogcat = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [stats, setStats] = useState({ total: 0, byType: {} });
  const [filterType, setFilterType] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const fetchInFlight = useRef(false);

  const fetchLogs = useCallback(async () => {
    if (fetchInFlight.current) return;
    fetchInFlight.current = true;
    try {
      const token = sessionStorage.getItem('adminToken');
      const params = new URLSearchParams({
        page: pagination.page,
        limit: 100,
        category: 'face_verify'
      });
      const response = await axios.get(`/api/admin/logs?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const newLogs = response.data.logs || [];
      setLogs(newLogs);
      setPagination({
        page: response.data.currentPage,
        totalPages: response.data.totalPages,
        total: response.data.total
      });
      // Compute stats by eventType
      const byType = {};
      newLogs.forEach((log) => {
        const t = log.eventType || 'unknown';
        byType[t] = (byType[t] || 0) + 1;
      });
      setStats({ total: newLogs.length, byType });
      setError('');
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load face verify logs');
    } finally {
      setLoading(false);
      fetchInFlight.current = false;
    }
  }, [pagination.page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      // Don't auto-advance pages — only refresh the current page.
      fetchLogs();
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchLogs]);

  const visibleLogs = filterType
    ? logs.filter((log) => log.eventType === filterType)
    : logs;

  return (
    <div className="face-verify-logcat">
      <div
        style={{
          background: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: '8px',
          padding: '12px 16px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}
      >
        <i className="fas fa-triangle-exclamation" style={{ color: '#d97706', fontSize: '1.2rem' }} />
        <div>
          <strong style={{ color: '#92400e' }}>Temporary Debug Panel</strong>
          <span style={{ color: '#92400e', marginLeft: '8px', fontSize: '0.9rem' }}>
            Once you confirm face verification works end-to-end, this panel + the underlying emit calls can be removed (see file header for instructions).
          </span>
        </div>
      </div>

      <div className="header" style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0 }}>Face Verify Logcat</h1>
          <p style={{ color: '#64748b', margin: '4px 0 0' }}>
            Real-time stream of face verification events. {pagination.total} total events in DB.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', userSelect: 'none' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              style={{ width: '16px', height: '16px' }}
            />
            <span style={{ fontSize: '0.9rem' }}>Auto-refresh (5s)</span>
          </label>
          <button
            className="btn btn-primary"
            onClick={() => { setLoading(true); fetchLogs(); }}
          >
            <i className="fas fa-sync-alt" style={{ marginRight: '6px' }}></i>
            Refresh
          </button>
        </div>
      </div>

      {/* Stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '20px' }}>
        {Object.entries(EVENT_META).map(([type, meta]) => {
          const count = stats.byType[type] || 0;
          return (
            <div
              key={type}
              onClick={() => setFilterType(filterType === type ? '' : type)}
              style={{
                cursor: 'pointer',
                background: meta.bg,
                border: `2px solid ${filterType === type ? meta.color : 'transparent'}`,
                borderRadius: '10px',
                padding: '12px 14px',
                transition: 'border-color 0.15s'
              }}
              title={meta.description}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <i className={`fas ${meta.icon}`} style={{ color: meta.color }}></i>
                <span style={{ fontWeight: 600, color: meta.color, fontSize: '0.85rem' }}>{meta.label}</span>
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, color: meta.color }}>{count}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{meta.description}</div>
            </div>
          );
        })}
      </div>

      {filterType && (
        <div style={{ marginBottom: '12px' }}>
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() => setFilterType('')}
          >
            <i className="fas fa-times" style={{ marginRight: '4px' }}></i>
            Clear filter: {EVENT_META[filterType]?.label || filterType}
          </button>
        </div>
      )}

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="data-table-container">
        <table className="data-table">
          <colgroup>
            <col style={{ width: '180px' }} />
            <col style={{ width: '170px' }} />
            <col style={{ width: '220px' }} />
            <col style={{ width: '120px' }} />
            <col />
            <col style={{ width: '150px' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Time</th>
              <th>Event</th>
              <th>User</th>
              <th>Attempt</th>
              <th>Details</th>
              <th>IP / Device</th>
            </tr>
          </thead>
          <tbody>
            {loading && logs.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>
                  Loading…
                </td>
              </tr>
            ) : visibleLogs.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>
                  No face verification events yet. Sign up a new student or log in from a new device to see events here.
                </td>
              </tr>
            ) : (
              visibleLogs.map((log) => {
                const meta = EVENT_META[log.eventType] || {
                  label: log.eventType || 'Unknown',
                  color: '#64748b', bg: '#f1f5f9', icon: 'fa-question'
                };
                const details = parseDetails(log.details);
                return (
                  <tr key={log._id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.85rem', color: '#64748b' }}>
                      {formatTime(log.createdAt)}
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: meta.bg,
                        color: meta.color,
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        whiteSpace: 'nowrap'
                      }}>
                        <i className={`fas ${meta.icon}`}></i>
                        {meta.label}
                      </span>
                    </td>
                    <td>
                      {log.user ? (
                        <div>
                          <div style={{ fontWeight: 500 }}>{log.user.name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{log.user.email}</div>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td>
                      {details.attemptNumber ? (
                        <span style={{ fontWeight: 600, color: '#dc2626' }}>
                          #{details.attemptNumber}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.82rem', color: '#475569', wordBreak: 'break-word' }}>
                      {log.eventType === 'face_verify_failed' && details.distance != null && (
                        <span style={{ marginRight: '8px', fontWeight: 600 }}>
                          distance={Number(details.distance).toFixed(3)}
                        </span>
                      )}
                      {log.eventType === 'face_verify_success' && details.trustedDeviceCount != null && (
                        <span style={{ marginRight: '8px' }}>
                          trusted devices: {details.trustedDeviceCount}
                        </span>
                      )}
                      {log.eventType === 'face_login_challenge' && details.trustedDeviceCount != null && (
                        <span style={{ marginRight: '8px' }}>
                          prior trusted: {details.trustedDeviceCount}
                        </span>
                      )}
                      {details.error && (
                        <span style={{ color: '#dc2626', marginRight: '8px' }}>
                          err: {String(details.error).slice(0, 80)}
                        </span>
                      )}
                      {!details.attemptNumber && !details.distance && details.trustedDeviceCount == null && !details.error && (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      <div>{log.ip || '—'}</div>
                      {details.deviceLabel && (
                        <div style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={details.deviceLabel}>
                          {String(details.deviceLabel).slice(0, 40)}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="pagination" style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '20px' }}>
          <button
            className="btn btn-sm btn-outline-primary"
            disabled={pagination.page === 1}
            onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
          >
            Previous
          </button>
          <span style={{ padding: '5px 10px' }}>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            className="btn btn-sm btn-outline-primary"
            disabled={pagination.page === pagination.totalPages}
            onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default FaceVerifyLogcat;
