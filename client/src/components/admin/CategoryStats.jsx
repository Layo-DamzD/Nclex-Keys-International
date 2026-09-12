import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend, ArcElement);

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1', '#f97316', '#06b6d4', '#84cc16', '#a855f7'];

const CategoryStats = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState([]);

  useEffect(() => {
    fetchClientNeedsStats();
  }, []);

  const fetchClientNeedsStats = async () => {
    try {
      const token = sessionStorage.getItem('adminToken');
      // Endpoint returns { stats: [{ _id, totalQuestions, totalUsage, successRate }, ...] }
      const response = await axios.get('/api/admin/analytics/client-needs-stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const list = Array.isArray(response.data?.stats) ? response.data.stats : [];
      setStats(list);
    } catch (err) {
      setError('Failed to load client needs statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Summary totals computed from the stats array
  const totals = useMemo(() => {
    let totalQuestions = 0, totalUsage = 0, totalCorrect = 0, activeCategories = 0;
    stats.forEach(s => {
      totalQuestions += s.totalQuestions || 0;
      totalUsage += s.totalUsage || 0;
      totalCorrect += Math.round((s.successRate || 0) * (s.totalUsage || 0) / 100);
      if ((s.totalQuestions || 0) > 0) activeCategories += 1;
    });
    return {
      totalQuestions,
      totalUsage,
      overallSuccessRate: totalUsage > 0 ? Math.round((totalCorrect / totalUsage) * 100) : 0,
      clientNeedCount: activeCategories
    };
  }, [stats]);

  // Pie: question distribution across client needs that actually have questions
  const withQuestions = useMemo(() => stats.filter(s => (s.totalQuestions || 0) > 0), [stats]);
  const pieChartData = {
    labels: withQuestions.map(s => s._id),
    datasets: [{
      data: withQuestions.map(s => s.totalQuestions),
      backgroundColor: PIE_COLORS,
      borderWidth: 0
    }]
  };

  // Bar: success rate per client need that has been attempted
  const withUsage = useMemo(() => stats.filter(s => (s.totalUsage || 0) > 0), [stats]);
  const barChartData = {
    labels: withUsage.map(s => s._id),
    datasets: [{
      label: 'Success Rate (%)',
      data: withUsage.map(s => s.successRate),
      backgroundColor: withUsage.map(s =>
        s.successRate >= 70 ? '#10b981' :
        s.successRate >= 50 ? '#f59e0b' : '#ef4444'
      ),
      borderWidth: 0
    }]
  };

  if (loading) return <div>Loading client needs statistics...</div>;
  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <div className="category-stats">
      <div className="header">
        <h1>Client Needs Statistics</h1>
        <p style={{ color: '#64748b' }}>Detailed breakdown by NCLEX Client Need</p>
      </div>

      {/* Summary bar */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '20px',
        marginBottom: '30px',
        padding: '20px',
        background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
        borderRadius: '12px',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#6366f1' }}>{totals.totalQuestions}</div>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>Total Questions</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#0891b2' }}>{totals.clientNeedCount}</div>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
            Client Needs In Use
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#92400e' }}>{totals.totalUsage}</div>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>Total Uses</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#065f46' }}>{totals.overallSuccessRate}%</div>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>Overall Success Rate</div>
        </div>
      </div>

      {/* Pie chart: question distribution + Bar chart: success rate */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '25px', marginBottom: '30px' }}>
        <div className="form-card" style={{ padding: '20px' }}>
          <h3 style={{ marginTop: 0, textAlign: 'center' }}>Questions per Client Need</h3>
          <div style={{ height: '320px', position: 'relative' }}>
            {withQuestions.length > 0 ? (
              <Pie data={pieChartData} options={{ maintainAspectRatio: false }} />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#64748b' }}>No questions yet</div>
            )}
          </div>
        </div>
        <div className="form-card" style={{ padding: '20px' }}>
          <h3 style={{ marginTop: 0, textAlign: 'center' }}>Success Rate per Client Need</h3>
          <div style={{ height: '320px', position: 'relative' }}>
            {withUsage.length > 0 ? (
              <Bar
                data={barChartData}
                options={{
                  maintainAspectRatio: false,
                  indexAxis: 'y',
                  scales: { x: { beginAtZero: true, max: 100 } },
                  plugins: { legend: { display: false } }
                }}
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#64748b' }}>No attempts recorded yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Detailed per-category cards */}
      {stats.map(stat => {
        const empty = (stat.totalQuestions || 0) === 0;
        return (
          <div key={stat._id} className="form-card" style={{ marginBottom: '25px', opacity: empty ? 0.55 : 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>{stat._id}</h2>
              {empty && <span style={{ fontSize: '13px', color: '#64748b' }}>No questions yet</span>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '25px', marginBottom: '30px' }}>
              <div style={{ textAlign: 'center', padding: '20px', background: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)', borderRadius: '12px' }}>
                <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--nclex-blue)' }}>{stat.totalQuestions}</div>
                <div style={{ fontSize: '14px', color: '#64748b', marginTop: '8px' }}>Questions</div>
              </div>
              <div style={{ textAlign: 'center', padding: '20px', background: 'linear-gradient(135deg, #fef3c7, #fde68a)', borderRadius: '12px' }}>
                <div style={{ fontSize: '32px', fontWeight: 800, color: '#92400e' }}>{stat.totalUsage}</div>
                <div style={{ fontSize: '14px', color: '#64748b', marginTop: '8px' }}>Times Used</div>
              </div>
              <div style={{ textAlign: 'center', padding: '20px', background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)', borderRadius: '12px' }}>
                <div style={{ fontSize: '32px', fontWeight: 800, color: '#065f46' }}>{stat.successRate}%</div>
                <div style={{ fontSize: '14px', color: '#64748b', marginTop: '8px' }}>Success Rate</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CategoryStats;
