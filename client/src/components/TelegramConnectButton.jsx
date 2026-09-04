import React, { useState } from 'react';
import axios from 'axios';

/*
 * "Join Telegram Group" button for the student dashboard.
 *
 * Asks the server for a one-time deep-link token, then opens Telegram with
 * the bot pre-started — the account connects AUTOMATICALLY when Telegram
 * opens. The student never types an email or a slash-command.
 *
 * Flow: tap here → POST /api/student/telegram/link-token → t.me deep link
 * opens → bot receives /start tk_<token> → account linked instantly.
 */
const TelegramConnectButton = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [opened, setOpened] = useState(false);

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
