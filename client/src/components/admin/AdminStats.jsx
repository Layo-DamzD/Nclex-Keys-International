import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AdminStats = ({ onSectionChange }) => {
  const [stats, setStats] = useState({
    totalQuestions: 0,
    totalStudents: 0,
    totalUsage: 0,
    successRate: 0,
    reviewedQuestions: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = sessionStorage.getItem('adminToken');
        const response = await axios.get('/api/admin/stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(response.data);
      } catch (error) {
        console.error('Error fetching admin stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const statCards = [
    { title: 'Total Students', value: stats.totalStudents, color: 'success' },
    { title: 'Total Usage', value: stats.totalUsage, color: 'warning' },
    { title: 'Success Rate', value: `${stats.successRate}%`, color: 'danger' }
  ];

  if (loading) return <div>Loading stats...</div>;

  // Renders one program card (RN or PN) with the same sub-stat layout.
  // `program` = { label, total, reviewed, clientNeeds, caseStudies, uncategorized, color, icon }
  const renderProgramCard = (p) => (
    <div className={`stat-card border-top-${p.color}`} style={{ textAlign: 'center' }}>
      <h3>{p.label}</h3>
      <div className="stat-number">{p.total}</div>
      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <span><i className="fas fa-clipboard-list" style={{ marginRight: '4px', color: '#0891b2' }}></i>{p.clientNeeds} Client Needs</span>
        {p.caseStudies > 0 && (
          <span><i className="fas fa-layer-group" style={{ marginRight: '4px', color: '#7c3aed' }}></i>{p.caseStudies} Case Studies</span>
        )}
        {p.reviewed > 0 && (
          <span><i className="fas fa-check-double" style={{ marginRight: '4px', color: '#16a34a' }}></i>{p.reviewed} Reviewed</span>
        )}
        {p.uncategorized > 0 && (
          <span
            onClick={() => {
              if (onSectionChange) {
                onSectionChange('questions');
                setTimeout(() => {
                  window.history.pushState({}, '', '/portals/dashboard?section=questions&uncategorized=true');
                  window.dispatchEvent(new Event('popstate'));
                }, 100);
              }
            }}
            style={{ cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: '2px' }}
            title="Click to view uncategorized questions"
          >
            <i className="fas fa-exclamation-triangle" style={{ marginRight: '4px', color: '#f59e0b' }}></i>{p.uncategorized} Uncategorized
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="stats-grid">
      {renderProgramCard({
        label: 'NCLEX-RN Questions',
        total: stats.rnTotalQuestions ?? 0,
        reviewed: stats.rnReviewedQuestions ?? 0,
        clientNeeds: stats.rnClientNeedQuestions ?? 0,
        caseStudies: stats.rnCaseStudyQuestions ?? 0,
        uncategorized: stats.rnUncategorized ?? 0,
        color: 'primary',
      })}
      {renderProgramCard({
        label: 'NCLEX-PN Questions',
        total: stats.pnTotalQuestions ?? 0,
        reviewed: stats.pnReviewedQuestions ?? 0,
        clientNeeds: stats.pnClientNeedQuestions ?? 0,
        caseStudies: stats.pnCaseStudyQuestions ?? 0,
        uncategorized: stats.pnUncategorized ?? 0,
        color: 'success',
      })}
      {statCards.map((stat, idx) => (
        <div key={idx} className={`stat-card border-top-${stat.color}`}>
          <h3>{stat.title}</h3>
          <div className="stat-number">{stat.value}</div>
        </div>
      ))}
    </div>
  );
};

export default AdminStats;
