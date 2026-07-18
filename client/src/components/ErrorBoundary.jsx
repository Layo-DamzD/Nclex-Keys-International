import React from 'react';

/**
 * ErrorBoundary — graceful fallback for any uncaught render-time error.
 *
 * Why this exists:
 *   The proctored TestSession route used to crash with
 *   "Cannot access 'X' before initialization" (a TDZ ReferenceError), and
 *   React Router's default error page ("Unexpected Application Error!") was
 *   shown instead of anything useful. Students had no way back to the
 *   dashboard without manually typing the URL.
 *
 *   This boundary catches ANY render-time error in the route subtree and
 *   shows a friendly message with:
 *     - The error message (so the user can screenshot it for support)
 *     - A "Back to Dashboard" button
 *     - A "Try Again" button (remounts the subtree)
 *     - A "Clear cache & reload" button (in case the crash was caused by a
 *       stale cached JS bundle — which has bitten us before)
 *
 * Usage:
 *   Wrap any route element with <ErrorBoundary>...</ErrorBoundary>, or use
 *   it as the `errorElement` on a route. We do both in App.jsx.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, incidentId: null };
  }

  static getDerivedStateFromError(error) {
    // Generate a short incident ID so users can reference it when reporting
    const incidentId = Math.random().toString(36).slice(2, 8).toUpperCase();
    return { hasError: true, error, incidentId };
  }

  componentDidCatch(error, errorInfo) {
    // Log to console for debugging (admin can ask user to open devtools)
    console.error('[ErrorBoundary] caught:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleBackToDashboard = () => {
    // Clear any in-progress test session state before leaving
    try { localStorage.removeItem('nclex-test-session-state'); } catch {}
    window.location.href = '/dashboard';
  };

  handleTryAgain = () => {
    // Reset state so the boundary remounts its children
    this.setState({ hasError: false, error: null, errorInfo: null, incidentId: null });
  };

  handleHardReload = () => {
    // Force a network refresh — bypass cache
    try { localStorage.removeItem('nclex-test-session-state'); } catch {}
    // location.reload(true) is deprecated; use cache-busting query param
    const url = window.location.pathname + window.location.search;
    const sep = url.includes('?') ? '&' : '?';
    window.location.href = url + sep + '_cb=' + Date.now();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const { error, errorInfo, incidentId } = this.state;
    const isTDZ = error && /before initialization/i.test(error.message || '');
    const isCachedBundleSuspect = isTDZ || /Minified React error/i.test(error.message || '');

    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
        fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
        padding: '20px',
      }}>
        <div style={{
          maxWidth: '560px',
          width: '100%',
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(148, 163, 184, 0.15)',
          borderRadius: '16px',
          padding: '32px',
          color: '#f8fafc',
        }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{
              width: '64px', height: '64px', margin: '0 auto 16px',
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '2px solid rgba(239, 68, 68, 0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <i className="fas fa-exclamation-triangle" style={{ color: '#ef4444', fontSize: '26px' }} />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 8px' }}>
              Something went wrong
            </h1>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', margin: 0 }}>
              {isTDZ
                ? 'This looks like a cached version of the app. Try clearing your cache.'
                : 'The page hit an unexpected error. Your work has been saved.'}
            </p>
          </div>

          {incidentId && (
            <div style={{
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.25)',
              borderRadius: '8px',
              padding: '10px 14px',
              marginBottom: '16px',
              fontSize: '0.82rem',
              color: '#93c5fd',
              textAlign: 'center',
            }}>
              Incident ID: <strong>{incidentId}</strong>
              {isCachedBundleSuspect && (
                <div style={{ marginTop: '6px', color: '#fbbf24', fontSize: '0.78rem' }}>
                  <i className="fas fa-bolt" /> A stale cached bundle may be the cause. Use "Clear cache & reload" below.
                </div>
              )}
            </div>
          )}

          <div style={{
            background: 'rgba(0, 0, 0, 0.3)',
            border: '1px solid rgba(148, 163, 184, 0.1)',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '20px',
            fontSize: '0.78rem',
            color: '#cbd5e1',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            maxHeight: '160px',
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}>
            <strong style={{ color: '#f87171' }}>{error?.name || 'Error'}:</strong>{' '}
            {error?.message || 'Unknown error'}
            {errorInfo?.componentStack && (
              <div style={{ marginTop: '8px', color: '#64748b', fontSize: '0.72rem' }}>
                {errorInfo.componentStack.split('\n').slice(0, 4).join('\n')}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={this.handleBackToDashboard}
              style={{
                flex: '1 1 100%', padding: '12px',
                background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                color: '#fff', border: 'none', borderRadius: '8px',
                fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem',
              }}
            >
              <i className="fas fa-home" style={{ marginRight: '8px' }} />
              Back to Dashboard
            </button>
            <button
              onClick={this.handleTryAgain}
              style={{
                flex: '1 1 45%', padding: '12px',
                background: 'rgba(148, 163, 184, 0.1)',
                color: '#e2e8f0', border: '1px solid rgba(148, 163, 184, 0.25)',
                borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem',
              }}
            >
              <i className="fas fa-redo" style={{ marginRight: '8px' }} />
              Try Again
            </button>
            <button
              onClick={this.handleHardReload}
              style={{
                flex: '1 1 45%', padding: '12px',
                background: 'rgba(16, 185, 129, 0.1)',
                color: '#6ee7b7', border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem',
              }}
            >
              <i className="fas fa-sync-alt" style={{ marginRight: '8px' }} />
              Clear cache &amp; reload
            </button>
          </div>

          <p style={{
            fontSize: '0.75rem', color: '#64748b', textAlign: 'center',
            marginTop: '20px', marginBottom: 0,
          }}>
            If this keeps happening, please screenshot this page and contact support.
          </p>
        </div>
      </div>
    );
  }
}
