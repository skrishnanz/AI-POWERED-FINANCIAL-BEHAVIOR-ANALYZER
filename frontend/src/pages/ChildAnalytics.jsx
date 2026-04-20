import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale,
  BarElement, Title, Tooltip, Legend,
  PointElement, LineElement, Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale,
  BarElement, Title, Tooltip, Legend,
  PointElement, LineElement, Filler
);

const COLORS = [
  '#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6', '#ec4899'
];

const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`;

const ChildAnalytics = () => {
  const [analytics, setAnalytics] = useState({ childStats: [], categoryMap: {}, monthlyTotals: [] });
  const [incomes, setIncomes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inflation, setInflation] = useState(6);
  const [years, setYears] = useState(5);
  const userId = localStorage.getItem('userId');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [anRes, incRes] = await Promise.all([
        api.get(`/analytics/${userId}`),
        api.get(`/income/${userId}`)
      ]);
      setAnalytics(anRes.data || { childStats: [], categoryMap: {}, monthlyTotals: [] });
      setIncomes(incRes.data || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📊</div>
        <div>Loading analytics…</div>
      </div>
    );
  }

  const { childStats = [], categoryMap = {}, monthlyTotals = [] } = analytics;

  /* ── Bar chart: child spending ── */
  const barData = {
    labels: childStats.map(c => c.name),
    datasets: [
      {
        label: 'Tracked Education Spend',
        data: childStats.map(c => c.trackedEduSpend),
        backgroundColor: COLORS,
        borderRadius: 6,
        borderSkipped: false,
      },
      {
        label: 'Annual Profile Cost',
        data: childStats.map(c => c.profileAnnualCost),
        backgroundColor: childStats.map(c => COLORS[childStats.indexOf(c)].replace(')', ',0.35)').replace('rgb', 'rgba')),
        borderRadius: 6,
        borderSkipped: false,
        borderColor: COLORS,
        borderWidth: 2,
        type: 'bar',
      }
    ]
  };

  const barOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      title: { display: false }
    },
    scales: {
      y: { beginAtZero: true, ticks: { callback: v => `Rs. ${v.toLocaleString()}` } }
    }
  };

  /* ── Line chart: monthly expense trend ── */
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const lineData = {
    labels: monthlyTotals.map(m => {
      const [y, mo] = m.key.split('-');
      return `${MONTH_NAMES[Number(mo)]} ${y}`;
    }),
    datasets: [{
      label: 'Monthly Spending',
      data: monthlyTotals.map(m => m.amount),
      fill: true,
      borderColor: '#4f46e5',
      backgroundColor: 'rgba(79,70,229,0.08)',
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: '#4f46e5'
    }]
  };

  /* ── Education cost prediction ── */
  const inflRate = inflation / 100;
  const predCards = childStats.map(child => {
    const base = child.profileAnnualCost || child.trackedEduSpend;
    const future = base * Math.pow(1 + inflRate, years);
    return { ...child, base, future };
  });

  const totalIncome = incomes.reduce((a, c) => a + c.amount, 0);
  const totalEduSpend = childStats.reduce((a, c) => a + c.trackedEduSpend, 0);
  const eduPct = totalIncome > 0 ? ((totalEduSpend / totalIncome) * 100).toFixed(1) : 0;

  return (
    <div>
      {/* ── Page Header ── */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">📊 Child Education Analytics</h1>
          <p className="page-subtitle">Spending insights and future cost predictions</p>
        </div>
        <div className="summary-card edu-card" style={{ padding: '1rem 1.5rem', margin: 0, minWidth: '200px', textAlign: 'right' }}>
          <div className="card-title">Education Spending</div>
          <div className="card-value" style={{ color: 'var(--primary)' }}>{fmt(totalEduSpend)}</div>
          <div className="card-meta">{eduPct}% of income</div>
        </div>
      </div>

      {/* ── Child Stats Cards ── */}
      {childStats.length === 0 ? (
        <div className="chart-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>👶</div>
          <div style={{ color: 'var(--text-muted)' }}>
            No children found. Add a Son or Daughter in Family Members to see analytics.
          </div>
        </div>
      ) : (
        <>
          {/* Child Summary Cards */}
          <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
            {childStats.map((child, idx) => (
              <div key={child._id} className="summary-card" style={{ '--c1': COLORS[idx % COLORS.length], '--c2': COLORS[(idx + 1) % COLORS.length] }}>
                <div className="card-icon" style={{ background: `${COLORS[idx % COLORS.length]}20` }}>
                  {child.relation === 'Son' ? '👦' : '👧'}
                </div>
                <div className="card-title">{child.name}</div>
                <div className="card-value" style={{ color: COLORS[idx % COLORS.length], fontSize: '1.4rem' }}>
                  {fmt(child.trackedEduSpend)}
                </div>
                <div className="card-meta">
                  {child.educationLevel || 'N/A'} · {child.schoolOrCollege || 'N/A'}
                </div>
                <div style={{ marginTop: '8px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Profile annual cost: {fmt(child.profileAnnualCost)}
                </div>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="charts-grid">
            <div className="chart-card">
              <div className="chart-header">📊 Child Spending Comparison</div>
              <div style={{ height: '280px' }}>
                <Bar data={barData} options={barOpts} />
              </div>
            </div>
            <div className="chart-card">
              <div className="chart-header">📈 Monthly Expense Trend</div>
              {monthlyTotals.length > 0 ? (
                <div style={{ height: '280px' }}>
                  <Line data={lineData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'top' } } }} />
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">📉</div>
                  <div className="empty-state-text">No monthly data yet.</div>
                </div>
              )}
            </div>
          </div>

          {/* Education Cost Prediction */}
          <div className="chart-card" style={{ marginBottom: '1.5rem' }}>
            <div className="chart-header">🔮 Education Cost Prediction</div>
            <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div className="input-group" style={{ margin: 0, minWidth: '180px' }}>
                <label>Inflation Rate (%)</label>
                <input
                  type="number" min="1" max="20"
                  value={inflation}
                  onChange={e => setInflation(Number(e.target.value))}
                />
              </div>
              <div className="input-group" style={{ margin: 0, minWidth: '180px' }}>
                <label>Years into Future</label>
                <input
                  type="number" min="1" max="20"
                  value={years}
                  onChange={e => setYears(Number(e.target.value))}
                />
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', paddingBottom: '4px' }}>
                Formula: FV = PV × (1 + r)<sup>n</sup>
              </div>
            </div>
            <div className="dashboard-grid" style={{ marginBottom: 0 }}>
              {predCards.map((child, idx) => (
                <div key={child._id} className="action-card" style={{ borderLeft: `4px solid ${COLORS[idx % COLORS.length]}` }}>
                  <div style={{ fontWeight: '700', marginBottom: '0.75rem', fontSize: '1rem' }}>
                    {child.relation === 'Son' ? '👦' : '👧'} {child.name}
                  </div>
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    {[
                      ['Today\'s Annual Cost', fmt(child.base)],
                      [`After ${years} yrs @ ${inflation}%`, fmt(Math.round(child.future))],
                      ['Extra Cost', fmt(Math.round(child.future - child.base))],
                    ].map(([label, val]) => (
                      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.87rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                        <span style={{ fontWeight: '700', color: label.includes('After') ? 'var(--danger)' : 'var(--text-main)' }}>{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Fee Table */}
          <div className="table-card">
            <div className="table-card-header">
              <span className="table-card-title">📋 Education Fee Breakdown</span>
              <span className="record-count">{childStats.length} children</span>
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Child</th>
                    <th>Education</th>
                    <th>School / College</th>
                    <th>School Fees</th>
                    <th>Tuition</th>
                    <th>Transport</th>
                    <th>Other</th>
                    <th>Annual Total</th>
                    <th>Tracked Spend</th>
                  </tr>
                </thead>
                <tbody>
                  {childStats.map((child, idx) => (
                    <tr key={child._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{
                            width: '32px', height: '32px', borderRadius: '50%',
                            background: `${COLORS[idx % COLORS.length]}20`,
                            color: COLORS[idx % COLORS.length],
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: '700', fontSize: '0.8rem', flexShrink: 0
                          }}>
                            {child.name.charAt(0)}
                          </div>
                          <span className="td-bold">{child.name}</span>
                        </div>
                      </td>
                      <td><span className="badge info">{child.educationLevel || '—'}</span></td>
                      <td className="td-muted">{child.schoolOrCollege || '—'}</td>
                      <td>{fmt(child.schoolFees)}</td>
                      <td>{fmt(child.tuitionFees)}</td>
                      <td>{fmt(child.transportFees)}</td>
                      <td>{fmt(child.otherExpenses)}</td>
                      <td className="td-primary">{fmt(child.profileAnnualCost)}</td>
                      <td className="td-danger">{fmt(child.trackedEduSpend)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ChildAnalytics;
