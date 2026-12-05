import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import TestReviewExamView from '../components/TestReviewExamView';
import ProctoringReviewPanel from '../components/admin/ProctoringReviewPanel';

const AdminTestReviewPage = () => {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [showProctoringPanel, setShowProctoringPanel] = useState(false);

  // Proctoring review panel is SUPERADMIN-ONLY.
  // Regular admins can still view the test result, just not the proctoring data
  // (snapshots, screen recording, violation log).
  const isSuperAdmin = user?.role === 'superadmin';

  const fetchReview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.get(`/api/admin/test-results/${resultId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTestResult(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load test review');
    } finally {
      setLoading(false);
    }
  }, [resultId]);

  useEffect(() => {
    if (resultId) {
      fetchReview();
    } else {
      setError('Missing test result ID');
      setLoading(false);
    }
  }, [resultId, fetchReview]);

  if (loading) {
    return <div className="p-4">Loading test review...</div>;
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="alert alert-danger">{error}</div>
        <button type="button" className="btn btn-secondary" onClick={() => navigate('/portals/dashboard')}>
          Back to Admin Dashboard
        </button>
      </div>
    );
  }

  // Detect if this test was proctored
  const hasProctoring = isSuperAdmin && testResult?.proctoring &&
    (testResult.proctoring.snapshots?.length > 0 ||
     testResult.proctoring.violations?.length > 0 ||
     testResult.proctoring.recordingUrl ||
     testResult.proctoring.faceVerified !== null ||
     testResult.proctoring.autoSubmitted === true);

  return (
    <div>
      {/* Proctoring toggle button — SUPERADMIN ONLY */}
      {hasProctoring && (
        <div style={{ padding: '12px 16px', background: '#1e293b' }}>
          <button
            type="button"
            onClick={() => setShowProctoringPanel(!showProctoringPanel)}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: showProctoringPanel ? '#4338ca' : '#fff',
              color: showProctoringPanel ? '#fff' : '#1e293b',
              fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer'
            }}
          >
            <i className="fas fa-shield-alt" style={{ marginRight: '6px' }} />
            {showProctoringPanel ? 'Hide' : 'View'} Proctoring Data
            {testResult.proctoring?.autoSubmitted && (
              <span style={{ marginLeft: '8px', color: showProctoringPanel ? '#fbbf24' : '#dc2626' }}>
                ⚠ Auto-submitted
              </span>
            )}
          </button>
          <span style={{ marginLeft: '12px', color: '#94a3b8', fontSize: '0.75rem' }}>
            <i className="fas fa-lock" /> Super Admin only
          </span>
        </div>
      )}

      {/* If regular admin views a proctored test, show a notice instead of the data */}
      {!isSuperAdmin && testResult?.proctoring && (
        (testResult.proctoring.snapshots?.length > 0 ||
         testResult.proctoring.violations?.length > 0 ||
         testResult.proctoring.recordingUrl) && (
          <div style={{
            padding: '10px 16px', background: '#fef3c7', color: '#92400e',
            fontSize: '0.82rem', borderBottom: '1px solid #f59e0b'
          }}>
            <i className="fas fa-lock" style={{ marginRight: '6px' }} />
            This test was proctored. Proctoring data (snapshots, recordings, violation log) is restricted to Super Admins.
          </div>
        )
      )}

      {showProctoringPanel && hasProctoring && (
        <div style={{ padding: '16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <ProctoringReviewPanel testResult={testResult} onUpdate={fetchReview} />
        </div>
      )}

      <TestReviewExamView
        testResult={testResult}
        onBack={() => navigate('/portals/dashboard')}
        backLabel="Back to Admin Dashboard"
        titlePrefix="Student Test Review"
        runtimeMode={true}
      />
    </div>
  );
};

export default AdminTestReviewPage;
