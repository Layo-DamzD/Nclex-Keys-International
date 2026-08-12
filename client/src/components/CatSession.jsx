import React, { useState, useEffect, useReducer, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import useProctoring from '../hooks/useProctoring';
import ProctoringStartModal from './ProctoringStartModal';
import ProctoringViolationBanner from './ProctoringViolationBanner';
import { resolveMediaCandidates } from '../utils/imageUpload';
import OptionContent from '../utils/OptionContent';
import RationaleContent from '../utils/RationaleContent';

const firstMediaUrl = (rawUrl) => resolveMediaCandidates(rawUrl)[0] || '';

const handleImageFallback = (event) => {
  const target = event.currentTarget;
  const raw = target.getAttribute('data-raw-src') || '';
  const index = Number(target.getAttribute('data-fallback-index') || '0');
  const candidates = resolveMediaCandidates(raw);
  if (index + 1 >= candidates.length) return;
  target.setAttribute('data-fallback-index', String(index + 1));
  target.src = candidates[index + 1];
};

// --- Calculator Reducer and Component (copied from TestSession) ---
const calculatorReducer = (state, action) => {
  switch (action.type) {
    case 'DIGIT':
      return {
        ...state,
        current: state.current === '0' ? action.digit : state.current + action.digit,
      };
    case 'OPERATOR':
      if (state.operator && state.previous !== null) {
        const prev = parseFloat(state.previous);
        const curr = parseFloat(state.current);
        let result;
        switch (state.operator) {
          case '+': result = prev + curr; break;
          case '-': result = prev - curr; break;
          case '*': result = prev * curr; break;
          case '/': result = prev / curr; break;
          default: result = curr;
        }
        return {
          previous: result.toString(),
          current: '0',
          operator: action.operator,
        };
      } else {
        return {
          previous: state.current,
          current: '0',
          operator: action.operator,
        };
      }
    case 'EQUALS':
      if (state.operator && state.previous !== null) {
        const prev = parseFloat(state.previous);
        const curr = parseFloat(state.current);
        let result;
        switch (state.operator) {
          case '+': result = prev + curr; break;
          case '-': result = prev - curr; break;
          case '*': result = prev * curr; break;
          case '/': result = prev / curr; break;
          default: result = curr;
        }
        return {
          previous: null,
          current: result.toString(),
          operator: null,
        };
      }
      return state;
    case 'CLEAR':
      return { previous: null, current: '0', operator: null };
    case 'CLEAR_ENTRY':
      return { ...state, current: '0' };
    default:
      return state;
  }
};

const CalculatorModal = ({ show, onClose }) => {
  const [state, dispatch] = useReducer(calculatorReducer, { previous: null, current: '0', operator: null });
  if (!show) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="calculator-modal" onClick={e => e.stopPropagation()}>
        <div className="calculator-header">
          <span>Calculator</span>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        <div className="calculator-display">
          <div className="previous-operand">{state.previous} {state.operator}</div>
          <div className="current-operand">{state.current}</div>
        </div>
        <div className="calculator-buttons">
          <button onClick={() => dispatch({ type: 'CLEAR' })}>AC</button>
          <button onClick={() => dispatch({ type: 'CLEAR_ENTRY' })}>C</button>
          <button onClick={() => dispatch({ type: 'OPERATOR', operator: '/' })}>&divide;</button>
          <button onClick={() => dispatch({ type: 'OPERATOR', operator: '*' })}>&times;</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '7' })}>7</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '8' })}>8</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '9' })}>9</button>
          <button onClick={() => dispatch({ type: 'OPERATOR', operator: '-' })}>&minus;</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '4' })}>4</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '5' })}>5</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '6' })}>6</button>
          <button onClick={() => dispatch({ type: 'OPERATOR', operator: '+' })}>+</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '1' })}>1</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '2' })}>2</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '3' })}>3</button>
          <button onClick={() => dispatch({ type: 'EQUALS' })} className="equals">=</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '0' })}>0</button>
          <button onClick={() => dispatch({ type: 'DIGIT', digit: '.' })}>.</button>
        </div>
      </div>
    </div>
  );
};

// --- Assessment Speedometer Gauge Component (copied from TestSession) ---
const AssessmentGauge = ({ percentage }) => {
  const cx = 100;
  const cy = 90;
  const r = 70;
  const strokeWidth = 18;
  const clampedPct = Math.max(0, Math.min(100, percentage));

  const segments = [
    { start: 0, end: Math.PI * 0.2, color: '#ef4444' },
    { start: Math.PI * 0.2, end: Math.PI * 0.4, color: '#f97316' },
    { start: Math.PI * 0.4, end: Math.PI * 0.6, color: '#eab308' },
    { start: Math.PI * 0.6, end: Math.PI * 0.8, color: '#84cc16' },
    { start: Math.PI * 0.8, end: Math.PI, color: '#22c55e' },
  ];

  const polarToCart = (angle) => ({
    x: cx - r * Math.cos(angle),
    y: cy - r * Math.sin(angle),
  });

  const arcPath = (startAngle, endAngle) => {
    const s = polarToCart(startAngle);
    const e = polarToCart(endAngle);
    return `M ${s.x} ${s.y} A ${r} ${r} 0 0 0 ${e.x} ${e.y}`;
  };

  const getGaugeColor = (p) => {
    if (p < 30) return '#ef4444';
    if (p < 50) return '#f97316';
    if (p < 65) return '#eab308';
    if (p < 80) return '#84cc16';
    return '#22c55e';
  };

  const getLabel = (p) => {
    if (p < 30) return 'Very Low';
    if (p < 50) return 'Low';
    if (p < 65) return 'Moderate';
    if (p < 80) return 'High';
    return 'Very High';
  };

  const needleAngle = (clampedPct / 100) * Math.PI;
  const needleR = r - strokeWidth / 2 - 4;
  const needleTip = {
    x: cx - needleR * Math.cos(needleAngle),
    y: cy - needleR * Math.sin(needleAngle),
  };

  const tickMarks = segments.map((seg) => {
    const tickR1 = r + strokeWidth / 2 + 2;
    const tickR2 = r + strokeWidth / 2 + 6;
    return {
      x1: cx - tickR1 * Math.cos(seg.start),
      y1: cy - tickR1 * Math.sin(seg.start),
      x2: cx - tickR2 * Math.cos(seg.start),
      y2: cy - tickR2 * Math.sin(seg.start),
    };
  });
  const lastTickR1 = r + strokeWidth / 2 + 2;
  const lastTickR2 = r + strokeWidth / 2 + 6;
  tickMarks.push({
    x1: cx - lastTickR1 * Math.cos(Math.PI),
    y1: cy - lastTickR1 * Math.sin(Math.PI),
    x2: cx - lastTickR2 * Math.cos(Math.PI),
    y2: cy - lastTickR2 * Math.sin(Math.PI),
  });

  return (
    <div style={{ textAlign: 'center', padding: '10px 0' }}>
      <svg width="200" height="120" viewBox="0 0 200 120">
        <path d={arcPath(0, Math.PI)} fill="none" stroke="#e5e7eb" strokeWidth={strokeWidth} strokeLinecap="round" />
        {segments.map((seg, i) => (
          <path key={i} d={arcPath(seg.start + 0.008, seg.end - 0.008)} fill="none" stroke={seg.color} strokeWidth={strokeWidth - 2} strokeLinecap="round" opacity={0.9} />
        ))}
        {tickMarks.map((tick, i) => (
          <line key={i} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} stroke="#9ca3af" strokeWidth={1.5} strokeLinecap="round" />
        ))}
        <line x1={cx + 1} y1={cy + 1} x2={needleTip.x + 1} y2={needleTip.y + 1} stroke="#00000015" strokeWidth={3} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={needleTip.x} y2={needleTip.y} stroke="#1f2937" strokeWidth={2.5} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={6} fill="#1f2937" />
        <circle cx={cx} cy={cy} r={3} fill="#fff" />
      </svg>
      <div style={{
        fontSize: '2.25rem',
        fontWeight: 800,
        color: getGaugeColor(clampedPct),
        lineHeight: 1,
        marginTop: '-8px',
      }}>
        {percentage}%
      </div>
      <div style={{
        fontSize: '0.95rem',
        fontWeight: 600,
        color: getGaugeColor(clampedPct),
        marginTop: '6px',
      }}>
        {getLabel(percentage)} Chance of Passing NCLEX
      </div>
    </div>
  );
};

// Normalize a value to a single letter (A-Z) for CAT evaluation
const normalizeCATLetter = (answer) => {
  if (answer === null || answer === undefined) return '';
  const str = String(answer).trim().toUpperCase();
  if (/^[A-Z]$/.test(str)) return str;
  const numMatch = str.match(/^(\d+)$/);
  if (numMatch) {
    const num = parseInt(numMatch[1], 10);
    if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
  }
  const optionMatch = str.match(/OPTION\s*(\d+)/i);
  if (optionMatch) {
    const num = parseInt(optionMatch[1], 10);
    if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
  }
  return str;
};

// --- Main CatSession Component ---
const CatSession = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialData = location.state || {};

  // Distinguish: new test (has question), resumed from server (has resumed flag), or need to restore
  const isNewTest = !!(initialData.question);
  const isServerResumed = !!(initialData.resumed && initialData.question);

  // --- Pause/Resume Persistence: check localStorage for saved CAT state ---
  const [restoredState, setRestoredState] = useState(() => {
    // If a new test is being started (location.state has a question), don't restore from localStorage
    if (isNewTest) {
      localStorage.removeItem('nclex-cat-session-state');
      return null;
    }
    // If resumed from server, don't use localStorage — use server data
    if (isServerResumed) {
      return null;
    }
    try {
      const saved = localStorage.getItem('nclex-cat-session-state');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Only restore if saved within 24 hours
        if (parsed.savedAt && (Date.now() - parsed.savedAt) < 24 * 60 * 60 * 1000) {
          return parsed;
        }
        localStorage.removeItem('nclex-cat-session-state');
      }
    } catch (e) {
      console.warn('Failed to restore CAT state:', e);
    }
    return null;
  });

  const testType = restoredState?.testType || initialData.testType || 'cat';

  // Core state
  const [currentQuestion, setCurrentQuestion] = useState(restoredState?.currentQuestion || initialData.question || null);
  const [questionNumber, setQuestionNumber] = useState(restoredState?.questionNumber || initialData.questionNumber || 1);
  const [theta, setTheta] = useState(restoredState?.theta || initialData.theta || 0);
  const [se, setSe] = useState(restoredState?.se || initialData.se || null);
  const [confidence, setConfidence] = useState(restoredState?.confidence || null);
  const [status, setStatus] = useState(restoredState?.status || 'continue');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // showRationale is unused in CAT — rationale shown only in review after exam
  const [isCorrect, setIsCorrect] = useState(null);

  // Timer: 5-hour TOTAL session limit for CAT/Assessment (no per-question limit).
  // Per-question time is tracked separately via questionStartTimeRef for analytics.
  // When the 5-hour session total elapses, the test is force-submitted.
  const SESSION_TIME_LIMIT_SECONDS = 5 * 60 * 60; // 5 hours
  const [timeLeft, setTimeLeft] = useState(restoredState?.timeLeft || SESSION_TIME_LIMIT_SECONDS);
  const questionStartTimeRef = useRef(Date.now());
  // Per-question time tracking (for analytics display)
  const [questionTimeSpent, setQuestionTimeSpent] = useState(restoredState?.questionTimeSpent || {});

  // Answer state for all question types
  const [answer, setAnswer] = useState(restoredState?.answer ?? null);
  const [selectedOptions, setSelectedOptions] = useState(restoredState?.selectedOptions || []);
  const [fillBlankAnswer, setFillBlankAnswer] = useState(restoredState?.fillBlankAnswer || '');
  const [dragSourceItems, setDragSourceItems] = useState(restoredState?.dragSourceItems || []);
  const [dragAnswerItems, setDragAnswerItems] = useState(restoredState?.dragAnswerItems || []);
  const [matrixAnswers, setMatrixAnswers] = useState(restoredState?.matrixAnswers || []);
  const [clozeAnswers, setClozeAnswers] = useState(restoredState?.clozeAnswers || {});
  const [hotspotAnswer, setHotspotAnswer] = useState(restoredState?.hotspotAnswer || '');
  const [bowtieAnswers, setBowtieAnswers] = useState(restoredState?.bowtieAnswers || {});
  const [highlightAnswer, setHighlightAnswer] = useState(restoredState?.highlightAnswer || '');

  // Case study state
  const [caseIndex, setCaseIndex] = useState(restoredState?.caseIndex || 0);
  const [caseAnswers, setCaseAnswers] = useState(restoredState?.caseAnswers || {});
  const [activeCaseTabByQuestion, setActiveCaseTabByQuestion] = useState(restoredState?.activeCaseTabByQuestion || {});
  const [caseDragSourceItems, setCaseDragSourceItems] = useState(restoredState?.caseDragSourceItems || {});
  const [caseDragAnswerItems, setCaseDragAnswerItems] = useState(restoredState?.caseDragAnswerItems || {});

  // UI state
  const [showCalculator, setShowCalculator] = useState(false);
  const [showExhibit, setShowExhibit] = useState(false);
  const [markedQuestions, setMarkedQuestions] = useState(restoredState?.markedQuestions || []);
  const [isPaused, setIsPaused] = useState(false);
  const [isCatSubmitting, setIsCatSubmitting] = useState(false);
  const [serverResuming, setServerResuming] = useState(false);

  // ── Auto-resume from server if no state is available ──
  // This handles: navigating to /cat-session directly (e.g., bookmark, refresh without localStorage)
  useEffect(() => {
    if (currentQuestion || restoredState || isServerResumed) return; // already have data
    if (serverResuming) return; // already trying

    setServerResuming(true);
    const token = localStorage.getItem('token');
    if (!token) {
      setServerResuming(false);
      return;
    }

    axios.post('/api/student/cat/resume', {}, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(response => {
      if (response.data.resumed && response.data.question) {
        setCurrentQuestion(response.data.question);
        setQuestionNumber(response.data.questionNumber);
        setTheta(response.data.theta);
        setSe(response.data.se);
        if (response.data.confidence) setConfidence(response.data.confidence);
        setStatus('continue');
        // ── Restore timer from server ──
        // The server tracks the remaining session time across refreshes
        // and pauses. If we get a valid timeLeft back, use it. Otherwise
        // fall back to the full 5-hour session limit (only happens for
        // brand-new sessions that haven't saved a timer yet).
        if (typeof response.data.timeLeft === 'number' && response.data.timeLeft > 0) {
          setTimeLeft(response.data.timeLeft);
        }
        // Reset the per-question start time tracker for analytics.
        questionStartTimeRef.current = Date.now();
        // Clear any stale localStorage
        localStorage.removeItem('nclex-cat-session-state');
      } else {
        // No session found — redirect to create-test
        navigate('/create-test', { replace: true });
      }
    }).catch(() => {
      // No session or error — redirect
      navigate('/create-test', { replace: true });
    }).finally(() => {
      setServerResuming(false);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Proctoring: full 4-tier system (browser lockdown + webcam + face verify + screen recording) ──
  // Proctoring IS active for CAT and Assessment tests. The hook has a 30-second
  // timeout on face verification — if it doesn't complete in 30s, the test
  // proceeds anyway (fail OPEN) so students never get stuck.
  // 🛑 PROCTORING GLOBALLY DISABLED — keep all code intact, just force
  // enabled=false so the hook never activates for CAT/Assessment either.
  // Flip PROCTORING_ENABLED in useProctoring.js back to `true` to restore.
  const PROCTORING_ENABLED = false;
  const submitAnswerRef = useRef(null);
  const proctor = useProctoring({
    enabled: PROCTORING_ENABLED && status !== 'completed' && !loading,  // active during CAT/Assessment
    testId: `cat-${testType}`,
    onAutoSubmit: (reason) => {
      console.warn('[proctoring] AUTO-SUBMIT triggered:', reason);
      if (submitAnswerRef.current) {
        submitAnswerRef.current();
      } else {
        console.error('[proctoring] submitAnswerRef not set — cannot auto-submit');
      }
    }
  });

  // Legacy proctoring state (kept for backward compat with existing UI elements
  // that reference proctorViolations — now driven by the new hook)
  const proctorViolations = proctor.warningLevel;
  const MAX_VIOLATIONS = 3;  // Updated from 5 to 3 to match new system
  const [showProctorWarning, setShowProctorWarning] = useState(false);
  const [proctorWarnings, setProctorWarnings] = useState([]);

  // Show warning popup when warning level changes
  useEffect(() => {
    if (proctor.warningLevel > 0 && proctor.violations.length > 0) {
      const lastV = proctor.violations[proctor.violations.length - 1];
      setProctorWarnings(prev => [...prev, { time: new Date().toLocaleTimeString(), message: lastV.message }]);
      setShowProctorWarning(true);
      setTimeout(() => setShowProctorWarning(false), 4000);
    }
  }, [proctor.warningLevel, proctor.violations]);

  // Old visibility-change handler — REMOVED (replaced by useProctoring hook).
  // The hook handles all violation detection internally.

  // ── Pause/Resume: Save CAT state to localStorage when paused ──  // Block copy/paste during exam
  useEffect(() => {
    const blockEvent = (event) => event.preventDefault();
    const blockShortcuts = (event) => {
      const key = String(event.key || '').toLowerCase();
      const isMod = event.ctrlKey || event.metaKey;
      if (!isMod) return;
      if (['c', 'x', 'a', 'u', 's', 'p'].includes(key)) {
        event.preventDefault();
      }
    };
    document.addEventListener('copy', blockEvent);
    document.addEventListener('cut', blockEvent);
    document.addEventListener('contextmenu', blockEvent);
    document.addEventListener('keydown', blockShortcuts);
    return () => {
      document.removeEventListener('copy', blockEvent);
      document.removeEventListener('cut', blockEvent);
      document.removeEventListener('contextmenu', blockEvent);
      document.removeEventListener('keydown', blockShortcuts);
    };
  }, []);

  // Timer effect — 5-hour TOTAL session countdown (not per-question).
  // Per-question time is tracked via questionStartTimeRef + questionTimeSpent state
  // and shown in the UI for performance feedback. Auto-submit only when the
  // 5-hour total elapses.
  useEffect(() => {
    if (status === 'completed' || loading || isPaused) return;
    if (timeLeft <= 0) {
      // Session total elapsed — force-submit the current answer (or empty) and end the test
      submitAnswerWithCurrent();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
      // Update per-question time spent every second (for live UI feedback)
      const qId = currentQuestion?._id || `q${questionNumber}`;
      setQuestionTimeSpent(prev => ({
        ...prev,
        [qId]: Math.floor((Date.now() - questionStartTimeRef.current) / 1000)
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, status, loading, isPaused, currentQuestion, questionNumber]);

  // --- Pause/Resume: Save CAT state to localStorage when paused ---
  useEffect(() => {
    if (isPaused && currentQuestion && status !== 'completed') {
      const stateToSave = {
        currentQuestion, theta, se, questionNumber, confidence,
        testType, status,
        timeLeft,
        questionTimeSpent,
        answer, selectedOptions, fillBlankAnswer,
        dragSourceItems, dragAnswerItems,
        matrixAnswers, clozeAnswers,
        hotspotAnswer, bowtieAnswers, highlightAnswer,
        caseIndex, caseAnswers,
        activeCaseTabByQuestion, caseDragSourceItems, caseDragAnswerItems,
        markedQuestions,
        savedAt: Date.now()
      };
      try {
        localStorage.setItem('nclex-cat-session-state', JSON.stringify(stateToSave));
      } catch (e) {
        console.warn('Failed to save CAT state:', e);
      }
    }
  }, [isPaused, currentQuestion, theta, se, questionNumber, confidence,
      testType, status, timeLeft, answer, selectedOptions, fillBlankAnswer,
      dragSourceItems, dragAnswerItems, matrixAnswers, clozeAnswers,
      hotspotAnswer, bowtieAnswers, highlightAnswer,
      caseIndex, caseAnswers, activeCaseTabByQuestion,
      caseDragSourceItems, caseDragAnswerItems, markedQuestions]);

  // --- Pause/Resume: Clear saved CAT state when test completes ---
  useEffect(() => {
    if (status === 'completed') {
      localStorage.removeItem('nclex-cat-session-state');
    }
  }, [status]);

  // ── Periodic timer save to server (every 30s) ──
  // Syncs the remaining session time to the server so that on resume
  // (after refresh, browser close, or pause), the correct timeLeft is
  // restored instead of resetting to the full 5-hour limit.
  // Also fires immediately when the user pauses or resumes.
  const saveTimerToServer = useRef(null);
  saveTimerToServer.current = async (overridePaused) => {
    if (status === 'completed' || loading) return;
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      await axios.post('/api/student/cat/save-timer', {
        timeLeft: Math.max(0, Math.floor(timeLeft || 0)),
        paused: typeof overridePaused === 'boolean' ? overridePaused : isPaused,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      // Silent fail — don't disrupt the test for a timer-save issue
      console.warn('[CatSession] save-timer failed:', err?.message);
    }
  };

  // Every 30 seconds while the test is active, persist the timer
  useEffect(() => {
    if (status === 'completed' || loading) return;
    const interval = setInterval(() => {
      saveTimerToServer.current();
    }, 30000);
    return () => clearInterval(interval);
  }, [status, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save timer immediately on pause/resume (so the server knows whether to
  // count elapsed wall-clock time on the next resume)
  useEffect(() => {
    if (status === 'completed' || loading) return;
    saveTimerToServer.current(isPaused);
  }, [isPaused]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save timer on beforeunload (browser close / refresh) via sendBeacon
  useEffect(() => {
    if (status === 'completed') return;
    const handleBeforeUnload = () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const payload = JSON.stringify({
          timeLeft: Math.max(0, Math.floor(timeLeft || 0)),
          paused: isPaused,
        });
        const blob = new Blob([payload], { type: 'application/json' });
        // sendBeacon can't set headers — auth via query string (server allows it
        // for this route only via protect middleware, which reads token from
        // header OR query for sendBeacon compat)
        navigator.sendBeacon(
          `/api/student/cat/save-timer?token=${encodeURIComponent(token)}`,
          blob
        );
      } catch (err) {
        // ignore — best-effort save
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [status, timeLeft, isPaused]); // eslint-disable-line react-hooks/exhaustive-deps

  // Initialize drag-drop when question changes
  useEffect(() => {
    if (currentQuestion && currentQuestion.type === 'drag-drop') {
      const shuffled = [...currentQuestion.options].sort(() => Math.random() - 0.5);
      const items = shuffled.map((text, idx) => ({ id: `item-${idx}-${Date.now()}`, text }));
      setDragSourceItems(items);
      setDragAnswerItems([]);
    }
  }, [currentQuestion?._id]);

  // Initialize case study drag-drop
  useEffect(() => {
    if (currentQuestion?.type === 'case-study') {
      const subQ = currentQuestion.questions?.[caseIndex];
      if (subQ?.type === 'drag-drop') {
        const key = `${currentQuestion._id}-${subQ._id}`;
        if (!caseDragSourceItems[key]) {
          const shuffled = [...subQ.options].sort(() => Math.random() - 0.5);
          const items = shuffled.map((text, idx) => ({ id: `case-item-${idx}-${Date.now()}`, text }));
          setCaseDragSourceItems(prev => ({ ...prev, [key]: items }));
          setCaseDragAnswerItems(prev => ({ ...prev, [key]: [] }));
        }
      }
    }
  }, [currentQuestion?._id, caseIndex]);

  // Reset answer state when question changes
  useEffect(() => {
    setAnswer(null);
    setSelectedOptions([]);
    setFillBlankAnswer('');
    setMatrixAnswers([]);
    setClozeAnswers({});
    setHotspotAnswer('');
    setBowtieAnswers({});
    setHighlightAnswer('');
    setCaseIndex(0);
    setCaseAnswers({});
    setCaseDragSourceItems({});
    setCaseDragAnswerItems({});
    setActiveCaseTabByQuestion({});
    // Timer is a 5-hour SESSION total — no per-question reset.
    // Just reset the per-question start time tracker for analytics.
    questionStartTimeRef.current = Date.now();
    setIsPaused(false);
    setError('');
    setIsCorrect(null);
  }, [currentQuestion?._id]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const formatTheta = (value) => {
    if (value === null || value === undefined || value === Infinity || value === -Infinity) return 'N/A';
    return value.toFixed(2);
  };

  // Get the user's current answer in the format expected by the backend
  const getCurrentUserAnswer = () => {
    if (!currentQuestion) return null;

    if (currentQuestion.type === 'case-study') {
      // For case studies, we need to submit all sub-question answers
      const subQ = currentQuestion.questions[caseIndex];
      if (!subQ) return null;
      return caseAnswers[subQ._id] || null;
    }

    switch (currentQuestion.type) {
      case 'multiple-choice':
      case 'mcq':
        return answer;
      case 'sata':
        return selectedOptions.length > 0 ? selectedOptions : null;
      case 'fill-blank':
        return fillBlankAnswer.trim() || null;
      case 'drag-drop':
        return dragAnswerItems.length > 0 ? dragAnswerItems.map(item => item.text).join('|') : null;
      case 'matrix':
        return matrixAnswers.length > 0 ? matrixAnswers : null;
      case 'hotspot':
        return hotspotAnswer || null;
      case 'cloze-dropdown':
        return Object.keys(clozeAnswers).length > 0 ? clozeAnswers : null;
      case 'bowtie':
        return (bowtieAnswers.actionLeft || bowtieAnswers.actionRight || bowtieAnswers.condition) ? bowtieAnswers : null;
      case 'highlight':
        return highlightAnswer || null;
      default:
        return answer;
    }
  };

  // Check if the current answer is valid for submission
  const hasValidAnswer = () => {
    if (!currentQuestion) return false;

    if (currentQuestion.type === 'case-study') {
      // ALL sub-questions must have answers before submitting
      return currentQuestion.questions.every(
        subQ => caseAnswers[subQ._id] !== undefined && caseAnswers[subQ._id] !== null
          && String(caseAnswers[subQ._id]).trim() !== ''
          && !(Array.isArray(caseAnswers[subQ._id]) && caseAnswers[subQ._id].length === 0)
          && !(typeof caseAnswers[subQ._id] === 'object' && !Array.isArray(caseAnswers[subQ._id]) && Object.keys(caseAnswers[subQ._id]).length === 0)
      );
    }

    const ans = getCurrentUserAnswer();
    if (ans === null || ans === undefined) return false;
    if (typeof ans === 'string' && ans.trim() === '') return false;
    if (Array.isArray(ans) && ans.length === 0) return false;
    if (typeof ans === 'object' && !Array.isArray(ans) && Object.keys(ans).length === 0) return false;
    return true;
  };

  // Submit answer
  const submitAnswerWithCurrent = async () => {
    if (!currentQuestion) return;

    // Calculate time spent on this question
    const timeSpentSeconds = Math.round((Date.now() - questionStartTimeRef.current) / 1000);

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (currentQuestion.type === 'case-study') {
        // Submit ALL sub-question answers for the case study at once
        const subQuestionAnswers = currentQuestion.questions.map(subQ => ({
          subQuestionId: subQ._id,
          answer: caseAnswers[subQ._id] || ''
        }));

        const response = await axios.post('/api/student/cat/answer', {
          questionId: currentQuestion._id,
          subQuestionAnswers,
          timeSpentSeconds
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // Evaluate each sub-question client-side for display
        let anyPartial = false;
        let allCorrect = true;
        for (const subQ of currentQuestion.questions) {
          const subResult = handleCatResponseForSub(subQ);
          if (subResult === 'partial') anyPartial = true;
          else if (subResult !== true) allCorrect = false;
        }
        setIsCorrect(allCorrect ? true : (anyPartial ? 'partial' : false));

        // Handle server response (next question or completed)
        if (response.data.status === 'completed') {
          // Finalize proctoring (upload recording + final snapshot)
          if (proctor.active) {
            try { await proctor.finalize(); } catch (e) { console.warn('[proctoring] finalize failed:', e?.message); }
          }
          if (response.data.result?._id) {
            localStorage.removeItem('nclex-cat-session-state');
            setIsCatSubmitting(true);
            setTimeout(() => {
              navigate(`/test-review/${response.data.result._id}`);
            }, 2000);
          }
          return;
        } else {
          setCurrentQuestion(response.data.question);
          setQuestionNumber(response.data.questionNumber);
          setTheta(response.data.theta);
          setSe(response.data.se);
          if (response.data.confidence) setConfidence(response.data.confidence);
          questionStartTimeRef.current = Date.now(); // Reset per-question timer
          setLoading(false);
        }
      } else {
        const userAnswer = getCurrentUserAnswer();
        const response = await axios.post('/api/student/cat/answer', {
          questionId: currentQuestion._id,
          answer: userAnswer,
          timeSpentSeconds,
          proctoring: {
            violations: proctor.violations,
            warningLevel: proctor.warningLevel,
            snapshotCount: proctor.snapshotCount,
            faceVerified: proctor.faceVerified
          }
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // If the test is completed, finalize proctoring (upload recording + final snapshot)
        if (response.data.status === 'completed' && proctor.active) {
          try { await proctor.finalize(); } catch (e) { console.warn('[proctoring] finalize failed:', e?.message); }
        }

        handleCatResponse(response);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit answer');
      setLoading(false);
    }
  };

  // Evaluate a single sub-question client-side (returns true/false/'partial')
  const handleCatResponseForSub = (subQ) => {
    const correctAnswer = subQ.correctAnswer;

    if (subQ.type === 'sata') {
      const userAns = caseAnswers[subQ._id] || [];
      const correctArr = Array.isArray(correctAnswer)
        ? correctAnswer.map(v => normalizeCATLetter(v)).filter(Boolean)
        : String(correctAnswer || '').includes(',')
          ? String(correctAnswer).split(',').map(v => normalizeCATLetter(v.trim())).filter(Boolean)
          : /^[A-Za-z]+$/.test(String(correctAnswer || ''))
            ? String(correctAnswer).toUpperCase().split('').filter(c => /[A-Z]/.test(c))
            : [normalizeCATLetter(correctAnswer)].filter(Boolean);
      const userArr = (Array.isArray(userAns) ? userAns : [userAns]).map(v => normalizeCATLetter(v)).filter(Boolean);
      const correctSet = new Set(correctArr.map(c => c.toUpperCase()));
      const userSet = new Set(userArr.map(c => c.toUpperCase()));
      // Proportional scoring with negative marking
      const correctPicked = [...userSet].filter(c => correctSet.has(c)).length;
      const wrongPicked = [...userSet].filter(c => !correctSet.has(c)).length;
      const totalCorrect = correctSet.size || 1;
      const earned = Math.max(0, correctPicked - wrongPicked) / totalCorrect;
      if (earned >= 1) return true;
      if (earned > 0) return 'partial';
      return false;
    } else if (subQ.type === 'fill-blank') {
      const userAns = caseAnswers[subQ._id] || '';
      const acceptable = String(correctAnswer).split(';').map(a => a.trim().toLowerCase());
      return acceptable.includes(String(userAns).trim().toLowerCase());
    } else if (subQ.type === 'drag-drop') {
      const key = `${currentQuestion._id}-${subQ._id}`;
      const userAns = (caseDragAnswerItems[key] || []).map(item => item.text).join('|');
      return userAns === String(correctAnswer);
    } else if (subQ.type === 'matrix') {
      const userAns = caseAnswers[subQ._id] || [];
      const rows = subQ.matrixRows || [];
      if (Array.isArray(userAns) && rows.length > 0) {
        let totalCorrect = 0;
        let totalCells = 0;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          let correctCols = Array.isArray(row.correctColumns) && row.correctColumns.length > 0
            ? row.correctColumns
            : (row.correctColumn !== undefined ? [row.correctColumn] : []);
          totalCells += correctCols.length;
          const userCols = Array.isArray(userAns[i]) ? userAns[i] : (userAns[i] !== undefined ? [userAns[i]] : []);
          totalCorrect += userCols.filter(c => correctCols.includes(c)).length;
        }
        return totalCells > 0 && totalCorrect === totalCells;
      }
      return false;
    } else if (subQ.type === 'hotspot') {
      const userAns = caseAnswers[subQ._id] || '';
      return String(userAns).trim() === String(correctAnswer).trim();
    } else if (subQ.type === 'cloze-dropdown') {
      const userAns = caseAnswers[subQ._id] || {};
      if (typeof correctAnswer === 'object' && correctAnswer !== null) {
        return Object.keys(correctAnswer).every(key =>
          String(userAns?.[key] || '').trim() === String(correctAnswer[key] || '').trim()
        );
      }
      return false;
    } else if (subQ.type === 'bowtie') {
      const userAns = caseAnswers[subQ._id] || {};
      if (typeof correctAnswer === 'object' && typeof userAns === 'object') {
        return ['condition', 'actionLeft', 'actionRight', 'parameterLeft', 'parameterRight'].every(
          key => String(userAns?.[key] || '').trim() === String(correctAnswer?.[key] || '').trim()
        );
      }
      return false;
    } else if (subQ.type === 'highlight') {
      const userAns = caseAnswers[subQ._id] || '';
      const correctOptions = String(correctAnswer).split('|').map(a => a.trim().toLowerCase());
      return correctOptions.includes(String(userAns).trim().toLowerCase());
    } else {
      // MCQ
      const userAns = caseAnswers[subQ._id] || '';
      const normalizedUser = normalizeCATLetter(userAns);
      const normalizedCorrect = normalizeCATLetter(correctAnswer);
      return normalizedUser !== '' && normalizedUser === normalizedCorrect;
    }
  };

  // Update the ref so the proctoring hook's onAutoSubmit callback can call
  // the latest version of submitAnswerWithCurrent (avoids stale closure).
  submitAnswerRef.current = submitAnswerWithCurrent;

  const handleCatResponse = (response, subQ = null) => {
    const question = subQ || currentQuestion;
    const correctAnswer = question.correctAnswer;
    let wasCorrect = false;

    if (question.type === 'sata') {
      const userAns = subQ ? (caseAnswers[subQ._id] || []) : selectedOptions;
      // Parse correct answer (array or string)
      const correctArr = Array.isArray(correctAnswer)
        ? correctAnswer.map(v => normalizeCATLetter(v)).filter(Boolean)
        : String(correctAnswer || '').includes(',')
          ? String(correctAnswer).split(',').map(v => normalizeCATLetter(v.trim())).filter(Boolean)
          : /^[A-Za-z]+$/.test(String(correctAnswer || ''))
            ? String(correctAnswer).toUpperCase().split('').filter(c => /[A-Z]/.test(c))
            : [normalizeCATLetter(correctAnswer)].filter(Boolean);
      // Parse user answer
      const userArr = (Array.isArray(userAns) ? userAns : [userAns]).map(v => normalizeCATLetter(v)).filter(Boolean);
      const correctSet = new Set(correctArr.map(c => c.toUpperCase()));
      const userSet = new Set(userArr.map(c => c.toUpperCase()));
      // Proportional scoring with negative marking
      const correctPicked = [...userSet].filter(c => correctSet.has(c)).length;
      const wrongPicked = [...userSet].filter(c => !correctSet.has(c)).length;
      const totalCorrect = correctSet.size || 1;
      const earned = Math.max(0, correctPicked - wrongPicked) / totalCorrect;
      if (earned >= 1) wasCorrect = true;
      else if (earned > 0) wasCorrect = 'partial';
      else wasCorrect = false;
    } else if (question.type === 'fill-blank') {
      const userAns = subQ ? (caseAnswers[subQ._id] || '') : fillBlankAnswer;
      const acceptable = String(correctAnswer).split(';').map(a => a.trim().toLowerCase());
      wasCorrect = acceptable.includes(String(userAns).trim().toLowerCase());
    } else if (question.type === 'drag-drop') {
      const userAns = subQ
        ? ((caseDragAnswerItems[`${currentQuestion._id}-${subQ._id}`] || []).map(item => item.text).join('|'))
        : dragAnswerItems.map(item => item.text).join('|');
      wasCorrect = userAns === String(correctAnswer);
    } else if (question.type === 'matrix') {
      const userAns = subQ ? (caseAnswers[subQ._id] || []) : matrixAnswers;
      const rows = question.matrixRows || [];
      if (Array.isArray(userAns) && rows.length > 0) {
        let totalCorrect = 0;
        let totalCells = 0;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          let correctCols = Array.isArray(row.correctColumns) && row.correctColumns.length > 0
            ? row.correctColumns
            : (row.correctColumn !== undefined ? [row.correctColumn] : []);
          totalCells += correctCols.length;
          const userCols = Array.isArray(userAns[i]) ? userAns[i] : (userAns[i] !== undefined ? [userAns[i]] : []);
          totalCorrect += userCols.filter(c => correctCols.includes(c)).length;
        }
        wasCorrect = totalCells > 0 && totalCorrect === totalCells;
      }
    } else if (question.type === 'hotspot') {
      const userAns = subQ ? (caseAnswers[subQ._id] || '') : hotspotAnswer;
      wasCorrect = String(userAns).trim() === String(correctAnswer).trim();
    } else if (question.type === 'cloze-dropdown') {
      const userAns = subQ ? (caseAnswers[subQ._id] || {}) : clozeAnswers;
      if (typeof correctAnswer === 'object' && correctAnswer !== null) {
        wasCorrect = Object.keys(correctAnswer).every(key =>
          String(userAns?.[key] || '').trim() === String(correctAnswer[key] || '').trim()
        );
      }
    } else if (question.type === 'bowtie') {
      const userAns = subQ ? (caseAnswers[subQ._id] || {}) : bowtieAnswers;
      if (typeof correctAnswer === 'object' && typeof userAns === 'object') {
        wasCorrect = ['condition', 'actionLeft', 'actionRight', 'parameterLeft', 'parameterRight'].every(
          key => String(userAns?.[key] || '').trim() === String(correctAnswer?.[key] || '').trim()
        );
      }
    } else if (question.type === 'highlight') {
      const userAns = subQ ? (caseAnswers[subQ._id] || '') : highlightAnswer;
      const correctOptions = String(correctAnswer).split('|').map(a => a.trim().toLowerCase());
      wasCorrect = correctOptions.includes(String(userAns).trim().toLowerCase());
    } else {
      // MCQ — use letter normalization like the server
      const userAns = subQ ? (caseAnswers[subQ._id] || '') : answer;
      const normalizedUser = normalizeCATLetter(userAns);
      const normalizedCorrect = normalizeCATLetter(correctAnswer);
      wasCorrect = normalizedUser !== '' && normalizedUser === normalizedCorrect;
    }

    setIsCorrect(wasCorrect);

    // CAT: no rationale during exam — proceed immediately to next question or review
    if (response.data.status === 'completed') {
      // Show submission spinner before navigating to review
      if (response.data.result?._id) {
        localStorage.removeItem('nclex-cat-session-state');
        setIsCatSubmitting(true);
        setTimeout(() => {
          navigate(`/test-review/${response.data.result._id}`);
        }, 2000);
      }
      return;
    } else {
      setCurrentQuestion(response.data.question);
      setQuestionNumber(response.data.questionNumber);
      setTheta(response.data.theta);
      setSe(response.data.se);
      if (response.data.confidence) setConfidence(response.data.confidence);
      questionStartTimeRef.current = Date.now(); // Reset per-question timer
    }

    setLoading(false);
  };

  const submitAnswer = () => {
    if (loading) return;
    if (!hasValidAnswer()) {
      setError('Please select an answer before submitting.');
      return;
    }
    submitAnswerWithCurrent();
  };

  // Toggle mark for review
  const toggleMarkReview = () => {
    if (!currentQuestion) return;
    const qId = currentQuestion._id;
    setMarkedQuestions(prev =>
      prev.includes(qId) ? prev.filter(id => id !== qId) : [...prev, qId]
    );
  };

  // Navigation
  const goToDashboard = () => navigate('/dashboard');
  const goToReview = () => {
    if (result?._id) navigate(`/test-review/${result._id}`);
  };

  const handleExitSession = async () => {
    const label = testType === 'assessment' ? 'assessment' : 'CAT';
    const shouldExit = window.confirm(`Exit this ${label} session? Your progress will be saved and you can review your answers.`);
    if (shouldExit) {
      localStorage.removeItem('nclex-cat-session-state');
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const response = await axios.post('/api/student/cat/exit', {}, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.data?.testResultId) {
          navigate(`/test-review/${response.data.testResultId}`);
          return;
        }
      } catch (err) {
        console.warn('CAT exit API failed:', err);
      }
      setLoading(false);
      navigate('/dashboard');
    }
  };

  const togglePause = () => {
    if (status === 'completed' || loading) return;
    setShowCalculator(false);
    setIsPaused(prev => !prev);
  };

  // Case study navigation
  const handleCaseNext = () => {
    if (!currentQuestion || currentQuestion.type !== 'case-study') return;
    if (caseIndex < currentQuestion.questions.length - 1) {
      setCaseIndex(caseIndex + 1);
      // Reset sub-question answer state
      setCaseDragSourceItems(prev => {
        const subQ = currentQuestion.questions[caseIndex + 1];
        if (subQ?.type === 'drag-drop') {
          const key = `${currentQuestion._id}-${subQ._id}`;
          if (!prev[key]) {
            const shuffled = [...subQ.options].sort(() => Math.random() - 0.5);
            const items = shuffled.map((text, idx) => ({ id: `case-item-${idx}-${Date.now()}`, text }));
            return { ...prev, [key]: items };
          }
        }
        return prev;
      });
    }
  };

  const handleCasePrev = () => {
    if (!currentQuestion || currentQuestion.type !== 'case-study') return;
    if (caseIndex > 0) {
      setCaseIndex(caseIndex - 1);
    }
  };

  // Drag handlers - Two box system
  const handleDragStart = (e, index, source) => {
    e.dataTransfer.setData('text/plain', index.toString());
    e.dataTransfer.setData('source', source);
  };
  // handleDragOver used inline below; declared here for clarity
  // const handleDragOver = (e) => e.preventDefault();

  const handleDropToSource = (e) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    const fromSource = e.dataTransfer.getData('source');
    if (fromSource === 'answer') {
      const item = dragAnswerItems[dragIndex];
      if (item) {
        setDragSourceItems(prev => [...prev, item]);
        setDragAnswerItems(prev => prev.filter((_, i) => i !== dragIndex));
      }
    }
  };

  const handleDropToAnswer = (e, dropIndex = -1) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    const fromSource = e.dataTransfer.getData('source');
    if (fromSource === 'source') {
      const item = dragSourceItems[dragIndex];
      if (item) {
        const newAnswerItems = dropIndex >= 0
          ? [...dragAnswerItems.slice(0, dropIndex), item, ...dragAnswerItems.slice(dropIndex)]
          : [...dragAnswerItems, item];
        setDragAnswerItems(newAnswerItems);
        setDragSourceItems(prev => prev.filter((_, i) => i !== dragIndex));
      }
    } else if (fromSource === 'answer') {
      if (dragIndex === dropIndex) return;
      const newItems = [...dragAnswerItems];
      const [removed] = newItems.splice(dragIndex, 1);
      if (dropIndex >= 0) newItems.splice(dropIndex, 0, removed);
      else newItems.push(removed);
      setDragAnswerItems(newItems);
    }
  };

  // Case study drag handlers
  const handleCaseDragStart = (key, e, index, source) => {
    e.dataTransfer.setData('text/plain', index.toString());
    e.dataTransfer.setData('dragKey', key);
    e.dataTransfer.setData('source', source);
  };
  // handleCaseDragOver used inline below
  // const handleCaseDragOver = (e) => e.preventDefault();

  // ── Tap-to-move handlers (mobile-friendly fallback for HTML5 drag-and-drop) ──
  // HTML5 draggable doesn't fire on touch devices. These click handlers let
  // mobile users tap an item in source → moves it to answer; tap an item in
  // answer → moves it back to source. Up/down arrows handle reordering.
  // NOTE: Like the existing drag handlers, we only update local state here.
  // The actual answer submission reads from dragAnswerItems when "Submit" is clicked.
  const handleItemClick = (index, source) => {
    if (loading) return;
    if (source === 'source') {
      const item = dragSourceItems[index];
      if (!item) return;
      const newAnswerItems = [...dragAnswerItems, item];
      setDragAnswerItems(newAnswerItems);
      setDragSourceItems(prev => prev.filter((_, i) => i !== index));
    } else if (source === 'answer') {
      const item = dragAnswerItems[index];
      if (!item) return;
      setDragSourceItems(prev => [...prev, item]);
      const newAnswerItems = dragAnswerItems.filter((_, i) => i !== index);
      setDragAnswerItems(newAnswerItems);
    }
  };

  const handleAnswerMoveUp = (index) => {
    if (loading || index === 0) return;
    const newItems = [...dragAnswerItems];
    [newItems[index - 1], newItems[index]] = [newItems[index], newItems[index - 1]];
    setDragAnswerItems(newItems);
  };

  const handleAnswerMoveDown = (index) => {
    if (loading || index === dragAnswerItems.length - 1) return;
    const newItems = [...dragAnswerItems];
    [newItems[index + 1], newItems[index]] = [newItems[index], newItems[index + 1]];
    setDragAnswerItems(newItems);
  };

  // Case-study tap-to-move handlers
  const handleCaseItemClick = (key, index, source) => {
    if (loading) return;
    const sourceItems = caseDragSourceItems[key] || [];
    const answerItems = caseDragAnswerItems[key] || [];
    if (source === 'source') {
      const item = sourceItems[index];
      if (!item) return;
      const newAnswerItems = [...answerItems, item];
      setCaseDragAnswerItems(prev => ({ ...prev, [key]: newAnswerItems }));
      setCaseDragSourceItems(prev => ({ ...prev, [key]: prev[key].filter((_, i) => i !== index) }));
      handleCaseAnswer(key, newAnswerItems.map(i => i.text).join('|'));
    } else if (source === 'answer') {
      const item = answerItems[index];
      if (!item) return;
      setCaseDragSourceItems(prev => ({ ...prev, [key]: [...(prev[key] || []), item] }));
      const newAnswerItems = answerItems.filter((_, i) => i !== index);
      setCaseDragAnswerItems(prev => ({ ...prev, [key]: newAnswerItems }));
      handleCaseAnswer(key, newAnswerItems.map(i => i.text).join('|'));
    }
  };

  const handleCaseAnswerMoveUp = (key, index) => {
    if (loading || index === 0) return;
    const answerItems = caseDragAnswerItems[key] || [];
    const newItems = [...answerItems];
    [newItems[index - 1], newItems[index]] = [newItems[index], newItems[index - 1]];
    setCaseDragAnswerItems(prev => ({ ...prev, [key]: newItems }));
    handleCaseAnswer(key, newItems.map(i => i.text).join('|'));
  };

  const handleCaseAnswerMoveDown = (key, index) => {
    if (loading) return;
    const answerItems = caseDragAnswerItems[key] || [];
    if (index >= answerItems.length - 1) return;
    const newItems = [...answerItems];
    [newItems[index + 1], newItems[index]] = [newItems[index], newItems[index + 1]];
    setCaseDragAnswerItems(prev => ({ ...prev, [key]: newItems }));
    handleCaseAnswer(key, newItems.map(i => i.text).join('|'));
  };

  const handleCaseDropToSource = (key, e) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    const dragKey = e.dataTransfer.getData('dragKey');
    const fromSource = e.dataTransfer.getData('source');
    if (dragKey !== key || fromSource !== 'answer') return;
    const answerItems = caseDragAnswerItems[key] || [];
    const item = answerItems[dragIndex];
    if (item) {
      setCaseDragSourceItems(prev => ({ ...prev, [key]: [...(prev[key] || []), item] }));
      setCaseDragAnswerItems(prev => ({ ...prev, [key]: answerItems.filter((_, i) => i !== dragIndex) }));
      const subQ = currentQuestion.questions[caseIndex];
      if (subQ) {
        const newAnswerItems = answerItems.filter((_, i) => i !== dragIndex);
        setCaseAnswers(prev => ({ ...prev, [subQ._id]: newAnswerItems.map(i => i.text).join('|') }));
      }
    }
  };

  const handleCaseDropToAnswer = (key, e, dropIndex = -1) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    const dragKey = e.dataTransfer.getData('dragKey');
    const fromSource = e.dataTransfer.getData('source');
    if (dragKey !== key) return;
    const sourceItems = caseDragSourceItems[key] || [];
    const answerItems = caseDragAnswerItems[key] || [];
    if (fromSource === 'source') {
      const item = sourceItems[dragIndex];
      if (item) {
        const newAnswerItems = dropIndex >= 0
          ? [...answerItems.slice(0, dropIndex), item, ...answerItems.slice(dropIndex)]
          : [...answerItems, item];
        setCaseDragAnswerItems(prev => ({ ...prev, [key]: newAnswerItems }));
        setCaseDragSourceItems(prev => ({ ...prev, [key]: sourceItems.filter((_, i) => i !== dragIndex) }));
        const subQ = currentQuestion.questions[caseIndex];
        if (subQ) {
          setCaseAnswers(prev => ({ ...prev, [subQ._id]: newAnswerItems.map(i => i.text).join('|') }));
        }
      }
    } else if (fromSource === 'answer') {
      if (dragIndex === dropIndex) return;
      const newItems = [...answerItems];
      const [removed] = newItems.splice(dragIndex, 1);
      if (dropIndex >= 0) newItems.splice(dropIndex, 0, removed);
      else newItems.push(removed);
      setCaseDragAnswerItems(prev => ({ ...prev, [key]: newItems }));
      const subQ = currentQuestion.questions[caseIndex];
      if (subQ) {
        setCaseAnswers(prev => ({ ...prev, [subQ._id]: newItems.map(i => i.text).join('|') }));
      }
    }
  };

  // Handle case answer
  const handleCaseAnswer = (subQId, answer) => {
    setCaseAnswers(prev => ({ ...prev, [subQId]: answer }));
  };

  // Get question type label
  const getTypeLabel = (type) => {
    const labels = {
      'multiple-choice': 'Multiple Choice',
      'mcq': 'Multiple Choice',
      'sata': 'Select All That Apply',
      'fill-blank': 'Fill in the Blank',
      'drag-drop': 'Ordered Response',
      'hotspot': 'Hotspot',
      'matrix': 'Matrix',
      'bowtie': 'Bowtie',
      'cloze-dropdown': 'Cloze Dropdown',
      'highlight': 'Highlight',
      'case-study': 'Case Study',
    };
    return labels[type] || type || '';
  };

  // Short question ID
  const getShortId = (id) => {
    if (!id) return '';
    return `Q-${String(id).substring(0, 8)}`;
  };

  // ========================
  // CAT SUBMISSION LOADING STATE
  // ========================
  if (isCatSubmitting) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #f0fdfa 100%)' }}>
        <div style={{ textAlign: 'center', maxWidth: '420px', padding: '20px' }}>
          <div style={{
            width: '80px', height: '80px', margin: '0 auto 28px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #059669, #10b981)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(5, 150, 105, 0.3)',
          }}>
            <i className="fas fa-check" style={{ fontSize: '2rem', color: '#fff' }}></i>
          </div>
          <div style={{
            width: '48px', height: '48px', margin: '0 auto 24px',
            position: 'relative',
          }}>
            <div style={{
              width: '100%', height: '100%',
              border: '4px solid #e5e7eb',
              borderTop: '4px solid #059669',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}></div>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          </div>
          <h3 style={{ color: '#065f46', fontSize: '1.3rem', fontWeight: 700, marginBottom: '10px' }}>
            Your test has been submitted successfully
          </h3>
          <p style={{ color: '#6b7280', fontSize: '1rem', lineHeight: 1.6 }}>
            Kindly hold on while the review page loads
          </p>
        </div>
      </div>
    );
  }

  // ========================
  // COMPLETED STATE
  // ========================
  if (status === 'completed' && result) {
    const passed = result.passed;
    const earnedPoints = result.earnedPoints ?? result.score ?? 0;
    const totalPoints = result.totalPoints ?? result.totalQuestions ?? 1;
    const percentage = result.percentage || (totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0);
    const isAssessment = testType === 'assessment';
    const correctCount = (result.answers || []).filter(a => a.isCorrect === true).length;
    const incorrectCount = (result.answers || []).filter(a => a.isCorrect !== true).length;
    const partialCount = (result.answers || []).filter(a => a.isCorrect === 'partial').length;
    const confidenceResult = result.confidence || null;

    return (
      <div className="cat-session-container" style={{
        minHeight: '100vh',
        background: isAssessment
          ? 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)'
          : passed
            ? 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)'
            : 'linear-gradient(135deg, #fef2f2 0%, #fecaca 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>
        <div style={{
          background: '#fff',
          borderRadius: '16px',
          padding: '40px',
          maxWidth: isAssessment ? '560px' : '600px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
        }}>
          {/* Assessment: Speedometer Gauge */}
          {isAssessment && (
            <div style={{ marginBottom: '24px' }}>
              <AssessmentGauge percentage={percentage} />
            </div>
          )}

          {/* Non-Assessment: Icon */}
          {!isAssessment && (
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: passed ? '#10b981' : '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}>
              <i className={`fas ${passed ? 'fa-check' : 'fa-times'}`} style={{ fontSize: '40px', color: '#fff' }}></i>
            </div>
          )}

          <h1 style={{ fontSize: '28px', marginBottom: '8px', color: passed ? '#059669' : '#dc2626' }}>
            {isAssessment ? 'Assessment Complete' : (passed ? 'PASSED' : 'NOT PASSED')}
          </h1>

          <p style={{ color: '#6b7280', marginBottom: '28px', fontSize: '16px' }}>
            {isAssessment
              ? `${result.totalQuestions} Questions Answered`
              : 'CAT Adaptive Test Complete'}
          </p>

          {/* Points summary */}
          <div style={{ padding: '14px 18px', background: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <i className="fas fa-star" style={{ color: '#f59e0b', fontSize: '0.9rem' }}></i>
            <span style={{ fontWeight: 700, color: '#16a34a', fontSize: '1.1rem' }}>{earnedPoints}</span>
            <span style={{ color: '#6b7280', fontSize: '0.9rem' }}>/</span>
            <span style={{ fontWeight: 600, color: '#6b7280', fontSize: '1.1rem' }}>{totalPoints}</span>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>points</span>
            {partialCount > 0 && (
              <span style={{ marginLeft: '12px', padding: '2px 10px', background: '#fef3c7', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600, color: '#92400e' }}>
                {partialCount} partial
              </span>
            )}
          </div>

          {/* Stats grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '28px' }}>
            <div style={{ padding: '16px', background: '#f0fdf4', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#16a34a' }}>
                {earnedPoints}<span style={{ fontSize: '1rem', fontWeight: 500, color: '#94a3b8' }}>/{totalPoints}</span>
              </div>
              <div style={{ color: '#16a34a', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Points Earned</div>
            </div>
            <div style={{ padding: '16px', background: '#fef2f2', borderRadius: '12px', border: '1px solid #fecaca' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#dc2626' }}>
                {Math.max(0, totalPoints - earnedPoints)}
              </div>
              <div style={{ color: '#dc2626', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Points Lost</div>
            </div>
            {!isAssessment && (
              <>
                <div style={{ padding: '16px', background: '#f5f3ff', borderRadius: '12px', border: '1px solid #e9d5ff' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#7c3aed' }}>
                    {formatTheta(result.theta)}
                  </div>
                  <div style={{ color: '#7c3aed', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Ability (&theta;)</div>
                </div>
                <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#6b7280' }}>
                    {formatTheta(result.se)}
                  </div>
                  <div style={{ color: '#6b7280', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Std. Error</div>
                </div>
              </>
            )}
            {isAssessment && (
              <div style={{ padding: '16px', background: '#eff6ff', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#2563eb' }}>
                  {percentage}%
                </div>
                <div style={{ color: '#2563eb', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Score</div>
              </div>
            )}
          </div>

          {/* Theta/SE for assessment in a secondary row */}
          {isAssessment && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '28px' }}>
              <div style={{ padding: '16px', background: '#f5f3ff', borderRadius: '12px', border: '1px solid #e9d5ff' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#7c3aed' }}>
                  {formatTheta(result.theta)}
                </div>
                <div style={{ color: '#7c3aed', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Ability (&theta;)</div>
              </div>
              <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#6b7280' }}>
                  {formatTheta(result.se)}
                </div>
                <div style={{ color: '#6b7280', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Std. Error</div>
              </div>
              <div style={{
                padding: '16px',
                background: confidenceResult?.percentage >= 80 ? '#f0fdf4' : confidenceResult?.percentage >= 60 ? '#fffbeb' : '#fef2f2',
                borderRadius: '12px',
                border: confidenceResult?.percentage >= 80 ? '1px solid #bbf7d0' : confidenceResult?.percentage >= 60 ? '1px solid #fde68a' : '1px solid #fecaca'
              }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: confidenceResult?.percentage >= 80 ? '#16a34a' : confidenceResult?.percentage >= 60 ? '#d97706' : '#dc2626' }}>
                  {confidenceResult?.level || 'N/A'}
                </div>
                <div style={{ color: '#6b7280', marginTop: '4px', fontSize: '0.8rem', fontWeight: 500 }}>Confidence Level</div>
              </div>
            </div>
          )}

          {/* Confidence for non-assessment CAT */}
          {!isAssessment && confidenceResult?.level && (
            <div style={{ padding: '14px 18px', background: confidenceResult?.percentage >= 80 ? '#f0fdf4' : confidenceResult?.percentage >= 60 ? '#fffbeb' : '#fef2f2', borderRadius: '10px', border: confidenceResult?.percentage >= 80 ? '1px solid #bbf7d0' : confidenceResult?.percentage >= 60 ? '1px solid #fde68a' : '1px solid #fecaca', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <i className="fas fa-shield-halved" style={{ fontSize: '0.9rem', color: confidenceResult?.percentage >= 80 ? '#16a34a' : confidenceResult?.percentage >= 60 ? '#d97706' : '#dc2626' }}></i>
              <span style={{ fontWeight: 700, color: confidenceResult?.percentage >= 80 ? '#16a34a' : confidenceResult?.percentage >= 60 ? '#d97706' : '#dc2626', fontSize: '1.1rem' }}>{confidenceResult.level}</span>
              <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>Confidence Level</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              onClick={goToReview}
              style={{
                padding: '14px 32px',
                background: '#059669',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Review Answers
            </button>
            <button
              onClick={goToDashboard}
              style={{
                padding: '14px 32px',
                background: '#fff',
                color: '#059669',
                border: '2px solid #059669',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ========================
  // PROCTORING START MODAL — only shown if proctoring is enabled (it's not for CAT/Assessment)
  // ========================
  if (proctor.showStartModal) {
    return (
      <ProctoringStartModal
        proctor={proctor}
        onCancel={() => navigate('/dashboard')}
      />
    );
  }

  // Note: the "waiting for proctoring to activate" loading screen is removed
  // because proctoring is disabled for CAT/Assessment. If proctoring is ever
  // re-enabled, this block would need to return.

  // ========================
  // LOADING STATE
  // ========================
  if (!currentQuestion) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#c9d5dd',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem' }}></i>
          <p style={{ marginTop: '12px', fontSize: '1.1rem' }}>Loading {testType === 'assessment' ? 'Assessment' : 'CAT'} session...</p>
        </div>
      </div>
    );
  }

  // ========================
  // Determine if case study
  // ========================
  const isCaseStudy = currentQuestion.type === 'case-study';
  const activeQuestion = isCaseStudy ? currentQuestion.questions?.[caseIndex] : currentQuestion;
  // Get short ID for display
  const shortId = getShortId(currentQuestion._id);
  const isMarked = markedQuestions.includes(currentQuestion._id);

  // ========================
  // RENDER MCQ OPTIONS (shared between case-study sub-questions and regular)
  // ========================
  const renderMCQOptions = (options, questionId, currentAns, isCase, q) => {
    if (!Array.isArray(options)) return null;
    return (
      <div className="options">
        {options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isSelected = isCase
            ? (caseAnswers[questionId] === letter)
            : (answer === letter);
          return (
            <div
              key={idx}
              className={`option ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                if (loading) return;
                if (isCase) {
                  handleCaseAnswer(questionId, letter);
                } else {
                  setAnswer(letter);
                }
              }}
            >
              <span className="option-letter">{letter}</span>
              <OptionContent text={opt} optionImage={q?.optionImages?.[idx]} />
            </div>
          );
        })}
      </div>
    );
  };

  // ========================
  // RENDER SATA OPTIONS
  // ========================
  const renderSATAOptions = (options, questionId, isCase, q) => {
    if (!Array.isArray(options)) return null;
    return (
      <div className="options">
        {options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const currentArr = isCase ? (caseAnswers[questionId] || []) : selectedOptions;
          const selected = Array.isArray(currentArr) && currentArr.includes(letter);
          return (
            <div
              key={idx}
              className={`option ${selected ? 'selected' : ''}`}
              onClick={() => {
                if (loading) return;
                if (isCase) {
                  const current = caseAnswers[questionId] || [];
                  if (current.includes(letter)) {
                    handleCaseAnswer(questionId, current.filter(l => l !== letter));
                  } else {
                    handleCaseAnswer(questionId, [...current, letter]);
                  }
                } else {
                  setSelectedOptions(prev =>
                    prev.includes(letter)
                      ? prev.filter(k => k !== letter)
                      : [...prev, letter]
                  );
                }
              }}
            >
              <span className="option-letter">{letter}</span>
              <OptionContent text={opt} optionImage={q?.optionImages?.[idx]} />
            </div>
          );
        })}
      </div>
    );
  };

  // ========================
  // RENDER FILL-BLANK
  // ========================
  const renderFillBlank = (q, isCase) => {
    const value = isCase ? (caseAnswers[q._id] || '') : fillBlankAnswer;
    const setter = isCase
      ? (v) => handleCaseAnswer(q._id, v)
      : (e) => setFillBlankAnswer(e.target.value);
    return (
      <div className="fill-blank-container">
        <input
          type="text"
          className="form-control form-control-lg"
          placeholder="Type your answer"
          value={value}
          disabled={loading}
          onChange={setter}
        />
      </div>
    );
  };

  // ========================
  // RENDER HIGHLIGHT
  // ========================
  const renderHighlight = (q, isCase) => {
    const value = isCase ? (caseAnswers[q._id] || '') : highlightAnswer;
    const setter = isCase
      ? (v) => handleCaseAnswer(q._id, v)
      : (v) => setHighlightAnswer(v);
    const words = (q.questionText || '').split(/\s+/).filter(w => w.trim());
    let selectableIndices = q.highlightSelectableWords || [];
    // If no selectable words specified, use correctAnswer words to determine which are clickable
    if (selectableIndices.length === 0 && q.correctAnswer) {
      const correctWords = String(q.correctAnswer).split('|').map(w => w.trim().toLowerCase());
      selectableIndices = words
        .map((w, idx) => ({ idx, word: w.trim().toLowerCase() }))
        .filter(({ word }) => correctWords.some(cw => cw === word))
        .map(({ idx }) => idx);
    }
    return (
      <div className="highlight-container">
        <p className="text-muted mb-3">
          <i className="fas fa-mouse-pointer me-2"></i>
          Click on the correct word in the sentence below:
        </p>
        <div
          className="highlight-clickable-text"
          style={{
            padding: '20px',
            background: '#f8fafc',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            lineHeight: '2.2',
            fontSize: '16px'
          }}
        >
          {words.map((word, idx) => {
            const isSelectable = selectableIndices.includes(idx);
            const isSelected = value === word || value === String(idx);
            if (!isSelectable) {
              return <span key={idx} style={{ marginRight: '8px' }}>{word}</span>;
            }
            return (
              <span
                key={idx}
                onClick={() => !loading && setter(word)}
                style={{
                  display: 'inline-block',
                  padding: '6px 14px',
                  margin: '4px',
                  borderRadius: '8px',
                  cursor: loading ? 'default' : 'pointer',
                  border: isSelected ? '2px solid #22c55e' : '2px solid #3b82f6',
                  background: isSelected ? '#dcfce7' : '#dbeafe',
                  color: isSelected ? '#166534' : '#1e40af',
                  fontWeight: 600,
                  transition: 'all 0.15s',
                  boxShadow: isSelected ? '0 2px 8px rgba(34, 197, 94, 0.3)' : 'none'
                }}
              >
                {word}
                {isSelected && <i className="fas fa-check ms-2"></i>}
              </span>
            );
          })}
        </div>
        <p className="text-muted mt-3">
          Your selection: <strong style={{ color: value ? '#22c55e' : '#94a3b8' }}>
            {value || 'none selected'}
          </strong>
        </p>
      </div>
    );
  };

  // ========================
  // RENDER DRAG-DROP (Two box system)
  // ========================
  const renderDragDrop = (q, isCase) => {
    const key = isCase ? `${currentQuestion._id}-${q._id}` : 'main';
    const sourceItems = isCase ? (caseDragSourceItems[key] || []) : dragSourceItems;
    const answerItems = isCase ? (caseDragAnswerItems[key] || []) : dragAnswerItems;
    const onDragStartFn = isCase
      ? (e, index, source) => handleCaseDragStart(key, e, index, source)
      : (e, index, source) => handleDragStart(e, index, source);
    const onDropToSourceFn = isCase
      ? (e) => handleCaseDropToSource(key, e)
      : (e) => handleDropToSource(e);
    const onDropToAnswerFn = isCase
      ? (e, dropIndex) => handleCaseDropToAnswer(key, e, dropIndex)
      : (e, dropIndex) => handleDropToAnswer(e, dropIndex);
    // Tap-to-move dispatchers (mobile-friendly)
    const onItemClickFn = isCase
      ? (index, source) => handleCaseItemClick(key, index, source)
      : (index, source) => handleItemClick(index, source);
    const onMoveUpFn = isCase
      ? (index) => handleCaseAnswerMoveUp(key, index)
      : (index) => handleAnswerMoveUp(index);
    const onMoveDownFn = isCase
      ? (index) => handleCaseAnswerMoveDown(key, index)
      : (index) => handleAnswerMoveDown(index);

    return (
      <div className="drag-drop-two-box-container" style={{ display: 'flex', gap: '20px', marginTop: '16px' }}>
        {/* Source Box */}
        <div
          className="drag-source-box"
          style={{ flex: 1, minHeight: '120px', padding: '16px', border: '2px dashed #94a3b8', borderRadius: '12px', background: '#f8fafc' }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDropToSourceFn}
        >
          <p className="mb-2 text-muted" style={{ fontSize: '13px', fontWeight: 600 }}>Available Options <span style={{ fontWeight: 400, color: '#94a3b8' }}>(tap or drag →)</span></p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', minHeight: '40px' }}>
            {sourceItems.length === 0 ? (
              <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>All items moved to answer box</span>
            ) : (
              sourceItems.map((item, index) => (
                <div
                  key={item.id}
                  className="drag-item"
                  draggable
                  onDragStart={(e) => onDragStartFn(e, index, 'source')}
                  onClick={() => onItemClickFn(index, 'source')}
                  style={{ padding: '10px 16px', background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', fontSize: '14px', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'manipulation' }}
                >
                  {item.text}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Answer Box */}
        <div
          className="drag-answer-box"
          style={{ flex: 1, minHeight: '120px', padding: '16px', border: '2px solid #3b82f6', borderRadius: '12px', background: '#eff6ff' }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => onDropToAnswerFn(e, answerItems.length)}
        >
          <p className="mb-2" style={{ fontSize: '13px', fontWeight: 600, color: '#3b82f6' }}>Your Answer (arrange in order) <span style={{ fontWeight: 400, color: '#94a3b8' }}>(tap to remove · use ↑↓ to reorder)</span></p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minHeight: '40px' }}>
            {answerItems.length === 0 ? (
              <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Tap or drag items here to arrange your answer</span>
            ) : (
              answerItems.map((item, index) => (
                <div
                  key={item.id}
                  className="drag-item"
                  draggable
                  onDragStart={(e) => onDragStartFn(e, index, 'answer')}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => onDropToAnswerFn(e, index)}
                  onClick={() => onItemClickFn(index, 'answer')}
                  style={{ padding: '10px 16px', background: 'white', border: '1px solid #3b82f6', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 2px 6px rgba(59,130,246,0.2)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'manipulation' }}
                >
                  <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#3b82f6', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 600, flexShrink: 0 }}>
                    {index + 1}
                  </span>
                  <span style={{ flex: 1 }}>{item.text}</span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onMoveUpFn(index); }}
                      disabled={index === 0}
                      style={{ background: index === 0 ? '#f1f5f9' : '#3b82f6', color: index === 0 ? '#cbd5e1' : 'white', border: 'none', borderRadius: '4px', width: '22px', height: '16px', fontSize: '10px', cursor: index === 0 ? 'not-allowed' : 'pointer', padding: 0, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      aria-label="Move up"
                    >▲</button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onMoveDownFn(index); }}
                      disabled={index === answerItems.length - 1}
                      style={{ background: index === answerItems.length - 1 ? '#f1f5f9' : '#3b82f6', color: index === answerItems.length - 1 ? '#cbd5e1' : 'white', border: 'none', borderRadius: '4px', width: '22px', height: '16px', fontSize: '10px', cursor: index === answerItems.length - 1 ? 'not-allowed' : 'pointer', padding: 0, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      aria-label="Move down"
                    >▼</button>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  // ========================
  // RENDER MATRIX
  // ========================
  const renderMatrix = (q, isCase) => {
    const currentMatrixAns = isCase ? (caseAnswers[q._id] || []) : matrixAnswers;
    const setter = isCase
      ? (newAnswers) => handleCaseAnswer(q._id, newAnswers)
      : (newAnswers) => setMatrixAnswers(newAnswers);
    return (
      <div className="matrix-container">
        <p className="mb-3">For each item, select the correct option(s):</p>
        <table className="matrix-table table table-bordered">
          <thead>
            <tr>
              <th></th>
              {(q.matrixColumns || []).map((col, idx) => (
                <th key={idx} className="text-center">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(q.matrixRows || []).map((row, rowIdx) => (
              <tr key={rowIdx}>
                <td>{row.rowText}</td>
                {(q.matrixColumns || []).map((col, colIdx) => (
                  <td key={colIdx} className="text-center">
                    <input
                      type="checkbox"
                      disabled={loading}
                      checked={Array.isArray(currentMatrixAns[rowIdx]) ? currentMatrixAns[rowIdx].includes(colIdx) : currentMatrixAns[rowIdx] === colIdx}
                      onChange={() => {
                        const newAnswers = [...currentMatrixAns];
                        if (!Array.isArray(newAnswers[rowIdx])) {
                          newAnswers[rowIdx] = newAnswers[rowIdx] !== undefined ? [newAnswers[rowIdx]] : [];
                        }
                        const rowSelections = [...newAnswers[rowIdx]];
                        if (rowSelections.includes(colIdx)) {
                          newAnswers[rowIdx] = rowSelections.filter(c => c !== colIdx);
                        } else {
                          newAnswers[rowIdx] = [...rowSelections, colIdx];
                        }
                        setter(newAnswers);
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // ========================
  // RENDER HOTSPOT
  // ========================
  const renderHotspot = (q, isCase) => {
    const value = isCase ? (caseAnswers[q._id] || '') : hotspotAnswer;
    const setter = isCase
      ? (v) => handleCaseAnswer(q._id, v)
      : (v) => setHotspotAnswer(v);
    return (
      <div className="hotspot-container">
        <p className="mb-2">Click the correct location on the image:</p>
        <div style={{ position: 'relative', maxWidth: 620 }}>
          <img
            src={firstMediaUrl(q.hotspotImageUrl)}
            data-raw-src={q.hotspotImageUrl}
            data-fallback-index="0"
            onError={handleImageFallback}
            alt="Hotspot question"
            style={{ width: '100%', borderRadius: 10, border: '1px solid #cbd5e1' }}
          />
          {(q.hotspotTargets || []).map((target, idx) => {
            const isSelected = value === target.id;
            return (
              <button
                key={`${target.id}-${idx}`}
                type="button"
                disabled={loading}
                onClick={() => setter(target.id)}
                title={target.label || target.id}
                style={{
                  position: 'absolute',
                  left: `${target.x}%`,
                  top: `${target.y}%`,
                  width: `${target.radius || 6}%`,
                  height: `${target.radius || 6}%`,
                  minWidth: 22,
                  minHeight: 22,
                  transform: 'translate(-50%, -50%)',
                  borderRadius: '50%',
                  border: `2px solid ${isSelected ? '#1d4ed8' : '#334155'}`,
                  background: isSelected ? 'rgba(29,78,216,0.35)' : 'rgba(255,255,255,0.65)',
                  cursor: 'pointer'
                }}
              />
            );
          })}
        </div>
        <p className="text-muted mt-2">Selected: <strong>{value || 'none'}</strong></p>
      </div>
    );
  };

  // ========================
  // RENDER CLOZE DROPDOWN
  // ========================
  const renderClozeDropdown = (q, isCase) => {
    const currentCloze = isCase ? (caseAnswers[q._id] || {}) : clozeAnswers;
    const setter = isCase
      ? (newVal) => handleCaseAnswer(q._id, newVal)
      : (newVal) => setClozeAnswers(newVal);
    return (
      <div className="cloze-dropdown-container">
        <p className="mb-2">Select the best answers from the dropdowns:</p>
        <div className="p-3 border rounded bg-light">
          {(q.clozeTemplate || q.questionText || '').split(/(\{\{[^}]+\}\})/g).map((chunk, idx) => {
            const match = chunk.match(/^\{\{([^}]+)\}\}$/);
            if (!match) return <span key={`txt-${idx}`}>{chunk}</span>;
            const key = match[1].trim();
            const blank = (q.clozeBlanks || []).find((b) => b.key === key);
            const value = currentCloze[key] || '';
            return (
              <select
                key={`sel-${key}-${idx}`}
                className="form-select form-select-sm d-inline-block mx-1"
                style={{ width: 'auto', minWidth: 170 }}
                disabled={loading}
                value={value}
                onChange={(e) => {
                  const current = { ...currentCloze };
                  current[key] = e.target.value;
                  setter(current);
                }}
              >
                <option value="">Select...</option>
                {(blank?.options || []).map((opt) => (
                  <option key={`${key}-${opt}`} value={opt}>{opt}</option>
                ))}
              </select>
            );
          })}
        </div>
      </div>
    );
  };

  // ========================
  // RENDER BOWTIE
  // ========================
  const renderBowtie = (q, isCase) => {
    const currentBowtie = isCase ? (caseAnswers[q._id] || {}) : bowtieAnswers;
    const setter = isCase
      ? (newVal) => handleCaseAnswer(q._id, newVal)
      : (newVal) => setBowtieAnswers(newVal);
    const updateField = (field, value) => {
      setter({ ...currentBowtie, [field]: value });
    };
    return (
      <div className="bowtie-container">
        <div className="bowtie-diagram">
          {/* Top row - Actions */}
          <div className="bowtie-row bowtie-top">
            <div className="bowtie-cell bowtie-action">
              <label className="bowtie-label">Action to Take</label>
              <select
                className="form-control"
                value={currentBowtie.actionLeft || ''}
                disabled={loading}
                onChange={(e) => updateField('actionLeft', e.target.value)}
              >
                <option value="">Select Action</option>
                {(q.bowtieActions || []).filter(Boolean).map((opt) => (
                  <option key={`al-${opt}`} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div className="bowtie-cell bowtie-action">
              <label className="bowtie-label">Action to Take</label>
              <select
                className="form-control"
                value={currentBowtie.actionRight || ''}
                disabled={loading}
                onChange={(e) => updateField('actionRight', e.target.value)}
              >
                <option value="">Select Action</option>
                {(q.bowtieActions || []).filter(Boolean).map((opt) => (
                  <option key={`ar-${opt}`} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bowtie-connector">
            <div className="bowtie-line bowtie-line-left"></div>
            <div className="bowtie-line bowtie-line-right"></div>
          </div>

          {/* Center - Condition */}
          <div className="bowtie-center">
            <div className="bowtie-condition-box">
              <label className="bowtie-label-center">Potential Condition</label>
              <select
                className="form-control"
                value={currentBowtie.condition || ''}
                disabled={loading}
                onChange={(e) => updateField('condition', e.target.value)}
              >
                <option value="">Select Condition</option>
                {(q.bowtieCondition || []).filter(Boolean).map((opt) => (
                  <option key={`c-${opt}`} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bowtie-connector bowtie-connector-bottom">
            <div className="bowtie-line bowtie-line-left"></div>
            <div className="bowtie-line bowtie-line-right"></div>
          </div>

          {/* Bottom row - Parameters */}
          <div className="bowtie-row bowtie-bottom">
            <div className="bowtie-cell bowtie-parameter">
              <label className="bowtie-label">Parameter to Monitor</label>
              <select
                className="form-control"
                value={currentBowtie.parameterLeft || ''}
                disabled={loading}
                onChange={(e) => updateField('parameterLeft', e.target.value)}
              >
                <option value="">Select Parameter</option>
                {(q.bowtieParameters || []).filter(Boolean).map((opt) => (
                  <option key={`pl-${opt}`} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div className="bowtie-cell bowtie-parameter">
              <label className="bowtie-label">Parameter to Monitor</label>
              <select
                className="form-control"
                value={currentBowtie.parameterRight || ''}
                disabled={loading}
                onChange={(e) => updateField('parameterRight', e.target.value)}
              >
                <option value="">Select Parameter</option>
                {(q.bowtieParameters || []).filter(Boolean).map((opt) => (
                  <option key={`pr-${opt}`} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ========================
  // RENDER QUESTION CONTENT (dispatches to appropriate renderer)
  // ========================
  const renderQuestionContent = (q, isCase = false) => {
    if (!q) return null;
    switch (q.type) {
      case 'multiple-choice':
      case 'mcq':
        return renderMCQOptions(q.options, q._id, answer, isCase, q);
      case 'sata':
        return renderSATAOptions(q.options, q._id, isCase, q);
      case 'fill-blank':
        return renderFillBlank(q, isCase);
      case 'highlight':
        return renderHighlight(q, isCase);
      case 'drag-drop':
        return renderDragDrop(q, isCase);
      case 'matrix':
        return renderMatrix(q, isCase);
      case 'hotspot':
        return renderHotspot(q, isCase);
      case 'cloze-dropdown':
        return renderClozeDropdown(q, isCase);
      case 'bowtie':
        return renderBowtie(q, isCase);
      default:
        // Fallback: try MCQ if options exist
        if (q.options && q.options.length > 0) {
          return renderMCQOptions(q.options, q._id, answer, isCase, q);
        }
        return <p style={{ color: '#6b7280' }}>Unsupported question type: {q.type}</p>;
    }
  };

  // ========================
  // PROGRESS BAR
  // ========================
  const progressPercent = Math.min(100, Math.round((questionNumber / 150) * 100));

  // ========================
  // CASE STUDY LAYOUT
  // ========================
  if (isCaseStudy && activeQuestion) {
    const subQ = activeQuestion;
    const subQId = subQ._id;
    const visibleSections = (currentQuestion.sections || []).filter((section, index) => {
      const sectionId = section?.sectionId || `section-${index + 1}`;
      const allowed = Array.isArray(subQ?.visibleSectionIds) ? subQ.visibleSectionIds : [];
      return allowed.length === 0 || allowed.includes(sectionId);
    }).map((section, index) => {
      const sectionId = section?.sectionId || `section-${index + 1}`;
      const versionEntry = (Array.isArray(subQ?.visibleSectionVersions) ? subQ.visibleSectionVersions : [])
        .find(v => v.sectionId === sectionId);
      const versions = Array.isArray(section.versions) ? section.versions : [];

      if (versions.length > 0) {
        const vIdx = versionEntry ? versionEntry.versionIndex : (versions.length - 1);
        const ver = versions[vIdx];
        if (ver) {
          return { ...section, _displayContent: ver.content, _displayLabel: ver.label };
        }
      }
      return { ...section, _displayContent: section.content, _displayLabel: section.title };
    });
    const activeCaseTab = activeCaseTabByQuestion[subQId]
      || (visibleSections[0] && (visibleSections[0].sectionId || `section-1`))
      || 'section-1';

    return (
      <div className="test-session case-study-session app-no-copy exam-runtime-skin" style={{ position: 'relative' }}>
        {/* Proctoring violation banner — sticky at top */}
        <ProctoringViolationBanner proctor={proctor} />
        {/* Nclex Keys Watermark */}
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          pointerEvents: 'none', zIndex: 9999, overflow: 'hidden',
          opacity: 0.06, transform: 'rotate(-30deg)', transformOrigin: 'center',
        }}>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} style={{
              position: 'absolute',
              top: `${(i % 4) * 28 + 5}%`,
              left: `${Math.floor(i / 4) * 50 - 10}%`,
              fontSize: '3rem', fontWeight: 800, color: '#000',
              whiteSpace: 'nowrap', fontFamily: "'Inter', sans-serif",
              letterSpacing: '2px',
            }}>Nclex Keys</div>
          ))}
        </div>

        {/* Proctoring warning overlay */}
        {showProctorWarning && (
          <div style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(0,0,0,0.7)', zIndex: 10000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{
              background: '#fff', borderRadius: '16px', padding: '32px 40px',
              maxWidth: '480px', width: '90%', textAlign: 'center',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}>
              <div style={{
                width: '64px', height: '64px', borderRadius: '50%',
                background: proctorViolations >= MAX_VIOLATIONS ? '#dc2626' : '#fef3c7',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px'
              }}>
                <i className={`fas ${proctorViolations >= MAX_VIOLATIONS ? 'fa-ban' : 'fa-exclamation-triangle'}`}
                  style={{ fontSize: '28px', color: proctorViolations >= MAX_VIOLATIONS ? '#fff' : '#d97706' }}></i>
              </div>
              <h4 style={{ color: '#1e293b', marginBottom: '8px' }}>
                {proctorViolations >= MAX_VIOLATIONS ? 'Test Auto-Submitting' : 'Proctoring Violation Detected'}
              </h4>
              <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6 }}>
                {proctorViolations >= MAX_VIOLATIONS
                  ? 'You have exceeded the maximum number of violations. Your test is being submitted automatically.'
                  : `Leaving the test window is not allowed. Violation ${proctorViolations} of ${MAX_VIOLATIONS}. After ${MAX_VIOLATIONS} violations, your test will be automatically submitted.`
                }
              </p>
            </div>
          </div>
        )}

        {/* Proctoring status banner */}
        <div style={{
          background: '#C62828', color: '#fff', textAlign: 'center',
          padding: '5px 12px', fontSize: '0.72rem', fontWeight: 600,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
        }}>
          <i className="fas fa-video" />
          <span>Proctoring Active</span>
          {proctorViolations > 0 && (
            <span style={{
              background: 'rgba(255,255,255,0.2)', padding: '1px 8px',
              borderRadius: '10px', marginLeft: '4px'
            }}>
              {proctorViolations}/{MAX_VIOLATIONS} violations
            </span>
          )}
          <i className="fas fa-circle" style={{ fontSize: '0.4rem', animation: 'pulse 1.5s infinite', color: '#ff5252' }} />
        </div>

        {/* Header */}
        <div className="test-header">
          <div className="d-flex align-items-center">
            <h3 className="mb-0 me-3">
              Case Study &ndash; Q{caseIndex + 1}/{currentQuestion.questions.length}
            </h3>
            <span className="badge bg-light text-dark" style={{ fontSize: '0.75rem' }}>
              {shortId}
            </span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <div className="timer" style={{ fontWeight: 700, fontSize: '1.1rem' }}>
              <i className="fas fa-clock me-1"></i>{formatTime(timeLeft)}
            </div>
            {/* Pause button hidden — CAT does not allow pausing */}
            {isMarked && (
              <span style={{ color: '#fbbf24', fontSize: '1.1rem' }} title="Marked for review">
                <i className="fas fa-flag"></i>
              </span>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div style={{
          background: '#0d5a8e',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}>
          <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
            Question {questionNumber}{testType === 'assessment' ? '' : ' (CAT adaptive)'}
          </span>
          <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${progressPercent}%`, height: '100%', background: '#34d399', borderRadius: '3px', transition: 'width 0.3s ease' }}></div>
          </div>
        </div>

        {/* Case study layout */}
        <div className="case-study-layout row">
          {/* Left panel - patient data */}
          <div className="col-md-5 patient-data-panel">
            <div className="case-study-section-header">
              <span className="patient-info-label">Patient Info</span>
            </div>

            {/* ── SCENARIO BANNER ──
                The scenario is always visible as a horizontal text banner
                above the tabs (like a question prompt). It is NOT one of the
                tabs — students can read it while answering any sub-question. */}
            {currentQuestion.scenario && (
              <div style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderLeft: '4px solid #2563eb',
                borderRadius: '6px',
                padding: '10px 12px',
                marginBottom: '8px',
                maxHeight: '180px',
                overflowY: 'auto',
                fontSize: '0.82rem',
                lineHeight: 1.55,
                color: '#1e293b'
              }}>
                <div style={{
                  fontSize: '0.7rem', fontWeight: 800, color: '#2563eb',
                  textTransform: 'uppercase', letterSpacing: '0.04em',
                  marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px'
                }}>
                  <i className="fas fa-file-medical" style={{ fontSize: '0.7rem' }}></i>
                  Scenario
                </div>
                <RationaleContent text={currentQuestion.scenario} />
              </div>
            )}

            {/* ── TABBED CASE STUDY UI ──
                One tab per visible section (Scenario is shown as a banner
                above the tabs — not a tab itself).
                Only the active tab's content is shown. */}
            <div style={{
              display: 'flex', flexWrap: 'wrap', gap: '6px',
              padding: '6px',
              background: '#f1f5f9',
              borderRadius: '8px 8px 0 0',
              borderBottom: 'none',
              marginBottom: 0
            }}>
              {visibleSections.map((section, index) => {
                const sectionId = section?.sectionId || `section-${index + 1}`;
                const label = section._displayLabel || section.title || `Section ${index + 1}`;
                const isActive = activeCaseTab === sectionId;
                return (
                  <button
                    key={sectionId}
                    type="button"
                    onClick={() => setActiveCaseTabByQuestion(prev => ({ ...prev, [subQId]: sectionId }))}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      border: isActive ? '1.5px solid #2563eb' : '1.5px solid #cbd5e1',
                      background: '#fff',
                      color: isActive ? '#2563eb' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      boxShadow: isActive ? '0 1px 2px rgba(37,99,235,0.15)' : 'none',
                      maxWidth: '180px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                    title={label}
                  >
                    {label}
                  </button>
                );
              })}
              {currentQuestion.exhibitUrl && (
                <button
                  type="button"
                  onClick={() => setShowExhibit(true)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: '1.5px solid #c4b5fd',
                    background: '#f5f3ff',
                    color: '#7c3aed',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    marginLeft: 'auto'
                  }}
                >
                  <i className="fas fa-layer-group me-1" style={{ fontSize: '0.7rem' }}></i>
                  Exhibit
                </button>
              )}
            </div>

            {/* Active tab content — only ONE panel visible at a time */}
            <div style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderTop: 'none',
              borderRadius: '0 0 8px 8px',
              padding: '14px 16px',
              minHeight: '180px',
              maxHeight: '60vh',
              overflowY: 'auto'
            }}>
              {(() => {
                const selectedSection = visibleSections.find((section, index) => {
                  const sectionId = section?.sectionId || `section-${index + 1}`;
                  return sectionId === activeCaseTab;
                });
                return selectedSection ? (
                  <div className="section-box">
                    <h6 style={{
                      fontSize: '0.85rem', fontWeight: 800, color: '#1e3a5f',
                      textTransform: 'uppercase', letterSpacing: '0.04em',
                      marginBottom: '8px'
                    }}>
                      <i className="fas fa-clipboard-list me-1" style={{ color: '#2563eb' }}></i>
                      {selectedSection._displayLabel || selectedSection.title}
                    </h6>
                    <RationaleContent text={selectedSection._displayContent || selectedSection.content || ''} />
                  </div>
                ) : (
                  <div style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.85rem', textAlign: 'center', padding: '20px' }}>
                    No additional information for this tab.
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Right panel - current question */}
          <div className="col-md-7 question-panel">
            <div className="question-container">
              {/* Question ID & type */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#9ca3af', fontSize: '12px' }}>{getShortId(subQ._id)}</span>
                <span style={{ color: '#9ca3af', fontSize: '12px' }}>{getTypeLabel(subQ.type)}</span>
              </div>
              {/* Hide raw question text for cloze-dropdown — the interactive dropdown component shows it */}
              <p className="question-text">
                {subQ.type === 'cloze-dropdown' ? null : subQ.questionText}
              </p>
              {subQ.questionImageUrl && (
                <div className="mb-3">
                  <img
                    src={firstMediaUrl(subQ.questionImageUrl)}
                    data-raw-src={subQ.questionImageUrl}
                    data-fallback-index="0"
                    onError={handleImageFallback}
                    alt="Question visual"
                    style={{ maxWidth: '420px', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              )}
              {renderQuestionContent(subQ, true)}
            </div>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="alert alert-danger" style={{ margin: '0 16px 16px' }}>{error}</div>
        )}

        {/* Navigation */}
        <div className="navigation exam-runtime-navigation">
          <button className="btn btn-secondary" onClick={handleExitSession}>
            <i className="fas fa-sign-out-alt me-1"></i> Exit
          </button>
          <button
            className="btn btn-secondary"
            onClick={toggleMarkReview}
            title={isMarked ? 'Remove mark' : 'Mark for review'}
            style={isMarked ? { color: '#fbbf24' } : {}}
          >
            <i className={`fas fa-flag${isMarked ? '' : ' me-1'}`}></i> {isMarked ? 'Marked' : 'Mark'}
          </button>
          <button className="btn btn-secondary" onClick={() => setShowCalculator(true)} disabled={loading}>
            <i className="fas fa-calculator me-1"></i> Calculator
          </button>
          {caseIndex > 0 && (
            <button className="btn btn-secondary" onClick={handleCasePrev} disabled={loading}>
              <i className="fas fa-arrow-left me-1"></i> Prev Sub-Q
            </button>
          )}
          {caseIndex < currentQuestion.questions.length - 1 ? (
            <button className="btn btn-primary" onClick={handleCaseNext} disabled={loading}>
              Next Sub-Q <i className="fas fa-arrow-right ms-1"></i>
            </button>
          ) : (
            <button className="btn btn-success" onClick={submitAnswer} disabled={loading || !hasValidAnswer()}>
              <i className="fas fa-arrow-right me-1"></i> Next
            </button>
          )}
        </div>

        <CalculatorModal show={showCalculator} onClose={() => setShowCalculator(false)} />
        {isPaused && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(2,6,23,0.55)', backdropFilter: 'blur(3px)', zIndex: 20, display: 'grid', placeItems: 'center', padding: '20px' }}>
            <div style={{ width: 'min(420px, 100%)', background: 'rgba(15,23,42,0.95)', color: '#fff', border: '1px solid rgba(148,163,184,0.28)', borderRadius: '16px', padding: '18px 18px 16px', boxShadow: '0 16px 40px rgba(0,0,0,0.35)' }}>
              <h4 style={{ margin: '0 0 8px' }}>Test Paused</h4>
              <p style={{ margin: '0 0 14px', color: 'rgba(226,232,240,0.9)' }}>
                Your timer is paused and question actions are locked.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-outline-light" onClick={handleExitSession}>Exit Test</button>
                <button type="button" className="btn btn-success" onClick={togglePause}>Resume Test</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========================
  // REGULAR (non-case-study) QUESTION LAYOUT
  // ========================
  return (
    <div className="test-session app-no-copy exam-runtime-skin" style={{ position: 'relative' }}>
      {/* Proctoring violation banner — sticky at top */}
      <ProctoringViolationBanner proctor={proctor} />
      {/* Nclex Keys Watermark */}
      <div style={{
        position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
        pointerEvents: 'none', zIndex: 9999, overflow: 'hidden',
        opacity: 0.06, transform: 'rotate(-30deg)', transformOrigin: 'center',
      }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            top: `${(i % 4) * 28 + 5}%`,
            left: `${Math.floor(i / 4) * 50 - 10}%`,
            fontSize: '3rem', fontWeight: 800, color: '#000',
            whiteSpace: 'nowrap', fontFamily: "'Inter', sans-serif",
            letterSpacing: '2px',
          }}>Nclex Keys</div>
        ))}
      </div>

      {/* Proctoring warning overlay */}
      {showProctorWarning && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.7)', zIndex: 10000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px', padding: '32px 40px',
            maxWidth: '480px', width: '90%', textAlign: 'center',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              background: proctorViolations >= MAX_VIOLATIONS ? '#dc2626' : '#fef3c7',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <i className={`fas ${proctorViolations >= MAX_VIOLATIONS ? 'fa-ban' : 'fa-exclamation-triangle'}`}
                style={{ fontSize: '28px', color: proctorViolations >= MAX_VIOLATIONS ? '#fff' : '#d97706' }}></i>
            </div>
            <h4 style={{ color: '#1e293b', marginBottom: '8px' }}>
              {proctorViolations >= MAX_VIOLATIONS ? 'Test Auto-Submitting' : 'Proctoring Violation Detected'}
            </h4>
            <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6 }}>
              {proctorViolations >= MAX_VIOLATIONS
                ? 'You have exceeded the maximum number of violations. Your test is being submitted automatically.'
                : `Leaving the test window is not allowed. Violation ${proctorViolations} of ${MAX_VIOLATIONS}. After ${MAX_VIOLATIONS} violations, your test will be automatically submitted.`
              }
            </p>
          </div>
        </div>
      )}

      {/* Proctoring status banner */}
      <div style={{
        background: '#C62828', color: '#fff', textAlign: 'center',
        padding: '5px 12px', fontSize: '0.72rem', fontWeight: 600,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
      }}>
        <i className="fas fa-video" />
        <span>Proctoring Active</span>
        {proctorViolations > 0 && (
          <span style={{
            background: 'rgba(255,255,255,0.2)', padding: '1px 8px',
            borderRadius: '10px', marginLeft: '4px'
          }}>
            {proctorViolations}/{MAX_VIOLATIONS} violations
          </span>
        )}
        <i className="fas fa-circle" style={{ fontSize: '0.4rem', animation: 'pulse 1.5s infinite', color: '#ff5252' }} />
      </div>

      {/* Header */}
      <div className="test-header">
        <div className="d-flex align-items-center">
          <h3 className="mb-0 me-3">
            Question {questionNumber}
          </h3>
          <span className="badge bg-light text-dark" style={{ fontSize: '0.75rem' }}>
            {getTypeLabel(currentQuestion.type)}
          </span>
        </div>
        <div className="d-flex align-items-center gap-2">
          <div className="timer" style={{ fontWeight: 700, fontSize: '1.1rem' }}>
            <i className="fas fa-clock me-1"></i>{formatTime(timeLeft)}
          </div>
          {/* Pause button hidden — CAT does not allow pausing */}
          {isMarked && (
            <span style={{ color: '#fbbf24', fontSize: '1.1rem' }} title="Marked for review">
              <i className="fas fa-flag"></i>
            </span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div style={{
        background: '#0d5a8e',
        padding: '8px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
          Question {questionNumber}
        </span>
        <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{ width: `${progressPercent}%`, height: '100%', background: '#34d399', borderRadius: '3px', transition: 'width 0.3s ease' }}></div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="exam-inline-toolbar">
        <button type="button" className="exam-toolbar-btn" onClick={() => setShowCalculator(true)} disabled={loading}>
          <i className="fas fa-calculator"></i> Calculator
        </button>
        <button type="button" className="exam-toolbar-btn" onClick={toggleMarkReview} disabled={loading}
          style={isMarked ? { color: '#fbbf24' } : {}}>
          <i className="fas fa-flag"></i> {isMarked ? 'Marked' : 'Mark for Review'}
        </button>
        {currentQuestion.exhibitUrl && (
          <button type="button" className="exam-toolbar-btn" onClick={() => setShowExhibit(true)} disabled={loading} style={{ color: '#7c3aed', fontWeight: 700, background: '#f5f3ff', borderColor: '#c4b5fd' }}>
            <i className="fas fa-layer-group"></i> View Exhibit
          </button>
        )}
      </div>

      {/* Question Content */}
      <div className="question-container exam-runtime-question-panel">
        {/* Question ID (top-right corner, muted) */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
          <span style={{ color: '#9ca3af', fontSize: '12px' }}>{shortId}</span>
        </div>

        {/* Hide raw question text for cloze-dropdown — the interactive dropdown component shows it */}
        <p className="question-text">
          {currentQuestion.type === 'cloze-dropdown'
            ? null
            : currentQuestion.questionText}
        </p>
        {currentQuestion.questionImageUrl && (
          <div className="mb-3">
            <img
              src={firstMediaUrl(currentQuestion.questionImageUrl)}
              data-raw-src={currentQuestion.questionImageUrl}
              data-fallback-index="0"
              onError={handleImageFallback}
              alt="Question visual"
              style={{ maxWidth: '420px', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
          </div>
        )}

        {renderQuestionContent(currentQuestion, false)}
      </div>

      {/* Error message */}
      {error && (
        <div className="alert alert-danger" style={{ margin: '0', borderRadius: 0 }}>{error}</div>
      )}

      {/* Navigation - NO Previous, NO Navigator, NO Submit Test */}
      <div className="navigation exam-runtime-navigation">
        <button className="btn btn-secondary" onClick={handleExitSession}>
          <i className="fas fa-sign-out-alt me-1"></i> Exit
        </button>
        <button
          className="btn btn-success"
          onClick={submitAnswer}
          disabled={loading || !hasValidAnswer()}
        >
          {loading ? (
            <>
              <i className="fas fa-spinner fa-spin me-1"></i> Processing...
            </>
          ) : (
            <>
              <i className="fas fa-arrow-right me-1"></i> Next
            </>
          )}
        </button>
      </div>

      <CalculatorModal show={showCalculator} onClose={() => setShowCalculator(false)} />
      {/* Exhibit Overlay */}
      {showExhibit && currentQuestion.exhibitUrl && (
        <div
          onClick={() => setShowExhibit(false)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.85)', zIndex: 10000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative', maxWidth: '90vw', maxHeight: '90vh',
              background: '#fff', borderRadius: '16px', overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
            }}
          >
            <div style={{
              padding: '12px 20px', background: '#f5f3ff', borderBottom: '1px solid #e2e8f0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontWeight: 700, color: '#5b21b6', fontSize: '0.95rem' }}>
                <i className="fas fa-layer-group me-2"></i>Exhibit
              </span>
              <button
                type="button"
                onClick={() => setShowExhibit(false)}
                style={{
                  background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '8px',
                  padding: '6px 16px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
                }}
              >
                <i className="fas fa-times me-1"></i> Close
              </button>
            </div>
            <div style={{ padding: '16px', overflow: 'auto', maxHeight: 'calc(90vh - 52px)' }}>
              <img
                src={firstMediaUrl(currentQuestion.exhibitUrl)}
                alt="Exhibit"
                style={{ maxWidth: '100%', maxHeight: 'calc(90vh - 84px)', objectFit: 'contain', borderRadius: '8px' }}
              />
            </div>
          </div>
        </div>
      )}
      {isPaused && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(2,6,23,0.55)', backdropFilter: 'blur(3px)', zIndex: 20, display: 'grid', placeItems: 'center', padding: '20px' }}>
          <div style={{ width: 'min(420px, 100%)', background: 'rgba(15,23,42,0.95)', color: '#fff', border: '1px solid rgba(148,163,184,0.28)', borderRadius: '16px', padding: '18px 18px 16px', boxShadow: '0 16px 40px rgba(0,0,0,0.35)' }}>
            <h4 style={{ margin: '0 0 8px' }}>Test Paused</h4>
            <p style={{ margin: '0 0 14px', color: 'rgba(226,232,240,0.9)' }}>
              Your timer is paused and question actions are locked.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn btn-outline-light" onClick={handleExitSession}>Exit Test</button>
              <button type="button" className="btn btn-success" onClick={togglePause}>Resume Test</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CatSession;
