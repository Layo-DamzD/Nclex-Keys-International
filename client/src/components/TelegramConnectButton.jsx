import React, { useState, useEffect } from 'react';
import axios from 'axios';

/*
 * "Join Telegram Group" button for the student dashboard.
 *
 * NOT connected yet:
 *   Asks the server for a one-time deep-link token, then opens Telegram with
 *   the bot pre-started — the account connects AUTOMATICALLY when Telegram
 *   opens. The student never types an email or a slash-command.
 *   Flow: tap here → POST /api/student/telegram/link-token → t.me deep link
 *   opens → bot receives /start tk_<token> → account linked instantly.
 *
 * ALREADY connected:
 *   The button flips to "View Our Telegram Group" — it simply opens the
 *   group (TELEGRAM_GROUP_URL on the server, or the bot chat as fallback)
 *   instead of re-linking.
 */
const TelegramConnectButton = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [opened, setOpened] = useState(false);
  const [linked, setLinked] = useState(false);
  const [groupUrl, setGroupUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const { data } = await axios.get('/api/student/telegram/link-status', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!cancelled) {
          setLinked(Boolean(data?.linked));
          setGroupUrl(data?.groupUrl || null);
        }
      } catch (e) {
        // Fail soft — dashboard still shows the Join button
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleJoin = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Please log in first.');

      const { data } = await axios.post('/api/student/telegram/link-token', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!data?.deepLink) {
        throw new Error('Could not create your Telegram link. Please try again.');
      }

      setOpened(true);
      // Open Telegram (app on mobile, web/desktop otherwise)
      window.open(data.deepLink, '_blank', 'noopener');
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ── ALREADY CONNECTED: simple "view the group" button ──
  if (linked) {
    return (
      <div style={{ margin: '0 0 18px 0' }}>
        <button
          onClick={() => window.open(groupUrl || 'https://t.me/Nclex_keysintlbot', '_blank', 'noopener')}
          style={{
            width: '100%',
            padding: '14px 20px',
            border: 'none',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #2f80ed, #1b5fb0)',
            color: '#fff',
            fontSize: '1rem',
            fontWeight: 800,
            letterSpacing: '0.3px',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(47, 128, 237, 0.35)',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
          }}
          onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }}
          onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          <span style={{ fontSize: '1.25rem' }}>👥</span>
          View Our Telegram Group
        </button>
        <div style={{
          marginTop: '8px',
          fontSize: '0.85rem',
          color: '#1e8449',
          fontWeight: 700,
        }}>
          ✅ Your Telegram account is connected — see you inside! 💪
        </div>
      </div>
    );
  }

  // ── NOT CONNECTED: existing one-tap linking flow ──
  return (
    <div style={{ margin: '0 0 18px 0' }}>
      <button
        onClick={handleJoin}
        disabled={loading}
        style={{
          width: '100%',
          padding: '14px 20px',
          border: 'none',
          borderRadius: '12px',
          background: loading
            ? 'linear-gradient(135deg, #2e9e6b, #248a5c)'
            : 'linear-gradient(135deg, #27ae60, #1e8449)',
          color: '#fff',
          fontSize: '1rem',
          fontWeight: 800,
          letterSpacing: '0.3px',
          cursor: loading ? 'wait' : 'pointer',
          boxShadow: '0 4px 14px rgba(39, 174, 96, 0.35)',
          transition: 'transform 0.15s ease, box-shadow 0.15s ease',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
        }}
        onMouseOver={(e) => { if (!loading) e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
      >
        <span style={{ fontSize: '1.25rem' }}>👥</span>
        {loading
          ? 'Opening Telegram…'
          : opened
            ? '✅ Telegram Opened — Tap "Start" in Telegram to Finish'
            : 'Join Our Telegram Student Group'}
      </button>

      {opened && !error && (
        <div style={{
          marginTop: '8px',
          fontSize: '0.85rem',
          color: '#1e8449',
          fontWeight: 700,
        }}>
          Telegram just opened in a new tab — tap <strong>START</strong> there and your account connects automatically! 🎉
        </div>
      )}

      {error && (
        <div style={{
          marginTop: '8px',
          padding: '10px 14px',
          background: '#fdecea',
          border: '1px solid #f5c6cb',
          borderRadius: '8px',
          color: '#b02a37',
          fontSize: '0.85rem',
          fontWeight: 600,
        }}>
          ⚠️ {error}
        </div>
      )}
    </div>
  );
};

export default TelegramConnectButton;
