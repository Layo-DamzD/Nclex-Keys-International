import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

/**
 * LinkRequired.jsx — Telegram connect page (OPTIONAL since the gate was
 * retired).
 *
 * This used to be a hard wall: students without a TelegramLink document were
 * redirected here and blocked from the dashboard, tests and every feature
 * until they connected. The owner retired that gate after students with
 * active payments complained about being locked out — linking is now
 * optional. The page stays for anyone who lands on it directly (old bookmark,
 * back button): it generates a deep-link token, offers the one-tap connect
 * button, and hops to the dashboard once the link lands. A "Skip for now"
 * link lets them straight through — the dashboard's green "Join Telegram
 * Group" button is the standing invite afterwards.
 */
const LinkRequired = () => {
  const navigate = useNavigate();
  const [deepLink, setDeepLink] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  // Generate a fresh link token on mount (the deep-link the student taps).
  // Auto-retries up to 3 times with 2-second delays — handles Vercel cold
  // starts where the first request fails because MongoDB isn't connected yet.
  const generateLink = useCallback(async (retryCount = 0) => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('/api/student/telegram/link-token', {}, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000, // 15s — Vercel cold starts can be slow
      });
      setDeepLink(res.data.deepLink);
    } catch (err) {
      const msg = err?.response?.data?.message || err.message;
      // Retry on server errors (500) or network errors — likely cold start
      if (retryCount < 3 && (err.code === 'ECONNABORTED' || err.message?.includes('timeout') || err?.response?.status >= 500)) {
        console.log(`Link token generation failed (attempt ${retryCount + 1}/3), retrying in 2s…`);
        setTimeout(() => generateLink(retryCount + 1), 2000);
        return;
      }
      setError(`Couldn't generate link: ${msg}. Please refresh the page.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { generateLink(); }, [generateLink]);

  // After the student taps the link and goes to Telegram, they should come
  // back here. Poll /api/auth/me every 4 seconds to detect when they've
  // linked (the hasTelegramLink flag flips to true once the bot processes
  // their /start with the link token).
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
          // Linked! Refresh context + redirect to dashboard.
          localStorage.setItem('user', JSON.stringify(res.data));
          navigate('/dashboard', { replace: true });
          // Force a full reload so UserContext re-fetches with the new flag
          window.location.href = '/dashboard';
          return;
        }
      } catch (e) { /* silent retry */ }
      finally { setChecking(false); }
    };
    pollId = setInterval(checkLinked, 4000);
    return () => clearInterval(pollId);
  }, [navigate]);

  const handleTapConnect = () => {
    if (deepLink) {
      // Open Telegram in a new tab — student taps START there, then comes back.
      window.open(deepLink, '_blank', 'noopener,noreferrer');
    } else {
      generateLink().then(() => {
        if (deepLink) window.open(deepLink, '_blank', 'noopener,noreferrer');
      });
    }
  };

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
        <div style={{ fontSize: '3.5rem', marginBottom: '12px' }}>📱</div>
        <h1 style={{
          fontSize: '1.6rem',
          fontWeight: 800,
          color: '#1e293b',
          marginBottom: '8px',
          lineHeight: 1.2,
        }}>
          CONNECT YOUR TELEGRAM (RECOMMENDED)
        </h1>
        <p style={{
          fontSize: '1.05rem',
          color: '#2563eb',
          fontWeight: 700,
          marginBottom: '24px',
        }}>
          Connecting is optional — your account works either way. New students who signed up on the website: tap below to join the student group. Existing students: you're all set, no action needed. 💙
        </p>

        <div style={{
          background: '#dbeafe',
          border: '2px solid #60a5fa',
          borderRadius: '12px',
          padding: '18px 20px',
          marginBottom: '24px',
          textAlign: 'left',
        }}>
          <p style={{ fontWeight: 700, color: '#1e3a8a', marginBottom: '8px', fontSize: '0.95rem' }}>
            What connecting gives you:
          </p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, color: '#1e3a8a', fontSize: '0.92rem', lineHeight: 1.7 }}>
            <li>✅ Daily motivation in your Telegram every morning</li>
            <li>✅ Practice reminders come through Telegram</li>
            <li>✅ The student group where nurses help each other is on Telegram</li>
            <li>✅ Renewal reminders before your subscription expires</li>
          </ul>
        </div>

        <p style={{ fontSize: '0.95rem', color: '#475569', marginBottom: '20px' }}>
          Ready to join the group? Tap the button — it takes 10 seconds:
        </p>

        <button
          onClick={handleTapConnect}
          disabled={loading || !deepLink}
          style={{
            background: loading || !deepLink ? '#94a3b8' : '#16a34a',
            color: '#fff',
            border: 'none',
            borderRadius: '12px',
            padding: '16px 32px',
            fontSize: '1.05rem',
            fontWeight: 700,
            cursor: loading || !deepLink ? 'not-allowed' : 'pointer',
            width: '100%',
            marginBottom: '16px',
            transition: 'transform 0.15s',
            boxShadow: '0 4px 12px rgba(22,163,74,0.3)',
          }}
        >
          {loading ? 'Preparing link…' : '🔗 CONNECT MY TELEGRAM NOW'}
        </button>

        {error && (
          <p style={{ color: '#dc2626', fontSize: '0.88rem', marginBottom: '12px' }}>
            {error}
          </p>
        )}

        <button
          onClick={() => window.location.href = '/dashboard'}
          style={{
            background: 'transparent',
            color: '#475569',
            border: '2px solid #cbd5e1',
            borderRadius: '12px',
            padding: '12px 32px',
            fontSize: '0.95rem',
            fontWeight: 700,
            cursor: 'pointer',
            width: '100%',
            marginBottom: '16px',
          }}
        >
          Skip for now — take me to my dashboard
        </button>

        <div style={{
          marginTop: '24px',
          padding: '16px 20px',
          background: '#f1f5f9',
          borderRadius: '10px',
          fontSize: '0.88rem',
          color: '#475569',
          textAlign: 'left',
        }}>
          <p style={{ fontWeight: 700, marginBottom: '8px' }}>How it works:</p>
          <ol style={{ paddingLeft: '20px', margin: 0, lineHeight: 1.7 }}>
            <li>Tap the green button above → Telegram opens</li>
            <li>Press <strong>START</strong> in the bot chat (Telegram shows it)</li>
            <li>Come back here — you'll be redirected to your dashboard</li>
          </ol>
        </div>

        {checking && (
          <p style={{ marginTop: '20px', fontSize: '0.85rem', color: '#64748b' }}>
            ⏳ Checking if you've linked… (auto-refreshes every 4 seconds)
          </p>
        )}

        <p style={{
          marginTop: '24px',
          fontSize: '0.78rem',
          color: '#94a3b8',
        }}>
          Already linked? Refresh this page and you'll go straight to your dashboard.
        </p>
      </div>
    </div>
  );
};

export default LinkRequired;
