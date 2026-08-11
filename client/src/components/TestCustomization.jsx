import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { NCLEX_CLIENT_NEEDS_CATEGORIES, SUBJECT_CATEGORIES } from '../constants/ClientNeeds';
import './TestCustomization.css';

// Use the imported constant
const CLIENT_NEEDS_CATEGORIES = NCLEX_CLIENT_NEEDS_CATEGORIES;

const TestCustomization = () => {
  // ─── Wizard step ───
  const [step, setStep] = useState(1);

  // ─── All existing state variables preserved ───
  const [questionCount, setQuestionCount] = useState(85);
  const [questionCountInput, setQuestionCountInput] = useState('85');
  const [timed, setTimed] = useState(true);
  const [tutorMode, setTutorMode] = useState(false);
  const [testType, setTestType] = useState('practice'); // 'practice', 'cat', 'assessment'
  const [examMode, setExamMode] = useState('mixed'); // 'mixed', 'classic', 'ngn'
  const [questionTypeFilter, setQuestionTypeFilter] = useState([]); // [] = all, or ['sata','unfolding','standalone'] multi-select
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countLoadError, setCountLoadError] = useState('');

  // Client Needs selections
  const [selectedClientNeeds, setSelectedClientNeeds] = useState([]);
  const [clientNeedsCounts, setClientNeedsCounts] = useState({});
  const [clientNeedsNgnCounts, setClientNeedsNgnCounts] = useState({});

  // Subject categories selections (parallel to client needs — used in "Subjects" tab)
  const [selectedCategories, setSelectedCategories] = useState([]);
  // categoryTab: 'subjects' | 'clientNeeds' — toggles which list is shown in Step 2
  const [categoryTab, setCategoryTab] = useState('clientNeeds');

  // Question status filters
  const [statusFilters, setStatusFilters] = useState({
    unused: true,
    incorrect: false,
    marked: false,
    omitted: false,
    correct: false
  });

  // Question status counts
  const [statusCounts, setStatusCounts] = useState({
    unused: 0,
    unusedNgn: 0,
    incorrect: 0,
    incorrectNgn: 0,
    marked: 0,
    markedNgn: 0,
    omitted: 0,
    omittedNgn: 0,
    correct: 0,
    correctNgn: 0,
    total: 0
  });
  const [clientNeedStatusCounts, setClientNeedStatusCounts] = useState(null);
  const [clientNeedNgnStatusCounts, setClientNeedNgnStatusCounts] = useState(null);
  // Per-clientNeed status breakdown — map of clientNeed -> { unused, correct, incorrect, correctOnReattempt, marked, omitted, total }
  const [perClientNeedStatus, setPerClientNeedStatus] = useState(null);
  const [perClientNeedNgnStatus, setPerClientNeedNgnStatus] = useState(null);
  // Per-subject (category) status breakdown — same shape, keyed by the 13 subject categories
  const [perCategoryStatus, setPerCategoryStatus] = useState(null);
  const [perCategoryNgnStatus, setPerCategoryNgnStatus] = useState(null);
  // Per-category-per-type breakdown — { [cat]: { all: {unused,correct,incorrect,correctOnReattempt,total}, unfolding: {...}, standalone: {...} } }
  // Used by Step 1 pills to show All/Unfolding/Standalone WITHIN selected categories.
  const [perCategoryByTypeStatus, setPerCategoryByTypeStatus] = useState(null);
  const [perClientNeedByTypeStatus, setPerClientNeedByTypeStatus] = useState(null);
  const [typeCounts, setTypeCounts] = useState({ sata: { total: 0 }, unfolding: { total: 0 }, standalone: { total: 0 } });

  // Dismissed info banners — persisted to localStorage
  const [dismissedBanners, setDismissedBanners] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nclex-dismissed-banners') || '{}');
    } catch { return {}; }
  });
  const dismissBanner = (key) => {
    setDismissedBanners(prev => {
      const next = { ...prev, [key]: true };
      localStorage.setItem('nclex-dismissed-banners', JSON.stringify(next));
      return next;
    });
  };

  const navigate = useNavigate();

  // ─── Toggle handlers (independent — both can be on) ───
  const handleTimedToggle = (checked) => {
    setTimed(checked);
  };

  const handleTutorToggle = (checked) => {
    setTutorMode(checked);
  };

  // Look up counts by the canonical clientNeed name (NOT normalized).
  // The server's /api/student/client-needs-counts endpoint returns counts keyed
  // by the exact canonical name (e.g. "Management of Care"), so normalizing
  // the key to lowercase breaks the lookup and always returns 0.
  const getClientNeedCount = (clientNeed) => {
    return clientNeedsCounts?.[clientNeed] || 0;
  };

  const getClientNeedNgnCount = (clientNeed) => {
    return clientNeedsNgnCounts?.[clientNeed] || 0;
  };

  const handleClientNeedToggle = (clientNeed) => {
    setSelectedClientNeeds(prev =>
      prev.includes(clientNeed)
        ? prev.filter(c => c !== clientNeed)
        : [...prev, clientNeed]
    );
  };

  const handleSelectAllClientNeeds = () => {
    if (selectedClientNeeds.length === NCLEX_CLIENT_NEEDS_CATEGORIES.length) {
      setSelectedClientNeeds([]);
    } else {
      setSelectedClientNeeds([...NCLEX_CLIENT_NEEDS_CATEGORIES]);
    }
  };

  // ─── Subject category handlers ───
  const handleCategoryToggle = (category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleSelectAllCategories = () => {
    if (selectedCategories.length === SUBJECT_CATEGORIES.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories([...SUBJECT_CATEGORIES]);
    }
  };

  // Helper: get per-category status counts (with fallback to 0s)
  const getCategoryStatus = (category, isNgn) => {
    const src = isNgn ? perCategoryNgnStatus : perCategoryStatus;
    const entry = src?.[category] || {};
    return {
      unused: entry.unused || 0,
      correct: entry.correct || 0,
      incorrect: entry.incorrect || 0,
      correctOnReattempt: entry.correctOnReattempt || 0,
      marked: entry.marked || 0,
      omitted: entry.omitted || 0,
      total: entry.total || 0
    };
  };

  // ─── useEffect for fetching counts ───
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        setCountLoadError('');
        const token = localStorage.getItem('token');

        // Fetch client needs counts
        try {
          const clientNeedsResponse = await axios.get('/api/student/client-needs-counts', {
            headers: { Authorization: `Bearer ${token}` }
          });
          setClientNeedsCounts(clientNeedsResponse.data?.countsByClientNeed || {});
          setClientNeedsNgnCounts(clientNeedsResponse.data?.ngnCountsByClientNeed || {});
        } catch (cnErr) {
          console.error('Failed to load client needs counts', cnErr);
          setClientNeedsCounts({});
          setClientNeedsNgnCounts({});
        }

        // Fetch question status counts
        try {
          const statusResponse = await axios.get('/api/student/question-status-counts', {
            headers: { Authorization: `Bearer ${token}` }
          });
          setStatusCounts({
            unused: statusResponse.data?.unused || 0,
            unusedNgn: statusResponse.data?.unusedNgn || 0,
            incorrect: statusResponse.data?.incorrect || 0,
            incorrectNgn: statusResponse.data?.incorrectNgn || 0,
            marked: statusResponse.data?.marked || 0,
            markedNgn: statusResponse.data?.markedNgn || 0,
            omitted: statusResponse.data?.omitted || 0,
            omittedNgn: statusResponse.data?.omittedNgn || 0,
            correct: statusResponse.data?.correct || 0,
            correctNgn: statusResponse.data?.correctNgn || 0,
            total: statusResponse.data?.total || 0
          });
          if (statusResponse.data?.clientNeeds) {
            setClientNeedStatusCounts({
              ...statusResponse.data.clientNeeds,
              total: statusResponse.data.clientNeeds.total || 0
            });
          }
          if (statusResponse.data?.clientNeedsNgn) {
            setClientNeedNgnStatusCounts({
              ...statusResponse.data.clientNeedsNgn,
              total: statusResponse.data.clientNeedsNgn.total || 0
            });
          }
          // Per-clientNeed status breakdown (new field for the test creation UI counters)
          if (statusResponse.data?.perClientNeedStatus) {
            setPerClientNeedStatus(statusResponse.data.perClientNeedStatus);
          }
          if (statusResponse.data?.perClientNeedNgnStatus) {
            setPerClientNeedNgnStatus(statusResponse.data.perClientNeedNgnStatus);
          }
          // Per-subject (category) status breakdown
          if (statusResponse.data?.perCategoryStatus) {
            setPerCategoryStatus(statusResponse.data.perCategoryStatus);
          }
          if (statusResponse.data?.perCategoryNgnStatus) {
            setPerCategoryNgnStatus(statusResponse.data.perCategoryNgnStatus);
          }
          // Per-category-per-type breakdown (for Step 1 pills)
          if (statusResponse.data?.perCategoryByTypeStatus) {
            setPerCategoryByTypeStatus(statusResponse.data.perCategoryByTypeStatus);
          }
          if (statusResponse.data?.perClientNeedByTypeStatus) {
            setPerClientNeedByTypeStatus(statusResponse.data.perClientNeedByTypeStatus);
          }
          if (statusResponse.data?.byType) {
            setTypeCounts({
              sata: statusResponse.data.byType.sata || { total: 0 },
              unfolding: statusResponse.data.byType.unfolding || { total: 0 },
              standalone: statusResponse.data.byType.standalone || { total: 0 },
            });
          }
        } catch (statusErr) {
          console.error('Failed to load question status counts', statusErr);
        }
      } catch (err) {
        console.error('Failed to load counts', err);
        setCountLoadError('Could not load question counts');
      }
    };

    fetchCounts();
  }, []);

  // ─── Dynamic display flags based on examMode ───
  // Must be defined BEFORE useMemo hooks that depend on them
  const showNormalCount = examMode !== 'ngn';
  const showNgnCount = examMode !== 'classic';

  // ─── Computed values (client needs only) ───
  const clientNeedsTotal = useMemo(() => {
    const normalTotal = CLIENT_NEEDS_CATEGORIES.reduce((sum, cn) => sum + getClientNeedCount(cn), 0);
    const ngnTotal = CLIENT_NEEDS_CATEGORIES.reduce((sum, cn) => sum + getClientNeedNgnCount(cn), 0);
    return (showNormalCount ? normalTotal : 0) + (showNgnCount ? ngnTotal : 0);
  }, [clientNeedsCounts, clientNeedsNgnCounts, showNormalCount, showNgnCount]);

  const selectedClientNeedsTotal = useMemo(() => {
    const allSelected = selectedClientNeeds.length === 0 ||
      selectedClientNeeds.length === NCLEX_CLIENT_NEEDS_CATEGORIES.length;
    if (allSelected) {
      return clientNeedsTotal;
    }
    return selectedClientNeeds.reduce((sum, cn) => {
      const normal = showNormalCount ? getClientNeedCount(cn) : 0;
      const ngn = showNgnCount ? getClientNeedNgnCount(cn) : 0;
      return sum + normal + ngn;
    }, 0);
  }, [selectedClientNeeds, clientNeedsCounts, clientNeedsNgnCounts, clientNeedsTotal, showNormalCount, showNgnCount]);

  const questionRangeMin = 5;
  const questionRangeMax = 150;

  useEffect(() => {
    if (questionCount > questionRangeMax || questionCount < questionRangeMin) {
      setQuestionCount(Math.min(questionRangeMax, Math.max(questionRangeMin, questionCount)));
    }
  }, [questionCount, questionRangeMax, questionRangeMin, testType]);

  // ─── Computed stats ───
  // Use the SPLIT (clientNeeds = normal-only, clientNeedsNgn = NGN-only) when both
  // are available. Otherwise fall back to statusCounts which is ALL questions
  // (normal + NGN) — and in that case do NOT add clientNeedsNgn on top, otherwise
  // NGN questions get double-counted (NORMAL + NGN + NGN).
  const useSplitCounts = clientNeedStatusCounts && clientNeedNgnStatusCounts;
  const activeStatusCounts = useSplitCounts ? clientNeedStatusCounts : (statusCounts || {});
  const activeNgnStatusCounts = useSplitCounts ? clientNeedNgnStatusCounts : null;

  // Total question bank respecting examMode (showNormalCount/showNgnCount defined above)
  const totalNgnBank = activeNgnStatusCounts?.total || 0;
  const normalBankTotal = activeStatusCounts.total || 0;
  const totalQuestionBank = (showNormalCount ? normalBankTotal : 0) + (showNgnCount ? totalNgnBank : 0);

  const currentAvailable = selectedClientNeedsTotal;
  const maxAllowed = Math.min(questionRangeMax, currentAvailable);

  // ─── handleSubmit ───
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    // CAT and Assessment both use the adaptive CAT engine (NCLEX spec: 85–150 questions, theta-based decisions)
    if (testType === 'cat' || testType === 'assessment') {
      setLoading(true);
      setError('');
      try {
        const token = localStorage.getItem('token');
        const response = await axios.post('/api/student/cat/start', { testType }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // Check if there's an existing session — offer to resume instead
        if (response.data.hasExistingSession) {
          const resume = window.confirm(
            `You have an active ${response.data.testType === 'assessment' ? 'Assessment' : 'CAT'} session (Question ${response.data.questionNumber}). Do you want to resume it? Click "Cancel" to abandon the old session and start fresh.`
          );
          if (resume) {
            // Resume existing session
            try {
              const resumeResponse = await axios.post('/api/student/cat/resume', {}, {
                headers: { Authorization: `Bearer ${token}` }
              });
              if (resumeResponse.data.resumed && resumeResponse.data.question) {
                navigate('/cat-session', {
                  state: { ...resumeResponse.data, testType: resumeResponse.data.testType || testType }
                });
              } else {
                setError('Could not resume session.');
              }
            } catch (resumeErr) {
              setError(resumeErr.response?.data?.message || 'Failed to resume session.');
            }
          } else {
            // Abandon old session and start fresh
            try {
              await axios.post('/api/student/cat/abandon', {}, {
                headers: { Authorization: `Bearer ${token}` }
              });
              // Retry starting new session
              const retryResponse = await axios.post('/api/student/cat/start', { testType }, {
                headers: { Authorization: `Bearer ${token}` }
              });
              const navData = { ...retryResponse.data, testType };
              navigate('/cat-session', { state: navData });
            } catch (retryErr) {
              setError(retryErr.response?.data?.message || 'Failed to start session.');
            }
          }
          return;
        }

        const navData = { ...response.data, testType };
        navigate('/cat-session', { state: navData });
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to start session. Make sure there are enough calibrated questions.');
      } finally {
        setLoading(false);
      }
      return;
    }

    const isPractice = testType === 'practice';
    const effectiveTutorMode = false; // No tutoring for assessments
    const effectiveTimed = timed;

    if (currentAvailable === 0) {
      setError('No questions are available in the selected client needs.');
      return;
    }
    if (questionCount > currentAvailable) {
      setError(`Only ${currentAvailable} questions match your current selection.`);
      return;
    }

    if (questionCount < questionRangeMin || questionCount > questionRangeMax) {
      setError(`Question count must be between ${questionRangeMin} and ${questionRangeMax}.`);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');

      // Build payload depending on which tab is active in Step 2.
      // - 'clientNeeds' tab → send clientNeeds array
      // - 'subjects' tab → send categories array
      // - both → send both (server intersects them)
      const payload = {
        questionCount,
        timed: effectiveTimed,
        tutorMode: effectiveTutorMode,
        statusFilters,
        testType,
        ...(isPractice ? { examMode, questionTypeFilter } : {})
      };

      if (categoryTab === 'subjects') {
        const categoriesPayload = selectedCategories.length > 0
          ? selectedCategories
          : [...SUBJECT_CATEGORIES];
        payload.categories = categoriesPayload;
        payload.filterMode = 'subjects';
      } else {
        // clientNeeds tab (default)
        const clientNeedsPayload = selectedClientNeeds.length > 0
          ? selectedClientNeeds
          : [...CLIENT_NEEDS_CATEGORIES];
        payload.clientNeeds = clientNeedsPayload;
        payload.filterMode = 'clientNeeds';
      }

      const response = await axios.post('/api/student/generate-test', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const navData = { ...response.data, testType };
      navigate('/test-session', { state: navData });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate test');
    } finally {
      setLoading(false);
    }
  };

  // ─── Wizard navigation helpers ───
  const handleNextFromStep1 = () => {
    setError('');
    if (testType === 'cat' || testType === 'assessment') {
      handleSubmit();
      return;
    }
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    setError('');
    // No Step 3 — generate the test directly
    handleSubmit();
  };

  const handleBack = () => {
    setError('');
    if (step > 1) {
      setStep(step - 1);
    }
  };

  // ─── Question type filter pills ───
  // Unfolding = Layered Case Study (6 questions), Standalone = Bowtie + Trend
  // Counts reflect what's currently selected in Step 2 (categories or clientNeeds).
  // If nothing selected → global counts. If categories selected → sum within those.
  // Each pill also shows a 3-chip breakdown: Correct / Incorrect / Unused.
  const computePillBreakdown = () => {
    const src = categoryTab === 'subjects' ? perCategoryByTypeStatus : perClientNeedByTypeStatus;
    const allKeys = categoryTab === 'subjects' ? SUBJECT_CATEGORIES : NCLEX_CLIENT_NEEDS_CATEGORIES;
    const selectedKeys = categoryTab === 'subjects' ? selectedCategories : selectedClientNeeds;
    const effectiveKeys = selectedKeys.length > 0 ? selectedKeys : allKeys;

    const totals = { all: { unused: 0, correct: 0, incorrect: 0, correctOnReattempt: 0, total: 0 },
                     unfolding: { unused: 0, correct: 0, incorrect: 0, correctOnReattempt: 0, total: 0 },
                     standalone: { unused: 0, correct: 0, incorrect: 0, correctOnReattempt: 0, total: 0 } };
    for (const key of effectiveKeys) {
      const entry = src?.[key];
      if (!entry) continue;
      for (const t of ['all', 'unfolding', 'standalone']) {
        const e = entry[t] || {};
        totals[t].unused += e.unused || 0;
        totals[t].correct += e.correct || 0;
        totals[t].incorrect += e.incorrect || 0;
        totals[t].correctOnReattempt += e.correctOnReattempt || 0;
        totals[t].total += e.total || 0;
      }
    }
    // Respect examMode: classic = no NGN (so unfolding/standalone = 0), ngn = only NGN (so all=unfolding+standalone)
    if (examMode === 'classic') {
      totals.unfolding = { unused: 0, correct: 0, incorrect: 0, correctOnReattempt: 0, total: 0 };
      totals.standalone = { unused: 0, correct: 0, incorrect: 0, correctOnReattempt: 0, total: 0 };
    } else if (examMode === 'ngn') {
      totals.all = {
        unused: totals.unfolding.unused + totals.standalone.unused,
        correct: totals.unfolding.correct + totals.standalone.correct,
        incorrect: totals.unfolding.incorrect + totals.standalone.incorrect,
        correctOnReattempt: totals.unfolding.correctOnReattempt + totals.standalone.correctOnReattempt,
        total: totals.unfolding.total + totals.standalone.total
      };
    }
    return totals;
  };

  const pillBreakdown = computePillBreakdown();

  // ── 'All' pill counts ──
  // Derive the 'All' card counts from the SAME source as the Question Status
  // row (activeStatusCounts + activeNgnStatusCounts) so the two always match.
  // Previously this used pillBreakdown.all (summed from perClientNeedByTypeStatus)
  // which produced DOUBLED numbers (e.g. 244 correct vs 128 real, 2188 total vs
  // 1172 real) because that backend aggregate double-counts some questions.
  // 'unfolding' and 'standalone' pills still use pillBreakdown since those are
  // type-specific (NGN case-study only) and not affected by the doubling.
  const allPillCounts = {
    unused: (showNormalCount ? (activeStatusCounts.unused || 0) : 0) + (showNgnCount ? (activeNgnStatusCounts?.unused || 0) : 0),
    correct: (showNormalCount ? (activeStatusCounts.correct || 0) : 0) + (showNgnCount ? (activeNgnStatusCounts?.correct || 0) : 0),
    incorrect: (showNormalCount ? (activeStatusCounts.incorrect || 0) : 0) + (showNgnCount ? (activeNgnStatusCounts?.incorrect || 0) : 0),
    correctOnReattempt: (showNormalCount ? (activeStatusCounts.correctOnReattempt || 0) : 0) + (showNgnCount ? (activeNgnStatusCounts?.correctOnReattempt || 0) : 0),
    total: (showNormalCount ? (activeStatusCounts.total || 0) : 0) + (showNgnCount ? (activeNgnStatusCounts?.total || 0) : 0),
  };

  const questionTypePills = [
    { key: 'all',         label: 'All',         counts: allPillCounts },
    { key: 'unfolding',   label: 'Unfolding',   counts: pillBreakdown.unfolding },
    { key: 'standalone',  label: 'Standalone',  counts: pillBreakdown.standalone }
  ];

  // ─── Render helpers ───
  const renderCheckbox = (checked, onClick) => (
    <div
      role="checkbox"
      aria-checked={checked}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onClick(); } }}
      tabIndex={0}
      className={`tc-checkbox-custom ${checked ? 'tc-checkbox-custom--checked' : ''}`}
    >
      {checked && <i className="fas fa-check" />}
    </div>
  );

  const renderRadioCircle = (active) => (
    <div className={`tc-radio-circle`}>
      <div className="tc-radio-circle__inner" style={{ background: active ? '#2196F3' : 'transparent' }} />
    </div>
  );

  // ═══════════════════════════════════════════════
  // STEP 1: Test Settings
  // ═══════════════════════════════════════════════
  const renderStep1 = () => (
    <div className="tc-step" key="step1">
      {/* Q-BANK MODE */}
      <div className="tc-section-title">Q-BANK MODE</div>
      <div>
        {/* Tutorial Toggle — only for practice mode */}
        {testType === 'practice' && (
          <div className="tc-toggle-row">
            <div className="tc-toggle-label" onClick={() => handleTutorToggle(!tutorMode)}>
              <i className="fas fa-book-open" />
              <span>Tutorial</span>
            </div>
            <label className="tc-toggle">
              <input type="checkbox" checked={tutorMode} onChange={() => handleTutorToggle(!tutorMode)} />
              <span className="tc-toggle__slider" />
            </label>
          </div>
        )}

        {/* Timed Toggle — always available, forced on for CAT/assessment */}
        <div className="tc-toggle-row" style={{ opacity: (testType === 'cat' || testType === 'assessment') ? 0.5 : 1 }}>
          <div className="tc-toggle-label" onClick={() => {
            if (testType === 'cat' || testType === 'assessment') return;
            handleTimedToggle(!timed);
          }}>
            <i className="fas fa-clock" />
            <span>Timed{(testType === 'cat' || testType === 'assessment') ? ' (Required)' : ''}</span>
          </div>
          <label className="tc-toggle">
            <input
              type="checkbox"
              checked={testType === 'cat' || testType === 'assessment' ? true : timed}
              disabled={testType === 'cat' || testType === 'assessment'}
              onChange={() => handleTimedToggle(!timed)}
            />
            <span className="tc-toggle__slider" />
          </label>
        </div>

        {/* CAT Toggle */}
        <div className="tc-toggle-row">
          <div className="tc-toggle-label" onClick={() => setTestType(testType === 'cat' ? 'practice' : 'cat')}>
            <i className="fas fa-brain" />
            <span>CAT (Adaptive Test)</span>
          </div>
          <label className="tc-toggle">
            <input
              type="checkbox"
              checked={testType === 'cat'}
              onChange={() => setTestType(testType === 'cat' ? 'practice' : 'cat')}
            />
            <span className="tc-toggle__slider" />
          </label>
        </div>

        {/* Readiness Assessment */}
        <div className="tc-assessment-row" onClick={() => setTestType(testType === 'assessment' ? 'practice' : 'assessment')}>
          <input
            type="checkbox"
            className="tc-assessment-checkbox"
            checked={testType === 'assessment'}
            onChange={() => setTestType(testType === 'assessment' ? 'practice' : 'assessment')}
          />
          <span className="tc-assessment-text">Readiness Assessment</span>
        </div>
      </div>

      {/* Tutorial Info Box */}
      {tutorMode && testType === 'practice' && (
        <div className="tc-info-box">
          <div className="tc-info-box__header">
            <i className="fas fa-file-alt" />
            <span>Tutorial</span>
          </div>
          <div className="tc-info-box__body">
            Tutorial mode shows the correct answer and detailed rationale immediately after you answer each question. Use this mode when learning new material or reviewing weak areas. No timer is used in tutorial mode.
          </div>
        </div>
      )}

      {/* TEST TYPE — hide for CAT and Assessment */}
      {testType === 'practice' && (
        <>
          <div className="tc-section-title">TEST TYPE</div>
          <div className="tc-radio-group">
            {['mixed', 'classic', 'ngn'].map((type) => (
              <div
                key={type}
                className={`tc-radio-item tc-radio-item--horizontal ${examMode === type ? 'tc-radio-item--active' : ''}`}
                onClick={() => setExamMode(type)}
              >
                {renderRadioCircle(examMode === type)}
                <span className="tc-radio-text">
                  {type === 'mixed' ? 'Mixed' : type === 'classic' ? 'Classic' : 'NGN'}
                </span>
              </div>
            ))}
          </div>

          {/* ORGANIZATION — drives what the QUESTION TYPES pills count.
              User picks Subjects or Client Needs here; the actual category
              CHECKBOX selection still happens in Step 2, but the pills in
              Step 1 already reflect the chosen organization mode (and any
              categories they pre-selected in Step 2 via the Back button). */}
          <div className="tc-section-title">ORGANIZATION</div>
          <div className="tc-radio-group">
            <div
              className={`tc-radio-item tc-radio-item--horizontal ${categoryTab === 'subjects' ? 'tc-radio-item--active' : ''}`}
              onClick={() => setCategoryTab('subjects')}
            >
              {renderRadioCircle(categoryTab === 'subjects')}
              <span className="tc-radio-text">Subject or System</span>
            </div>
            <div
              className={`tc-radio-item tc-radio-item--horizontal ${categoryTab === 'clientNeeds' ? 'tc-radio-item--active' : ''}`}
              onClick={() => setCategoryTab('clientNeeds')}
            >
              {renderRadioCircle(categoryTab === 'clientNeeds')}
              <span className="tc-radio-text">Client Need Areas</span>
            </div>
          </div>

          {/* QUESTION TYPES — counts reflect ORGANIZATION + selected categories.
              Each pill shows: total count + 3 mini-chips (Correct/Incorrect/Unused).
              Clicking a pill filters the test by that type. */}
          {examMode !== 'classic' && (
            <>
              <div className="tc-section-title">QUESTION TYPES</div>
              <div className="tc-filter-pills" style={{ flexWrap: 'wrap', gap: '8px' }}>
                {questionTypePills.map((pill) => {
                  const isActive = pill.key === 'all'
                    ? questionTypeFilter.length === 0
                    : questionTypeFilter.includes(pill.key);
                  const c = pill.counts;
                  const total = c.total || 0;
                  const correct = c.correct || 0;
                  const incorrect = c.incorrect || 0;
                  const unused = c.unused || 0;
                  const reattempt = c.correctOnReattempt || 0;

                  return (
                    <div
                      key={pill.key}
                      className={`tc-filter-pill ${isActive ? 'tc-filter-pill--active' : ''}`}
                      onClick={() => {
                        if (pill.key === 'all') {
                          setQuestionTypeFilter([]);
                        } else {
                          setQuestionTypeFilter((prev) => {
                            const next = prev.includes(pill.key)
                              ? prev.filter((k) => k !== pill.key)
                              : [...prev, pill.key];
                            return next;
                          });
                        }
                      }}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'stretch',
                        padding: '8px 12px', minWidth: '110px', gap: '4px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{pill.label}</span>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', color: isActive ? '#4338ca' : '#475569' }}>{total}</span>
                      </div>
                      {total > 0 && (
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.6rem', padding: '1px 5px', borderRadius: '8px', background: '#dcfce7', color: '#16a34a', fontWeight: 700 }}>
                            ✓ {correct}
                          </span>
                          {reattempt > 0 && (
                            <span style={{ fontSize: '0.6rem', padding: '1px 5px', borderRadius: '8px', background: '#fef3c7', color: '#d97706', fontWeight: 700 }}>
                              ↻ {reattempt}
                            </span>
                          )}
                          <span style={{ fontSize: '0.6rem', padding: '1px 5px', borderRadius: '8px', background: '#fecaca', color: '#dc2626', fontWeight: 700 }}>
                            ✗ {incorrect}
                          </span>
                          <span style={{ fontSize: '0.6rem', padding: '1px 5px', borderRadius: '8px', background: '#f1f5f9', color: '#64748b', fontWeight: 700 }}>
                            ○ {unused}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* QUESTION STATUS — vertical selectable list with 5 counters */}
          <div className="tc-section-title">QUESTION STATUS</div>
          <div className="tc-status-list">
            {[
              {
                key: 'correct',
                label: 'Correct',
                count: showNormalCount ? (activeStatusCounts.correct || 0) : 0,
                ngnCount: showNgnCount ? (activeNgnStatusCounts?.correct || 0) : 0,
                color: '#16a34a', bg: '#dcfce7', desc: 'Answered correctly on first attempt'
              },
              {
                key: 'incorrect',
                label: 'Incorrect',
                count: showNormalCount ? (activeStatusCounts.incorrect || 0) : 0,
                ngnCount: showNgnCount ? (activeNgnStatusCounts?.incorrect || 0) : 0,
                color: '#dc2626', bg: '#fecaca', desc: 'Answered incorrectly, not yet re-attempted'
              },
              {
                key: 'correctOnReattempt',
                label: 'Correct on Reattempt',
                count: showNormalCount ? (activeStatusCounts.correctOnReattempt || 0) : 0,
                ngnCount: showNgnCount ? (activeNgnStatusCounts?.correctOnReattempt || 0) : 0,
                color: '#d97706', bg: '#fef3c7', desc: 'Was incorrect before, now answered correctly'
              },
              {
                key: 'unused',
                label: 'Unused',
                count: showNormalCount ? (activeStatusCounts.unused || 0) : 0,
                ngnCount: showNgnCount ? (activeNgnStatusCounts?.unused || 0) : 0,
                color: '#64748b', bg: '#f1f5f9', desc: 'Never seen in any test'
              },
              {
                key: 'all',
                label: 'Total Available',
                // IMPORTANT: count must be NORMAL-ONLY here. The rendering below
                // computes `combined = count + ngnCount`, so if count already
                // includes NGN (e.g. via totalQuestionBank = normal+NGN) the NGN
                // portion gets added twice → counter shows ~2x the real NGN count.
                count: showNormalCount ? normalBankTotal : 0,
                ngnCount: showNgnCount ? totalNgnBank : 0,
                color: '#4338ca', bg: '#eef2ff', desc: 'All questions in your QBank'
              }
            ].map((status) => {
              // Map 'all' and 'correctOnReattempt' to the statusFilters keys
              const filterKey = status.key === 'all' ? null : status.key === 'correctOnReattempt' ? 'correct' : status.key;
              const isActive = status.key === 'all'
                ? (statusFilters.unused && statusFilters.incorrect && statusFilters.correct && statusFilters.marked && statusFilters.omitted)
                : (filterKey ? statusFilters[filterKey] : false);
              const combined = status.count + status.ngnCount;

              return (
                <div
                  key={status.key}
                  className={`tc-radio-item ${isActive ? 'tc-radio-item--active' : ''}`}
                  onClick={() => {
                    if (status.key === 'all') {
                      // "Total Available" = select ALL statuses
                      setStatusFilters({ unused: true, incorrect: true, marked: true, omitted: true, correct: true });
                    } else if (status.key === 'correctOnReattempt') {
                      // "Correct on Reattempt" → only correct filter (which includes reattempt in server logic)
                      setStatusFilters({ unused: false, incorrect: false, marked: false, omitted: false, correct: !statusFilters.correct });
                    } else {
                      setStatusFilters(prev => ({ ...prev, [status.key]: !prev[status.key] }));
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: `1.5px solid ${isActive ? status.color : '#e2e8f0'}`,
                    background: isActive ? status.bg : '#fff',
                    cursor: 'pointer',
                    marginBottom: '8px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {renderRadioCircle(isActive)}
                  <div style={{ flex: 1, marginLeft: '8px' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: isActive ? status.color : '#1e293b' }}>
                      {status.label}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                      {status.desc}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {status.ngnCount > 0 && (
                      <span className="tc-status-count" style={{ color: '#2E7D32', fontSize: 11 }}>
                        +{status.ngnCount} NGN
                      </span>
                    )}
                    <span style={{
                      fontSize: '1.1rem',
                      fontWeight: 800,
                      color: isActive ? status.color : '#475569',
                      minWidth: '32px',
                      textAlign: 'right'
                    }}>
                      {combined}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* TEST LENGTH */}
          <div className="tc-section-title">TEST LENGTH</div>
          <div className="tc-count-input-wrap">
            <div className="tc-count-description">
              Number of questions per test — maximum of {maxAllowed}
            </div>
            <input
              type="number"
              className="tc-count-input"
              value={questionCountInput}
              onChange={(e) => {
                const inputValue = e.target.value;
                setQuestionCountInput(inputValue);
                if (inputValue === '') return;
                const value = parseInt(inputValue, 10);
                if (!isNaN(value)) {
                  setQuestionCount(value);
                }
              }}
              onBlur={(e) => {
                const value = parseInt(e.target.value, 10);
                if (isNaN(value) || value < questionRangeMin) {
                  setQuestionCount(questionRangeMin);
                  setQuestionCountInput(String(questionRangeMin));
                } else if (value > maxAllowed) {
                  setQuestionCount(maxAllowed);
                  setQuestionCountInput(String(maxAllowed));
                } else {
                  setQuestionCount(value);
                  setQuestionCountInput(String(value));
                }
              }}
              min={questionRangeMin}
              max={maxAllowed}
            />
          </div>
        </>
      )}

      {/* Assessment info + proctoring warning */}
      {testType === 'assessment' && (
        <>
          {/* Proctoring Warning — dismissible */}
          {!dismissedBanners['assessment-proctoring'] && (
            <div className="tc-info-box" style={{ borderColor: '#C62828', position: 'relative' }}>
              <button
                type="button"
                onClick={() => dismissBanner('assessment-proctoring')}
                style={{ position: 'absolute', top: 8, right: 12, background: 'none', border: 'none', color: '#fff', fontSize: '1rem', cursor: 'pointer', opacity: 0.7 }}
              >
                <i className="fas fa-times" />
              </button>
              <div className="tc-info-box__header" style={{ background: '#C62828' }}>
                <i className="fas fa-video" />
                <span>Proctoring Enabled</span>
              </div>
              <div className="tc-info-box__body">
                This assessment is proctored. Your screen, webcam, and browser activity are monitored throughout the exam. Leaving the test window, switching tabs, or using unauthorized materials will be flagged as a violation and may result in automatic termination of your exam. Ensure you are in a quiet, well-lit environment with no distractions before proceeding.
              </div>
            </div>
          )}
          {/* Assessment Info */}
          <div className="tc-info-box" style={{ borderColor: '#FFE0B2' }}>
            <div className="tc-info-box__header" style={{ background: 'var(--orange)' }}>
              <i className="fas fa-clipboard-check" />
              <span>Readiness Assessment</span>
            </div>
            <div className="tc-info-box__body">
              Assessment mode uses real NCLEX CAT. The algorithm selects questions based on your ability, adjusting difficulty as you answer. Fixed at 150 questions with timed mode. Pause and tutorial features are disabled. The timer cannot be stopped once the assessment begins.
            </div>
          </div>
        </>
      )}

      {/* CAT info */}
      {testType === 'cat' && (
        <>
          <div className="tc-info-box" style={{ borderColor: '#E1BEE7' }}>
            <div className="tc-info-box__header" style={{ background: '#7B1FA2' }}>
              <i className="fas fa-brain" />
              <span>CAT Mode</span>
            </div>
            <div className="tc-info-box__body">
              CAT automatically selects questions based on your ability level. The test ends when the algorithm determines a pass/fail result with 95% confidence. No need to select categories or question count. Tutorial and pause features are disabled during CAT.
            </div>
          </div>
        </>
      )}
    </div>
  );

  // ═══════════════════════════════════════════════
  // STEP 2: Category / Client Need Selection (with tab toggle)
  // ═══════════════════════════════════════════════
  const renderStep2ClientNeeds = () => {
    // Helper: get per-clientNeed status counts
    const getStatusFor = (clientNeed, isNgn) => {
      const src = isNgn ? perClientNeedNgnStatus : perClientNeedStatus;
      const entry = src?.[clientNeed] || {};
      return {
        unused: entry.unused || 0,
        correct: entry.correct || 0,
        incorrect: entry.incorrect || 0,
        correctOnReattempt: entry.correctOnReattempt || 0,
        marked: entry.marked || 0,
        omitted: entry.omitted || 0,
        total: entry.total || 0
      };
    };

    // Helper: aggregate counters across a list of items (for the summary card)
    const aggregateSelected = (list, allList, getFn, isNgn) => {
      const allSelected = list.length === 0 || list.length === allList.length;
      const effectiveList = allSelected ? allList : list;
      const totals = { unused: 0, correct: 0, incorrect: 0, correctOnReattempt: 0, marked: 0, omitted: 0, total: 0 };
      for (const item of effectiveList) {
        const s = getFn(item, isNgn);
        totals.unused += s.unused;
        totals.correct += s.correct;
        totals.incorrect += s.incorrect;
        totals.correctOnReattempt += s.correctOnReattempt;
        totals.marked += s.marked;
        totals.omitted += s.omitted;
        totals.total += s.total;
      }
      return totals;
    };

    // Tab toggle: Subjects (13 categories) vs Client Needs (15 clientNeeds)
    const tabToggle = (
      <div style={{ display: 'flex', gap: '4px', padding: '4px', background: '#f1f5f9', borderRadius: '8px', marginBottom: '12px' }}>
        <button
          type="button"
          onClick={() => setCategoryTab('subjects')}
          style={{
            flex: 1, padding: '8px 12px', border: 'none', borderRadius: '6px',
            background: categoryTab === 'subjects' ? '#fff' : 'transparent',
            color: categoryTab === 'subjects' ? '#4338ca' : '#64748b',
            fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
            boxShadow: categoryTab === 'subjects' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
          }}
        >
          Subjects
        </button>
        <button
          type="button"
          onClick={() => setCategoryTab('clientNeeds')}
          style={{
            flex: 1, padding: '8px 12px', border: 'none', borderRadius: '6px',
            background: categoryTab === 'clientNeeds' ? '#fff' : 'transparent',
            color: categoryTab === 'clientNeeds' ? '#4338ca' : '#64748b',
            fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
            boxShadow: categoryTab === 'clientNeeds' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
          }}
        >
          Client Needs
        </button>
      </div>
    );

    // ── Subjects tab ──
    if (categoryTab === 'subjects') {
      const allSelected = selectedCategories.length === SUBJECT_CATEGORIES.length;
      const normalAgg = aggregateSelected(selectedCategories, SUBJECT_CATEGORIES, getCategoryStatus, false);
      const ngnAgg = aggregateSelected(selectedCategories, SUBJECT_CATEGORIES, getCategoryStatus, true);

      return (
        <div className="tc-step" key="step2-subjects">
          {tabToggle}
          <div className="tc-section-title">SUBJECT AREAS</div>

          {/* Per-status summary card */}
          <div style={{
            padding: '12px 14px', borderRadius: '10px',
            background: 'linear-gradient(135deg, #eef2ff, #e0f2fe)',
            border: '1px solid #c7d2fe', marginBottom: '12px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4338ca', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Selected Question Pool
              </span>
              <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#4338ca' }}>
                {(showNormalCount ? normalAgg.total : 0) + (showNgnCount ? ngnAgg.total : 0)}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #e0e7ff' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#64748b' }}>
                  {(showNormalCount ? normalAgg.unused : 0) + (showNgnCount ? ngnAgg.unused : 0)}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '2px', lineHeight: '1.2' }}>Unused</div>
              </div>
              <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #dcfce7' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#16a34a' }}>
                  {(showNormalCount ? normalAgg.correct : 0) + (showNgnCount ? ngnAgg.correct : 0)}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#16a34a', marginTop: '2px', lineHeight: '1.2' }}>Correct</div>
              </div>
              <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #fecaca' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#dc2626' }}>
                  {(showNormalCount ? normalAgg.incorrect : 0) + (showNgnCount ? ngnAgg.incorrect : 0)}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#dc2626', marginTop: '2px', lineHeight: '1.2' }}>Incorrect</div>
              </div>
              <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #fef3c7' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#d97706' }}>
                  {(showNormalCount ? normalAgg.correctOnReattempt : 0) + (showNgnCount ? ngnAgg.correctOnReattempt : 0)}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#d97706', marginTop: '2px', lineHeight: '1.2' }}>Reattempt</div>
              </div>
              <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #fce7f3' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#db2777' }}>
                  {(showNormalCount ? normalAgg.marked : 0) + (showNgnCount ? ngnAgg.marked : 0)}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#db2777', marginTop: '2px', lineHeight: '1.2' }}>Marked</div>
              </div>
              <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#6b7280' }}>
                  {(showNormalCount ? normalAgg.omitted : 0) + (showNgnCount ? ngnAgg.omitted : 0)}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#6b7280', marginTop: '2px', lineHeight: '1.2' }}>Omitted</div>
              </div>
            </div>
          </div>

          <div className="tc-checkbox-list-header">
            <span>Select All</span>
            {renderCheckbox(allSelected, handleSelectAllCategories)}
          </div>
          <hr className="tc-divider" />
          <div className="tc-checkbox-list">
            {SUBJECT_CATEGORIES.map((category) => {
              const isSelected = selectedCategories.includes(category);
              const statusNormal = getCategoryStatus(category, false);
              const statusNgn = getCategoryStatus(category, true);
              const combinedUnused = (showNormalCount ? statusNormal.unused : 0) + (showNgnCount ? statusNgn.unused : 0);
              const combinedCorrect = (showNormalCount ? statusNormal.correct : 0) + (showNgnCount ? statusNgn.correct : 0);
              const combinedIncorrect = (showNormalCount ? statusNormal.incorrect : 0) + (showNgnCount ? statusNgn.incorrect : 0);
              const combinedReattempt = (showNormalCount ? statusNormal.correctOnReattempt : 0) + (showNgnCount ? statusNgn.correctOnReattempt : 0);
              const combinedTotal = (showNormalCount ? statusNormal.total : 0) + (showNgnCount ? statusNgn.total : 0);

              return (
                <div
                  key={category}
                  className="tc-checkbox-item"
                  onClick={() => handleCategoryToggle(category)}
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: '6px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {renderCheckbox(isSelected, () => handleCategoryToggle(category))}
                    <span className="tc-checkbox-item-name">{category}</span>
                    <span className="tc-count-badge" style={{ marginLeft: 'auto' }}>{combinedTotal}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginLeft: '34px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px', background: '#f1f5f9', color: '#64748b', fontWeight: 600 }}>
                      Unused: {combinedUnused}
                    </span>
                    <span style={{ fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px', background: '#dcfce7', color: '#16a34a', fontWeight: 600 }}>
                      Correct: {combinedCorrect}
                    </span>
                    <span style={{ fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px', background: '#fecaca', color: '#dc2626', fontWeight: 600 }}>
                      Incorrect: {combinedIncorrect}
                    </span>
                    <span style={{ fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px', background: '#fef3c7', color: '#d97706', fontWeight: 600 }}>
                      Reattempt: {combinedReattempt}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ── Client Needs tab (default) ──
    const allSelected = selectedClientNeeds.length === NCLEX_CLIENT_NEEDS_CATEGORIES.length;
    const normalAgg = aggregateSelected(selectedClientNeeds, NCLEX_CLIENT_NEEDS_CATEGORIES, getStatusFor, false);
    const ngnAgg = aggregateSelected(selectedClientNeeds, NCLEX_CLIENT_NEEDS_CATEGORIES, getStatusFor, true);

    return (
      <div className="tc-step" key="step2-clientneeds">
        {tabToggle}
        <div className="tc-section-title">CLIENT NEED AREAS</div>

        {/* Per-status summary card */}
        <div style={{
          padding: '12px 14px', borderRadius: '10px',
          background: 'linear-gradient(135deg, #eef2ff, #e0f2fe)',
          border: '1px solid #c7d2fe', marginBottom: '12px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4338ca', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Selected Question Pool
            </span>
            <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#4338ca' }}>
              {(showNormalCount ? normalAgg.total : 0) + (showNgnCount ? ngnAgg.total : 0)}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #e0e7ff' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#64748b' }}>
                {(showNormalCount ? normalAgg.unused : 0) + (showNgnCount ? ngnAgg.unused : 0)}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '2px', lineHeight: '1.2' }}>Unused</div>
            </div>
            <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #dcfce7' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#16a34a' }}>
                {(showNormalCount ? normalAgg.correct : 0) + (showNgnCount ? ngnAgg.correct : 0)}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#16a34a', marginTop: '2px', lineHeight: '1.2' }}>Correct</div>
            </div>
            <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #fecaca' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#dc2626' }}>
                {(showNormalCount ? normalAgg.incorrect : 0) + (showNgnCount ? ngnAgg.incorrect : 0)}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#dc2626', marginTop: '2px', lineHeight: '1.2' }}>Incorrect</div>
            </div>
            <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #fef3c7' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#d97706' }}>
                {(showNormalCount ? normalAgg.correctOnReattempt : 0) + (showNgnCount ? ngnAgg.correctOnReattempt : 0)}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#d97706', marginTop: '2px', lineHeight: '1.2' }}>Reattempt</div>
            </div>
            <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #fce7f3' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#db2777' }}>
                {(showNormalCount ? normalAgg.marked : 0) + (showNgnCount ? ngnAgg.marked : 0)}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#db2777', marginTop: '2px', lineHeight: '1.2' }}>Marked</div>
            </div>
            <div style={{ textAlign: 'center', padding: '6px 4px', background: '#fff', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#6b7280' }}>
                {(showNormalCount ? normalAgg.omitted : 0) + (showNgnCount ? ngnAgg.omitted : 0)}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', marginTop: '2px', lineHeight: '1.2' }}>Omitted</div>
            </div>
          </div>
        </div>

        <div className="tc-checkbox-list-header">
          <span>Select All</span>
          {renderCheckbox(allSelected, handleSelectAllClientNeeds)}
        </div>
        <hr className="tc-divider" />
        <div className="tc-checkbox-list">
          {NCLEX_CLIENT_NEEDS_CATEGORIES.map((clientNeed) => {
            const count = showNormalCount ? getClientNeedCount(clientNeed) : 0;
            const ngnCount = showNgnCount ? getClientNeedNgnCount(clientNeed) : 0;
            const isSelected = selectedClientNeeds.includes(clientNeed);
            const statusNormal = getStatusFor(clientNeed, false);
            const statusNgn = getStatusFor(clientNeed, true);

            const combinedUnused = (showNormalCount ? statusNormal.unused : 0) + (showNgnCount ? statusNgn.unused : 0);
            const combinedCorrect = (showNormalCount ? statusNormal.correct : 0) + (showNgnCount ? statusNgn.correct : 0);
            const combinedIncorrect = (showNormalCount ? statusNormal.incorrect : 0) + (showNgnCount ? statusNgn.incorrect : 0);
            const combinedReattempt = (showNormalCount ? statusNormal.correctOnReattempt : 0) + (showNgnCount ? statusNgn.correctOnReattempt : 0);

            return (
              <div
                key={clientNeed}
                className="tc-checkbox-item"
                onClick={() => handleClientNeedToggle(clientNeed)}
                style={{ flexDirection: 'column', alignItems: 'stretch', gap: '6px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {renderCheckbox(isSelected, () => handleClientNeedToggle(clientNeed))}
                  <span className="tc-checkbox-item-name">{clientNeed}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
                    {showNgnCount && ngnCount > 0 && (
                      <span className="tc-count-badge" style={{ background: '#E8F5E9', color: '#2E7D32', fontSize: 11, fontWeight: 600 }}>
                        {ngnCount} NGN
                      </span>
                    )}
                    {showNormalCount && <span className="tc-count-badge">{count}</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px', marginLeft: '34px', flexWrap: 'wrap' }}>
                  <span style={{
                    fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px',
                    background: '#f1f5f9', color: '#64748b', fontWeight: 600
                  }}>
                    Unused: {combinedUnused}
                  </span>
                  <span style={{
                    fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px',
                    background: '#dcfce7', color: '#16a34a', fontWeight: 600
                  }}>
                    Correct: {combinedCorrect}
                  </span>
                  <span style={{
                    fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px',
                    background: '#fecaca', color: '#dc2626', fontWeight: 600
                  }}>
                    Incorrect: {combinedIncorrect}
                  </span>
                  <span style={{
                    fontSize: '0.65rem', padding: '2px 7px', borderRadius: '10px',
                    background: '#fef3c7', color: '#d97706', fontWeight: 600
                  }}>
                    Reattempt: {combinedReattempt}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ═══════════════════════════════════════════════
  // Header title based on step
  // ═══════════════════════════════════════════════
  const getHeaderTitle = () => {
    switch (step) {
      case 1: return 'Create Test';
      case 2: return 'Client Need Areas';
      default: return 'Create Test';
    }
  };

  // ═══════════════════════════════════════════════
  // Main render
  // ═══════════════════════════════════════════════
  return (
    <div className="tc-wizard">
      {/* Header */}
      <div className="tc-header">
        {step > 1 && (
          <button className="tc-header__back" onClick={handleBack} type="button">
            <i className="fas fa-arrow-left" />
            <span className="tc-header__back-text">Back</span>
          </button>
        )}
        <span className="tc-header__title">{getHeaderTitle()}</span>
        <div style={{ width: step > 1 ? 80 : 0 }} /> {/* Spacer for centering */}
      </div>

      {/* Error messages */}
      {error && (
        <div className="tc-error">
          <i className="fas fa-exclamation-circle" />
          <span>{error}</span>
        </div>
      )}
      {countLoadError && (
        <div className="tc-error" style={{ background: '#FFF3E0', color: '#E65100' }}>
          <i className="fas fa-exclamation-triangle" />
          <span>{countLoadError}</span>
        </div>
      )}

      {/* Content */}
      <div className="tc-content">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2ClientNeeds()}
      </div>

      {/* Bottom Action Buttons */}
      {(step === 1 && testType === 'assessment') && (
        <div className="tc-actions">
          <button
            className="tc-btn-next tc-btn-next--full tc-btn-generate"
            type="button"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'START ASSESSMENT'}
          </button>
        </div>
      )}

      {(step === 1 && testType === 'cat') && (
        <div className="tc-actions">
          <button
            className="tc-btn-next tc-btn-next--full tc-btn-generate"
            type="button"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'START CAT'}
          </button>
        </div>
      )}

      {(step === 1 && testType === 'practice') && (
        <div className="tc-actions">
          <button
            className="tc-btn-next tc-btn-next--full"
            type="button"
            onClick={handleNextFromStep1}
          >
            Next <i className="fas fa-arrow-right" />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="tc-actions">
          <button className="tc-btn-back" type="button" onClick={handleBack}>
            Back
          </button>
          <button
            className="tc-btn-next tc-btn-generate"
            type="button"
            onClick={handleNextFromStep2}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'GENERATE TEST'}
          </button>
        </div>
      )}

      {/* Loading overlay */}
      {loading && (
        <div className="tc-loading">
          <div className="tc-loading__spinner" />
          <span className="tc-loading__text">
            {testType === 'cat' ? 'Starting CAT...' : testType === 'assessment' ? 'Initializing proctoring...' : 'Loading question pool...'}
          </span>
        </div>
      )}

    </div>
  );
};

export default TestCustomization;
