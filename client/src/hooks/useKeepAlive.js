/**
 * useKeepAlive — pings the backend every 10 minutes to prevent Render's
 * free tier from sleeping after 15 minutes of inactivity.
 *
 * The hook fires once on mount, then every 10 minutes while the app is loaded.
 * As long as ANY user (student or admin) has the site open in a browser tab,
 * the backend stays awake.
 *
 * For 24/7 coverage (when no users are online), set up UptimeRobot:
 *   1. Go to https://uptimerobot.com → free account
 *   2. Add Monitor → HTTP(s) → URL: https://nclex-keys-international.onrender.com/api/keep-alive
 *   3. Interval: 5 minutes (free tier minimum)
 *   4. This pings from external servers, so the backend never sleeps
 *
 * Usage (in App.jsx):
 *   import useKeepAlive from './hooks/useKeepAlive';
 *   function App() {
 *     useKeepAlive();
 *     return <Routes>...</Routes>;
 *   }
 */

import { useEffect, useRef } from 'react';
import axios from 'axios';

const PING_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const PING_TIMEOUT_MS = 8000;            // 8 second timeout (don't block UI)

export default function useKeepAlive() {
  const intervalRef = useRef(null);

  useEffect(() => {
    // Skip during SSR / build time
    if (typeof window === 'undefined') return;

    const ping = async () => {
      try {
        await axios.get('/api/keep-alive', { timeout: PING_TIMEOUT_MS });
        // Silent success — don't log to console (would be noisy every 10 min)
      } catch (err) {
        // Silent fail — server might be asleep or restarting.
        // The next ping will retry automatically.
      }
    };

    // Fire immediately on mount (wakes the server if it's asleep)
    ping();

    // Then ping every 10 minutes
    intervalRef.current = setInterval(ping, PING_INTERVAL_MS);

    // Also ping when the tab becomes visible again (user switched back)
    const onVisibilityChange = () => {
      if (!document.hidden) {
        ping();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);
}
