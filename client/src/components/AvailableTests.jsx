import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

// ──────────────────────────────────────────────────────────────────────────────
// 🛑 PROCTORING KILL SWITCH — mirrors the one in useProctoring.js.
// When `false`, the "Proctored Test" warning modal is bypassed and proctored
// tests start exactly like non-proctored tests (no camera/screen warnings).
// Flip back to `true` together with the flag in useProctoring.js to restore.
// ──────────────────────────────────────────────────────────────────────────────
const PROCTORING_ENABLED = false;

const AvailableTests = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [proctorWarningTest, setProctorWarningTest] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTests = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('/api/student/available-tests', {
          headers: { Authorization: `Bearer ${token}` }
        });
        // Backend returns { tests: [...], exhaustedCount: N }
        const data = response.data;
        setTests(Array.isArray(data.tests) ? data.tests : (Array.isArray(data) ? data : []));
      } catch (error) {
        console.error('Error fetching tests:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTests();
  }, []);

  const handleStartTest = async (testId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/student/test/${testId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const test = response.data;
      
      const questions = test.questions.map(q => ({
        _id: q._id,
        type: q.type,
        questionText: q.questionText,
        questionImageUrl: q.questionImageUrl,
        options: q.options,
        correctAnswer: q.correctAnswer,
        rationale: q.rationale,
        rationaleImageUrl: q.rationaleImageUrl,
        highlightStart: q.highlightStart,
        highlightEnd: q.highlightEnd,
        highlightSelectableWords: q.highlightSelectableWords,
        highlightCorrectWords: q.highlightCorrectWords,
        matrixRows: q.matrixRows,
        matrixColumns: q.matrixColumns,
        hotspotImageUrl: q.hotspotImageUrl,
        hotspotTargets: q.hotspotTargets,
        clozeTemplate: q.clozeTemplate,
        clozeBlanks: q.clozeBlanks,
        clientNeed: q.clientNeed || q.category,
        category: q.category,
        scenario: q.scenario,
        sections: q.sections,
        questions: q.questions,
        isNextGen: q.isNextGen,
      }));

      const settings = {
        timed: true,
        tutorMode: false,
        totalQuestions: questions.length,
        timeLimit: test.duration,
        testName: test.title,
        testId: test._id,
        fromPreparedTest: true,
        // 🛑 Proctoring globally disabled — pass false so TestSession's
        // useProctoring hook also sees enabled=false. The hook's own kill
        // switch is the primary guard, but this keeps the data flow honest.
        proctored: PROCTORING_ENABLED && Boolean(test.proctored),
      };

      navigate('/test-session', { state: { questions, settings } });
    } catch (error) {
      console.error('Error starting test:', error);
      alert('Failed to load test. Please try again.');
    }
  };

  const filteredTests = tests.filter(test =>
    test.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    test.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="data-table"><p>Loading tests...</p></div>;

  return (
    <div className="data-table">
      <div className="table-header available-tests-header mb-4">
        <h4 className="mb-0">Available Tests</h4>
        <div className="input-group available-tests-search-group" style={{ width: 'min(300px, 100%)' }}>
          <input
            type="text"
            className="form-control"
            placeholder="Search tests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="btn btn-outline-primary">Search</button>
        </div>
      </div>

      {filteredTests.length === 0 ? (
        <p className="text-muted">No tests available</p>
      ) : (
        filteredTests.map(test => (
          <div className="test-card" key={test._id}>
            <div className="d-flex justify-content-between align-items-start mb-2">
              <h4>{test.title}</h4>
              <div className="d-flex gap-2">
                <span className="badge bg-primary">{test.category}</span>
                {/* 🛑 Hide "Proctored" badge when proctoring is globally disabled. */}
                {PROCTORING_ENABLED && test.proctored && <span className="badge bg-warning text-dark">Proctored</span>}
              </div>
            </div>
            <p className="text-muted">{test.description}</p>
            <div className="test-meta">
              <span><i className="fas fa-question-circle me-1"></i>{test.questionCount} Questions</span>
              <span><i className="fas fa-clock me-1"></i>{test.duration} min</span>
              <span><i className="fas fa-trophy me-1"></i>Pass: {test.passingScore}%</span>
              {test.maxAttempts > 0 && (
                <span><i className="fas fa-redo me-1"></i>{test.attemptsUsed}/{test.maxAttempts} attempts</span>
              )}
            </div>
            {test.maxAttempts > 0 ? (
              <button
                className="start-test-btn"
                onClick={() => {
                  // 🛑 Proctoring disabled globally — skip warning modal,
                  // start proctored tests the same way as non-proctored.
                  if (PROCTORING_ENABLED && test.proctored) {
                    setProctorWarningTest(test);
                    return;
                  }
                  handleStartTest(test._id);
                }}
              >
                <i className="fas fa-play me-1"></i>Start Test
                <span style={{ marginLeft: '8px', fontSize: '0.8rem', opacity: 0.8 }}>({test.attemptsRemaining} of {test.maxAttempts} left)</span>
              </button>
            ) : (
              <button
                className="start-test-btn"
                onClick={() => {
                  // 🛑 Proctoring disabled globally — skip warning modal,
                  // start proctored tests the same way as non-proctored.
                  if (PROCTORING_ENABLED && test.proctored) {
                    setProctorWarningTest(test);
                    return;
                  }
                  handleStartTest(test._id);
                }}
              >
                <i className="fas fa-play me-1"></i>Start Test
              </button>
            )}
          </div>
        ))
      )}


      {/* 🛑 Proctoring disabled globally — modal never renders when
          PROCTORING_ENABLED is false. Preserved for re-enablement. */}
      {PROCTORING_ENABLED && proctorWarningTest && (
        <div className="student-notification-popup-overlay" role="dialog" aria-modal="true" aria-label="Proctored test warning">
          <div className="student-notification-popup-backdrop" onClick={() => setProctorWarningTest(null)} />
          <div className="student-notification-popup-card">
            <div className="student-notification-popup-header">
              <div className="student-notification-popup-icon"><i className="fas fa-shield-alt" /></div>
              <div>
                <div className="student-notification-popup-eyebrow">Proctored Test</div>
                <h3>Read before you continue</h3>
              </div>
            </div>
            <div className="student-notification-popup-body">
              <ul style={{ marginBottom: 0, paddingLeft: '18px' }}>
                <li>Fullscreen is required throughout this test.</li>
                <li>Switching tabs, minimizing, or exiting fullscreen will trigger violations.</li>
                <li>Camera and microphone access are required.</li>
                <li>Periodic webcam snapshots will be captured for proctoring review.</li>
                <li>Repeated violations may auto-submit your test.</li>
              </ul>
            </div>
            <div className="student-notification-popup-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setProctorWarningTest(null)}>Cancel</button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const testId = proctorWarningTest?._id;
                  setProctorWarningTest(null);
                  if (testId) handleStartTest(testId);
                }}
              >I Understand, Start Test</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AvailableTests;
