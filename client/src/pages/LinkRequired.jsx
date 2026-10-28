import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

/**
 * LinkRequired.jsx — hard gate page.
 *
 * Two ways to connect:
 *   PLAN A (preferred): auto-generated token link → one tap → done
 *   PLAN B (fallback):  open the bot manually → /link your@email.com
 *
 * Plan B works even if the server's link-token endpoint is broken (Vercel cold
 * start, server error, etc.) because it bypasses the server entirely — the
 * student just opens the bot and types /link with their email.
 */
const BOT_USERNAME = 'Nclex_keysintlbot';
const BOT_URL = `https://t.me/${BOT_USERNAME}`;

const LinkRequired = () => {
  const navigate = useNavigate();
  const [deepLink, setDeepLink] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  // Get the student's email from cached user data (set by UserContext)
  useEffect(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('user') || '{}');
      if (cached.email) setUserEmail(cached.email);
    } catch {}
  }, []);

  const generateLink = useCallback(async (retryCount = 0) => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('/api/student/telegram/link-token', {}, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
      });
      setDeepLink(res.data.deepLink);
    } catch (err) {
      const msg = err?.response?.data?.message || err.message;
      if (retryCount < 2 && (err.code === 'ECONNABORTED' || err.message?.includes('timeout') || err?.response?.status >= 500)) {
        setTimeout(() => generateLink(retryCount + 1), 2000);
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { generateLink(); }, [generateLink]);

  // Poll /api/auth/me every 4 seconds — once the student links (via Plan A or
  // Plan B), hasTelegramLink flips to true and we redirect to dashboard.
  useEffect(() => {
    let pollId;
    const checkLinked = async () => {
      setChecking(true);
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data?.hasTelegramLink) {
          localStorage.setItem('user', JSON.stringify(res.data));
          window.location.href = '/dashboard';
          return;
        }
      } catch (e) { /* silent retry */ }
      finally { setChecking(false); }
    };
    pollId = setInterval(checkLinked, 4000);
    return () => clearInterval(pollId);
  }, []);

  const handleTapConnect = () => {
    if (deepLink) {
      window.open(deepLink, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCopyLinkCommand = () => {
    const cmd = `/link ${userEmail}`;
    navigator.clipboard.writeText(cmd).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const linkCommand = userEmail ? `/link ${userEmail}` : '/link your@email.com';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
      padding: '40px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{
        background: '#fff',
        borderRadius: '20px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.1)',
        padding: '40px',
        maxWidth: '600px',
        width: '100%',
        textAlign: 'center',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        <div style={{ fontSize: '3.5rem', marginBottom: '12px' }}>🚨</div>
        <h1 style={{
          fontSize: '1.6rem',
          fontWeight: 800,
          color: '#1e293b',
          marginBottom: '8px',
          lineHeight: 1.2,
        }}>
          ONE LAST STEP — CONNECT YOUR TELEGRAM
        </h1>
        <p style={{
          fontSize: '1.05rem',
          color: '#dc2626',
          fontWeight: 700,
          marginBottom: '24px',
        }}>
          You MUST connect your Telegram account before you can use NCLEX Keys.
        </p>

        <div style={{
          background: '#fee2e2',
          border: '2px solid #f87171',
          borderRadius: '12px',
          padding: '14px 20px',
          marginBottom: '24px',
          textAlign: 'left',
        }}>
          <p style={{ fontWeight: 700, color: '#7f1d1d', marginBottom: '6px', fontSize: '0.92rem' }}>
            Until you connect, you CANNOT:
          </p>
          <p style={{ margin: 0, color: '#7f1d1d', fontSize: '0.88rem', lineHeight: 1.6 }}>
            ❌ Take practice tests &nbsp; ❌ See the dashboard<br/>
            ❌ View the Nurses wall &nbsp; ❌ Use any feature on this website
          </p>
        </div>

        {/* ── PLAN A: Auto-generated token link (preferred) ── */}
        {deepLink ? (
          <>
            <p style={{ fontSize: '0.95rem', color: '#475569', marginBottom: '16px' }}>
              Tap the button below — it takes 10 seconds:
            </p>
            <button
              onClick={handleTapConnect}
              style={{
                background: '#16a34a',
                color: '#fff',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '1.05rem',
                fontWeight: 700,
                cursor: 'pointer',
                width: '100%',
                marginBottom: '16px',
                boxShadow: '0 4px 12px rgba(22,163,74,0.3)',
              }}
            >
              🔗 CONNECT MY TELEGRAM NOW
            </button>
            <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '24px' }}>
              Telegram opens → press <strong>START</strong> → you're done!
            </p>
          </>
        ) : (
          <>
            <p style={{ fontSize: '0.92rem', color: '#64748b', marginBottom: '16px' }}>
              {loading ? '⏳ Preparing your link…' : 'Having trouble? Use Plan B below ↓'}
            </p>
          </>
        )}

        {error && deepLink === null && !loading && (
          <p style={{ color: '#dc2626', fontSize: '0.82rem', marginBottom: '20px' }}>
            Auto-link failed: {error}
          </p>
        )}

        {/* ── PLAN B: Manual /link command (always works) ── */}
        <div style={{
          marginTop: '8px',
          padding: '20px',
          background: '#f1f5f9',
          borderRadius: '12px',
          textAlign: 'left',
        }}>
          <p style={{ fontWeight: 700, color: '#1e293b', marginBottom: '12px', fontSize: '0.95rem' }}>
            📝 Plan B — do this if the button above doesn't work:
          </p>
          <ol style={{ paddingLeft: '20px', margin: 0, color: '#475569', fontSize: '0.88rem', lineHeight: 2 }}>
            <li>Tap this link to open the bot: <a href={BOT_URL} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 600 }}>@{BOT_USERNAME}</a></li>
            <li>Press <strong>START</strong> at the bottom of the chat</li>
            <li>Copy this command and send it to the bot:</li>
          </ol>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '10px',
            background: '#fff',
            border: '2px solid #cbd5e1',
            borderRadius: '8px',
            padding: '10px 14px',
          }}>
            <code style={{
              flex: 1,
              fontSize: '0.88rem',
              color: '#1e293b',
              wordBreak: 'break-all',
            }}>
              {linkCommand}
            </code>
            <button
              onClick={handleCopyLinkCommand}
              style={{
                background: copied ? '#16a34a' : '#475569',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <p style={{ marginTop: '10px', fontSize: '0.82rem', color: '#64748b' }}>
            4. Come back to this page — you'll be sent to your dashboard automatically.
          </p>
        </div>

        {checking && (
          <p style={{ marginTop: '20px', fontSize: '0.82rem', color: '#64748b' }}>
            ⏳ Checking if you've linked… (auto-refreshes every 4 seconds)
          </p>
        )}

        <p style={{
          marginTop: '20px',
          fontSize: '0.78rem',
          color: '#94a3b8',
        }}>
          Already linked? Refresh this page → you'll go straight to your dashboard.
        </p>
      </div>
    </div>
  );
};

export default LinkRequired;
