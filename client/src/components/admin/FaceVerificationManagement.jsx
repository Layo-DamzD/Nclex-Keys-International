/**
 * FaceVerificationManagement — superadmin panel for managing student face descriptors.
 *
 * Features:
 *   - View enrollment stats (total students, enrolled, not enrolled, %)
 *   - Reset ALL student face descriptors (forces re-enrollment on next login/test)
 *   - Search for individual students + view/clear their face descriptor
 *
 * Only superadmin can access this page (enforced by AdminDashboard routing).
 */

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function FaceVerificationManagement() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.get('/api/admin/face-descriptor/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Reset ALL student face descriptors
  const handleResetAll = async () => {
    setActionLoading(true);
    setActionMessage('');
    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.post('/api/admin/face-descriptor/reset-all', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActionMessage(`✓ ${response.data.message}`);
      setConfirmResetAll(false);
      fetchStats(); // refresh stats
    } catch (err) {
      setActionMessage(`✗ ${err?.response?.data?.message || 'Failed to reset'}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Search students by name/email
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setActionLoading(true);
    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.get(`/api/admin/students?search=${encodeURIComponent(searchQuery)}&limit=20`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSearchResults(response.data.students || response.data || []);
    } catch (err) {
      setActionMessage(`✗ Search failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // View individual student's face descriptor status
  const handleViewStudent = async (studentId) => {
    setActionLoading(true);
    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.get(`/api/admin/face-descriptor/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedStudent(response.data);
    } catch (err) {
      setActionMessage(`✗ Failed to load student: ${err?.response?.data?.message || err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Clear individual student's face descriptor
  const handleClearStudent = async (studentId) => {
    if (!window.confirm('Clear this student\'s face descriptor? They will need to re-enroll on next login.')) return;
    setActionLoading(true);
    try {
      const token = sessionStorage.getItem('adminToken');
      await axios.delete(`/api/admin/face-descriptor/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActionMessage('✓ Student face descriptor cleared');
      setSelectedStudent(null);
      fetchStats();
    } catch (err) {
      setActionMessage(`✗ Failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading face verification stats…</div>;
  }

  return (
    <div style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e293b', marginBottom: '6px' }}>
        <i className="fas fa-shield-alt me-2" style={{ color: '#4338ca' }} />
        Face Verification Management
      </h1>
      <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '24px' }}>
        Manage student face descriptors used for new-device login verification and proctored tests.
      </p>

      {error && (
        <div style={{
          padding: '12px', background: '#fee2e2', color: '#991b1b',
          borderRadius: '8px', marginBottom: '16px', fontSize: '0.85rem'
        }}>
          {error}
        </div>
      )}

      {actionMessage && (
        <div style={{
          padding: '12px', background: actionMessage.startsWith('✓') ? '#dcfce7' : '#fee2e2',
          color: actionMessage.startsWith('✓') ? '#166534' : '#991b1b',
          borderRadius: '8px', marginBottom: '16px', fontSize: '0.85rem'
        }}>
          {actionMessage}
        </div>
      )}

      {/* ── Stats Cards ── */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          <StatCard label="Total Students" value={stats.totalStudents} icon="users" color="#4338ca" />
          <StatCard label="Enrolled" value={stats.enrolledStudents} icon="check-circle" color="#16a34a" />
          <StatCard label="Not Enrolled" value={stats.notEnrolled} icon="times-circle" color="#dc2626" />
          <StatCard label="Enrollment Rate" value={`${stats.enrollmentRate}%`} icon="chart-line" color="#d97706" />
        </div>
      )}

      {/* ── Reset All ── */}
      <div style={{
        background: '#fff', borderRadius: '12px', padding: '20px',
        border: '1px solid #e2e8f0', marginBottom: '24px'
      }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>
          <i className="fas fa-exclamation-triangle me-2" style={{ color: '#dc2626' }} />
          Reset All Student Faces
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.82rem', marginBottom: '12px' }}>
          Clears face descriptors for ALL enrolled students. They will need to re-enroll their face
          on their next login from a new device or next proctored test. Use this if you suspect
          compromised face data or want to force fresh enrollment.
        </p>

        {!confirmResetAll ? (
          <button
            onClick={() => setConfirmResetAll(true)}
            disabled={actionLoading || stats?.enrolledStudents === 0}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: (actionLoading || stats?.enrolledStudents === 0) ? '#cbd5e1' : '#dc2626',
              color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer'
            }}
          >
            Reset All Student Faces
          </button>
        ) : (
          <div style={{
            background: '#fef3c7', border: '1px solid #f59e0b',
            borderRadius: '8px', padding: '12px'
          }}>
            <p style={{ color: '#92400e', fontWeight: 700, marginBottom: '10px', fontSize: '0.85rem' }}>
              Are you sure? This will clear {stats?.enrolledStudents || 0} student face descriptors.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setConfirmResetAll(false)}
                disabled={actionLoading}
                style={{
                  padding: '6px 14px', borderRadius: '6px', border: '1px solid #cbd5e1',
                  background: '#fff', color: '#475569', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleResetAll}
                disabled={actionLoading}
                style={{
                  padding: '6px 14px', borderRadius: '6px', border: 'none',
                  background: '#dc2626', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer'
                }}
              >
                {actionLoading ? 'Resetting…' : 'Yes, Reset All'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Search Individual Students ── */}
      <div style={{
        background: '#fff', borderRadius: '12px', padding: '20px',
        border: '1px solid #e2e8f0'
      }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1e293b', marginBottom: '12px' }}>
          <i className="fas fa-search me-2" style={{ color: '#4338ca' }} />
          Search Students
        </h2>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search by name or email…"
            style={{
              flex: 1, padding: '8px 12px', borderRadius: '8px',
              border: '1px solid #cbd5e1', fontSize: '0.85rem'
            }}
          />
          <button
            onClick={handleSearch}
            disabled={actionLoading}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: '#4338ca', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer'
            }}
          >
            Search
          </button>
        </div>

        {/* Search results */}
        {searchResults.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {searchResults.map(student => (
              <div key={student._id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 12px', background: '#f8fafc', borderRadius: '8px',
                border: '1px solid #e2e8f0'
              }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.85rem' }}>
                    {student.name}
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.75rem' }}>
                    {student.email}
                  </div>
                </div>
                <button
                  onClick={() => handleViewStudent(student._id)}
                  style={{
                    padding: '4px 10px', borderRadius: '6px', border: 'none',
                    background: '#eef2ff', color: '#4338ca', fontWeight: 700,
                    fontSize: '0.75rem', cursor: 'pointer'
                  }}
                >
                  View Face
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Selected student detail */}
        {selectedStudent && (
          <div style={{
            marginTop: '16px', padding: '16px', background: '#eef2ff',
            borderRadius: '8px', border: '1px solid #c7d2fe'
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1e293b', marginBottom: '6px' }}>
              {selectedStudent.name}
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.8rem', marginBottom: '8px' }}>
              {selectedStudent.email}
            </p>
            <div style={{ display: 'flex', gap: '16px', fontSize: '0.82rem', marginBottom: '12px' }}>
              <div>
                <strong>Enrolled:</strong>{' '}
                <span style={{ color: selectedStudent.hasDescriptor ? '#16a34a' : '#dc2626' }}>
                  {selectedStudent.hasDescriptor ? '✓ Yes' : '✗ No'}
                </span>
              </div>
              {selectedStudent.enrolledAt && (
                <div>
                  <strong>Enrolled At:</strong> {new Date(selectedStudent.enrolledAt).toLocaleString()}
                </div>
              )}
            </div>
            {selectedStudent.hasDescriptor && (
              <button
                onClick={() => handleClearStudent(selectedStudent._id || selectedStudent.id)}
                disabled={actionLoading}
                style={{
                  padding: '6px 14px', borderRadius: '6px', border: 'none',
                  background: '#dc2626', color: '#fff', fontWeight: 700,
                  fontSize: '0.8rem', cursor: 'pointer'
                }}
              >
                Clear Face Descriptor
              </button>
            )}
            <button
              onClick={() => setSelectedStudent(null)}
              style={{
                marginLeft: '8px', padding: '6px 14px', borderRadius: '6px',
                border: '1px solid #cbd5e1', background: '#fff', color: '#475569',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div style={{
      background: '#fff', borderRadius: '12px', padding: '16px',
      border: '1px solid #e2e8f0'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        <i className={`fas fa-${icon}`} style={{ color }} />
        <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: '1.5rem', fontWeight: 800, color }}>
        {value}
      </div>
    </div>
  );
}
