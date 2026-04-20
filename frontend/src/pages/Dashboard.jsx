import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  PieChart, Pie, Cell,
  ResponsiveContainer, Tooltip, Legend,
  XAxis, YAxis, CartesianGrid, AreaChart, Area
} from 'recharts';

/* ─── helpers ──────────────────────────────────────────── */
const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const pct = (n) => Number(n || 0).toFixed(1) + '%';
const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6', '#ec4899'];

const now = new Date();
const CY  = now.getFullYear();
const CM  = now.getMonth();

/* Date filter presets */
const DATE_PRESETS = [
  { key: 'last7',   label: 'Last 7 Days'  },
  { key: 'last10',  label: 'Last 10 Days' },
  { key: 'last30',  label: 'Last 30 Days' },
  { key: 'monthly', label: 'This Month'   },
  { key: 'yearly',  label: 'This Year'    },
  { key: 'alltime', label: 'All Time'     },
  { key: 'custom',  label: 'Custom'       },
];

const getPresetRange = (key) => {
  const d = new Date();
  switch (key) {
    case 'last7':   return { from: new Date(d - 7  * 86400000), to: d };
    case 'last10':  return { from: new Date(d - 10 * 86400000), to: d };
    case 'last30':  return { from: new Date(d - 30 * 86400000), to: d };
    case 'monthly': return { from: new Date(d.getFullYear(), d.getMonth(), 1), to: d };
    case 'yearly':  return { from: new Date(d.getFullYear(), 0, 1), to: d };
    default:        return { from: new Date('2000-01-01'), to: d };
  }
};

const filterByDate = (arr, from, to) =>
  arr.filter(item => { const d = new Date(item.date); return d >= from && d <= to; });

/* ─── Sub-components ──────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="db-skeleton-card">
    <div className="db-sk-line w60" />
    <div className="db-sk-line w40 tall" />
    <div className="db-sk-line w80 short" />
  </div>
);

const Toast = ({ toasts, removeToast }) => (
  <div className="db-toast-container">
    {toasts.map(t => (
      <div key={t.id} className={`db-toast db-toast-${t.type}`}>
        <span>{t.msg}</span>
        <button onClick={() => removeToast(t.id)}>×</button>
      </div>
    ))}
  </div>
);

const MetricCard = ({ icon, label, value, sub, accent, badge, onClick }) => (
  <div
    className={`db-metric-card db-accent-${accent || 'indigo'}`}
    onClick={onClick}
    style={onClick ? { cursor: 'pointer' } : {}}
  >
    <div className="db-mc-top">
      <span className="db-mc-icon">{icon}</span>
      {badge && <span className={`db-badge db-badge-${badge.color}`}>{badge.text}</span>}
    </div>
    <div className="db-mc-label">{label}</div>
    <div className="db-mc-value">{value}</div>
    {sub && <div className="db-mc-sub">{sub}</div>}
  </div>
);

const SectionHeader = ({ icon, title, subtitle }) => (
  <div className="db-section-header">
    <span className="db-sh-icon">{icon}</span>
    <div>
      <h2 className="db-sh-title">{title}</h2>
      {subtitle && <p className="db-sh-sub">{subtitle}</p>}
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="db-chart-tooltip">
      <p className="db-ct-label">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {fmt(p.value)}</p>
      ))}
    </div>
  );
};

const ProgressBar = ({ value, max, color }) => {
  const pctVal = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="db-progress-track">
      <div className="db-progress-fill" style={{ width: `${pctVal}%`, background: color || 'var(--db-indigo)' }} />
    </div>
  );
};

/* ════════════════════════════════════════════════════════
   MAIN DASHBOARD
════════════════════════════════════════════════════════ */
const Dashboard = () => {
  const navigate = useNavigate();
  const userId   = localStorage.getItem('userId');
  const userName = localStorage.getItem('userName') || 'User';

  const [data,    setData]    = useState({ incomes: [], expenses: [], loans: [], assets: [], goals: [], insurances: [], aiData: null });
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [toasts,  setToasts]  = useState([]);
  const toastId = useRef(0);

  /* Date filter */
  const [activePreset, setActivePreset] = useState('monthly');
  const [customFrom,   setCustomFrom]   = useState('');
  const [customTo,     setCustomTo]     = useState('');

  /* Toast helpers */
  const addToast = useCallback((msg, type = 'info') => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);
  const removeToast = (id) => setToasts(t => t.filter(x => x.id !== id));

  /* Data fetch */
  const refetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [iRes, eRes, lRes, aRes, gRes, insRes] = await Promise.all([
        api.get(`/income/${userId}`),
        api.get(`/expense/${userId}`),
        api.get(`/loan/${userId}`),
        api.get(`/asset/${userId}`).catch(() => ({ data: [] })),
        api.get(`/goal/${userId}`).catch(() => ({ data: [] })),
        api.get(`/insurance/${userId}`).catch(() => ({ data: [] })),
      ]);
      const fetchedData = {
        incomes:    iRes.data   || [],
        expenses:   eRes.data   || [],
        loans:      lRes.data   || [],
        assets:     aRes.data   || [],
        goals:      gRes.data   || [],
        insurances: insRes.data || [],
      };
      setData(prev => ({ ...prev, ...fetchedData }));
      addToast('Dashboard updated ✓', 'success');

      /* AI — fire & forget; never blocks dashboard */
      api.post('/ai/advisor', fetchedData)
        .then(res => {
          if (res.data && res.data.success) {
            setData(prev => ({ ...prev, aiData: res.data.data }));
          } else {
            setData(prev => ({ ...prev, aiData: res.data }));
          }
        })
        .catch(() => {});
    } catch {
      setError('Could not load dashboard. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [userId, addToast]);

  useEffect(() => { refetchDashboard(); }, [refetchDashboard]);

  /* ── Skeleton ── */
  if (loading) return (
    <div className="db-wrapper">
      <div className="db-hero db-hero-skeleton">
        <div className="db-sk-line w50 big" />
        <div className="db-sk-line w30" />
      </div>
      <div className="db-grid-4">
        {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
      </div>
    </div>
  );

  /* ── Error ── */
  if (error) return (
    <div className="db-wrapper">
      <div className="db-error-box">
        <div className="db-error-icon">⚠️</div>
        <h3>Something went wrong</h3>
        <p>{error}</p>
        <button className="db-btn-primary" onClick={refetchDashboard}>Retry</button>
      </div>
    </div>
  );

  /* ════════════════════
     DATE FILTER RANGE
  ════════════════════ */
  const filterRange = activePreset === 'custom' && customFrom && customTo
    ? { from: new Date(customFrom), to: new Date(customTo + 'T23:59:59') }
    : getPresetRange(activePreset);

  const filteredIncomes  = filterByDate(data.incomes,  filterRange.from, filterRange.to);
  const filteredExpenses = filterByDate(data.expenses, filterRange.from, filterRange.to);

  /* ════════════════════
     CALCULATIONS
  ════════════════════ */
  const totalIncome         = filteredIncomes.reduce((a, c)  => a + (c.amount || 0), 0);
  const baseExpense         = filteredExpenses.reduce((a, c) => a + (c.amount || 0), 0);
  const totalEMI            = data.loans.reduce((a, l) => a + (l.emi || 0), 0);
  const totalInsMonthly     = data.insurances.reduce((a, i) => a + ((i.premium || 0) / 12), 0);
  const totalExpense        = baseExpense + totalEMI + totalInsMonthly;
  const netSavings          = totalIncome - totalExpense;
  const savingsRatio        = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;
  const burnRate            = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0;
  const emiRatio            = totalIncome > 0 ? (totalEMI / totalIncome) * 100 : 0;

  const loanLiability = data.loans.reduce((a, c) => a + (c.remaining || c.remaining_amount || 0), 0);
  const assetValue    = data.assets.reduce((a, c) => a + (c.current_value || c.currentValue || 0), 0);
  const netWorth      = assetValue - loanLiability;

  /* Liquidity */
  const illiquidTypes  = ['Land', 'House', 'Vehicle', 'Real Estate'];
  const liquidAssets   = data.assets
    .filter(a => !illiquidTypes.includes(a.type || a.assetType))
    .reduce((a, c) => a + (c.current_value || c.currentValue || 0), 0);
  const monthlyBurn    = totalExpense || 1;
  const liquidMonths   = liquidAssets / monthlyBurn;
  const liqStatus      = liquidMonths < 3
    ? { label: 'Critical', color: '#ef4444', bg: '#fef2f2', border: '#fecaca', emoji: '🔴' }
    : liquidMonths < 6
    ? { label: 'Moderate', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', emoji: '🟡' }
    : { label: 'Safe',     color: '#10b981', bg: '#f0fdf4', border: '#a7f3d0', emoji: '🟢' };

  /* Investment */
  const investable = netSavings > 0 ? netSavings * 0.3 : 0;
  let invPlan, invBreakdown;
  if (netSavings > 20000) {
    invPlan = 'Diversify (MF + Stocks + FD)';
    invBreakdown = [
      { label: 'Low Risk (FD / PPF)',  pct: 20, amount: investable * 0.2, color: '#10b981' },
      { label: 'Medium (SIP / MF)',    pct: 50, amount: investable * 0.5, color: '#6366f1' },
      { label: 'High Risk (Stocks)',   pct: 30, amount: investable * 0.3, color: '#f59e0b' },
    ];
  } else if (netSavings >= 5000) {
    invPlan = 'Start SIP & Build FD Safety Net';
    invBreakdown = [
      { label: 'Low Risk (FD / PPF)',  pct: 40, amount: investable * 0.4, color: '#10b981' },
      { label: 'Medium (SIP / MF)',    pct: 60, amount: investable * 0.6, color: '#6366f1' },
      { label: 'High Risk (Stocks)',   pct: 0,  amount: 0,               color: '#f59e0b' },
    ];
  } else {
    invPlan = 'Build emergency savings first';
    invBreakdown = [
      { label: 'Low Risk (FD / PPF)',  pct: 100, amount: investable, color: '#10b981' },
      { label: 'Medium (SIP / MF)',    pct: 0,   amount: 0,          color: '#6366f1' },
      { label: 'High Risk (Stocks)',   pct: 0,   amount: 0,          color: '#f59e0b' },
    ];
  }

  /* Goals */
  const savedAmount  = data.goals.reduce((a, c) => a + (c.saved_amount || c.currentAmount || 0), 0);
  const targetAmount = data.goals.reduce((a, c) => a + (c.target_amount || c.targetAmount || 0), 0);
  const goalProgress = targetAmount > 0 ? Math.min(100, (savedAmount / targetAmount) * 100) : 0;

  /* Health score */
  const aiScore       = data.aiData?.score ?? null;
  const computedScore = Math.min(100, Math.max(0, Math.round(
    (savingsRatio > 0 ? 30 : 0) +
    (burnRate < 80 ? 20 : burnRate < 100 ? 10 : 0) +
    (loanLiability === 0 ? 20 : totalEMI / (totalIncome || 1) < 0.4 ? 10 : 0) +
    (liquidMonths > 6 ? 20 : liquidMonths > 3 ? 10 : 0) +
    (data.goals.length > 0 ? 10 : 0)
  )));
  const healthScore = aiScore ?? computedScore;
  const scoreColor  = healthScore >= 70 ? '#10b981' : healthScore >= 40 ? '#f59e0b' : '#ef4444';

  /* 12-month trend chart (all-time data) */
  const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const monthlyKeys = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(CY, CM - i, 1);
    monthlyKeys.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: `${MONTH_NAMES[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` });
  }
  const incMap = {}, expMap = {};
  monthlyKeys.forEach(({ key }) => { incMap[key] = 0; expMap[key] = 0; });
  data.incomes.forEach(i  => { const k = `${new Date(i.date).getFullYear()}-${new Date(i.date).getMonth()}`; if (incMap[k] !== undefined) incMap[k] += i.amount; });
  data.expenses.forEach(e => { const k = `${new Date(e.date).getFullYear()}-${new Date(e.date).getMonth()}`; if (expMap[k] !== undefined) expMap[k] += e.amount; });
  const lineData = monthlyKeys.map(({ key, label }) => ({
    month: label,
    Income:  incMap[key] || 0,
    Expense: (expMap[key] || 0) + totalEMI + totalInsMonthly,
  }));

  /* Pie chart — filtered expenses */
  const catMap = filteredExpenses.reduce((acc, e) => { acc[e.category] = (acc[e.category] || 0) + e.amount; return acc; }, {});
  if (totalEMI > 0)          catMap['Loan EMI']   = totalEMI;
  if (totalInsMonthly > 0)   catMap['Insurance']  = Math.round(totalInsMonthly);
  const pieData = Object.entries(catMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 7);

  const periodLabel = DATE_PRESETS.find(p => p.key === activePreset)?.label || 'This Period';

  return (
    <div className="db-wrapper">
      <Toast toasts={toasts} removeToast={removeToast} />

      {/* ══ HERO BANNER ══ */}
      <div className="db-hero">
        <div className="db-hero-left">
          <p className="db-hero-greeting">Welcome back, {userName.split(' ')[0]} 👋</p>
          <h1 className="db-hero-title">Your Financial Overview</h1>
          <p className="db-hero-subtitle">🤖 AI-powered insights · Updated just now</p>
          <div className="db-hero-pills">
            <span className="db-pill db-pill-green">Net Worth: {fmt(netWorth)}</span>
            <span className={`db-pill ${savingsRatio >= 20 ? 'db-pill-blue' : 'db-pill-red'}`}>
              Savings: {pct(savingsRatio)}
            </span>
          </div>
        </div>
        <div className="db-hero-right">
          <div className="db-hero-score-ring" style={{ '--score-color': scoreColor }}>
            <div className="db-hsr-inner">
              <span className="db-hsr-num" style={{ color: scoreColor }}>{healthScore}</span>
              <span className="db-hsr-label">/ 100</span>
              <span className="db-hsr-caption">HEALTH SCORE</span>
            </div>
          </div>
          <div className="db-hero-actions">
            <button className="db-btn-hero-primary" onClick={() => navigate('/advisor')}>🤖 AI Advisor</button>
            <button className="db-btn-hero-ghost"   onClick={() => navigate('/goals')}>🎯 Goals {data.goals.length > 0 ? `(${data.goals.length})` : ''}</button>
            <button className="db-btn-hero-ghost"   onClick={refetchDashboard}>🔄 Refresh</button>
          </div>
        </div>
      </div>

      {/* ══ DATE FILTER BAR ══ */}
      <div className="db-filter-bar">
        <div className="db-filter-presets">
          {DATE_PRESETS.map(p => (
            <button
              key={p.key}
              className={`db-filter-pill ${activePreset === p.key ? 'db-filter-active' : ''}`}
              onClick={() => setActivePreset(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
        {activePreset === 'custom' && (
          <div className="db-filter-custom">
            <label>From</label>
            <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} />
            <label>To</label>
            <input type="date" value={customTo}   onChange={e => setCustomTo(e.target.value)} />
          </div>
        )}
      </div>

      {/* ══ ALERT BANNERS ══ */}
      {(emiRatio > 40 || savingsRatio < 20 || data.insurances.length === 0) && (
        <div className="db-alerts">
          {emiRatio > 40 && (
            <div className="db-alert db-alert-danger">
              🚨 <strong>High EMI Burden:</strong> Your EMIs consume {pct(emiRatio)} of income. Consider refinancing.
            </div>
          )}
          {savingsRatio < 20 && savingsRatio > 0 && (
            <div className="db-alert db-alert-warning">
              ⚠ <strong>Low Savings Rate:</strong> You're saving {pct(savingsRatio)} — target is ≥ 20%.
            </div>
          )}
          {data.insurances.length === 0 && (
            <div className="db-alert db-alert-info">
              ℹ <strong>No Insurance Found:</strong> Consider a Term or Health plan for protection.
            </div>
          )}
        </div>
      )}

      {/* ══ 1. INCOME OVERVIEW ══ */}
      <SectionHeader icon="💰" title="Income Overview" subtitle={`Filtered: ${periodLabel}`} />
      <div className="db-grid-4">
        <MetricCard accent="green" icon="💵" label="Total Income (Period)"    value={fmt(totalIncome)}                sub={`${filteredIncomes.length} transactions`} />
        <MetricCard accent="green" icon="📅" label="Base Expenses"            value={fmt(baseExpense)}               sub="Excl. EMI & Insurance" />
        <MetricCard accent="green" icon="🗓️" label="Loan EMI / Month"         value={fmt(totalEMI)}                  sub={`${data.loans.length} active loan(s)`} />
        <MetricCard accent="green" icon="📆" label="Insurance / Month"        value={fmt(Math.round(totalInsMonthly))} sub={`${data.insurances.length} policies`} />
      </div>

      {/* ══ 2. EXPENSE SECTION ══ */}
      <SectionHeader icon="💸" title="Expense Breakdown" subtitle={`Total spend — ${periodLabel}`} />
      <div className="db-grid-4">
        <MetricCard accent="red" icon="🧾" label="Total Expense (Period)" value={fmt(totalExpense)}
          sub={`Base: ${fmt(baseExpense)}`}
          badge={burnRate > 100 ? { text: 'Overspend', color: 'red' } : null}
        />
        <MetricCard accent="red" icon="📅" label="EMI (Monthly)"         value={fmt(totalEMI)} sub={`${data.loans.length} active loan(s)`} />
        <MetricCard accent="red" icon="🗓"  label="Insurance (Monthly)"  value={fmt(Math.round(totalInsMonthly))}
          sub={`${data.insurances.length} polic${data.insurances.length === 1 ? 'y' : 'ies'}`}
        />
        <MetricCard accent="red" icon="📆" label="Net Savings"           value={fmt(netSavings)}
          sub={`Savings Rate: ${pct(savingsRatio)}`}
          badge={netSavings >= 0 ? { text: 'Positive', color: 'green' } : { text: 'Deficit', color: 'red' }}
        />
      </div>

      {/* ══ 3. KEY FINANCIAL METRICS ══ */}
      <SectionHeader icon="📊" title="Key Financial Metrics" subtitle="Core ratios & obligations at a glance" />
      <div className="db-grid-5">
        <MetricCard accent={netSavings >= 0 ? 'indigo' : 'red'} icon="💰" label="Net Savings" value={fmt(netSavings)}
          badge={netSavings > 0 ? { text: 'Positive', color: 'green' } : { text: 'Deficit', color: 'red' }}
        />
        <MetricCard accent="blue" icon="📈" label="Savings Ratio" value={pct(savingsRatio)}
          sub="Target: ≥ 20%"
          badge={savingsRatio >= 20 ? { text: 'On Track', color: 'green' } : { text: 'Low', color: 'amber' }}
        />
        <MetricCard accent={burnRate > 90 ? 'red' : 'amber'} icon="🔥" label="Burn Rate" value={pct(burnRate)}
          sub="Expense / Income"
          badge={burnRate > 100 ? { text: 'Danger', color: 'red' } : burnRate > 80 ? { text: 'High', color: 'amber' } : { text: 'Healthy', color: 'green' }}
        />
        <MetricCard accent="purple" icon="🏦" label="Loan EMI / Month" value={fmt(totalEMI)}
          sub={`${data.loans.length} active loan(s)`}
          badge={emiRatio > 40 ? { text: `${emiRatio.toFixed(0)}% of income`, color: 'red' } : null}
        />
        <MetricCard accent="teal" icon="🛡️" label="Insurance Premium" value={fmt(Math.round(totalInsMonthly))}
          sub={`${data.insurances.length} polic${data.insurances.length === 1 ? 'y' : 'ies'} / month`}
        />
      </div>

      {/* ══ 4. ANALYTICS CHARTS ══ */}
      <SectionHeader icon="📈" title="Financial Analytics" subtitle="12-month income vs expense trend" />
      <div className="db-grid-2">

        {/* Area Chart */}
        <div className="db-chart-card">
          <div className="db-chart-header">
            <span>📈 Income vs Expense (12 Months)</span>
            <span className="db-chart-badge">Monthly</span>
          </div>
          <div className="db-chart-body">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={lineData}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => `₹${Math.round(v / 1000)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Area type="monotone" dataKey="Income"  stroke="#10b981" strokeWidth={2.5} fill="url(#incGrad)" dot={false} />
                <Area type="monotone" dataKey="Expense" stroke="#ef4444" strokeWidth={2.5} fill="url(#expGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="db-chart-card">
          <div className="db-chart-header">
            <span>🥧 Expense Categories</span>
            <span className="db-chart-badge">{pieData.length} categories</span>
          </div>
          {pieData.length > 0 ? (
            <div className="db-pie-layout">
              <div className="db-pie-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="db-pie-legend">
                {pieData.map((item, i) => (
                  <div key={i} className="db-pie-item">
                    <span className="db-pie-dot" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="db-pie-name">{item.name}</span>
                    <span className="db-pie-val">{fmt(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="db-empty-state">
              <span>📭</span>
              <p>No expense data yet</p>
              <button className="db-btn-sm" onClick={() => navigate('/expense')}>Add Expense</button>
            </div>
          )}
        </div>
      </div>

      {/* ══ 5. LIQUIDITY + INVESTMENT (2-col) ══ */}
      <div className="db-grid-2">

        {/* Liquidity */}
        <div>
          <SectionHeader icon="💧" title="Emergency Fund" subtitle="Liquidity health check" />
          <div className="db-liquidity-card" style={{ background: liqStatus.bg, borderColor: liqStatus.border }}>
            <div className="db-liq-left">
              <div className="db-liq-emoji">{liqStatus.emoji}</div>
              <div>
                <div className="db-liq-status" style={{ color: liqStatus.color }}>{liqStatus.label}</div>
                <div className="db-liq-detail">Liquid Assets: {fmt(liquidAssets)}</div>
                <div className="db-liq-detail">Monthly Burn: {fmt(Math.round(monthlyBurn))}</div>
              </div>
            </div>
            <div className="db-liq-right">
              <div className="db-liq-months" style={{ color: liqStatus.color }}>{liquidMonths.toFixed(1)}</div>
              <div className="db-liq-unit">months</div>
              <div className="db-liq-guide">
                <div className="db-liq-guide-row"><span style={{ color: '#ef4444' }}>● &lt;3</span> <span>Critical</span></div>
                <div className="db-liq-guide-row"><span style={{ color: '#f59e0b' }}>● 3–6</span> <span>Moderate</span></div>
                <div className="db-liq-guide-row"><span style={{ color: '#10b981' }}>● &gt;6</span> <span>Safe</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* Investment */}
        <div>
          <SectionHeader icon="📈" title="Investment Recommendation" subtitle="Based on your net savings" />
          <div className="db-invest-card">
            <div className="db-invest-top">
              <div>
                <div className="db-invest-amount">{fmt(Math.round(investable))}<span>/month</span></div>
                <div className="db-invest-plan">{invPlan}</div>
              </div>
              <button className="db-btn-sm" onClick={() => navigate('/investments')}>View →</button>
            </div>
            <div className="db-invest-bars">
              {invBreakdown.map((item, i) => (
                <div key={i} className="db-inv-row">
                  <div className="db-inv-row-top">
                    <span className="db-inv-label">{item.label}</span>
                    <span className="db-inv-amount">{fmt(Math.round(item.amount))}</span>
                  </div>
                  <div className="db-progress-track">
                    <div className="db-progress-fill" style={{ width: `${item.pct}%`, background: item.color }} />
                  </div>
                  <span className="db-inv-pct">{item.pct}%</span>
                </div>
              ))}
            </div>
            {netSavings <= 0 && (
              <div className="db-invest-warning">⚠ Increase income or reduce expenses before investing</div>
            )}
          </div>
        </div>
      </div>

      {/* ══ 6. AI INSIGHTS PANEL ══ */}
      <SectionHeader icon="🤖" title="AI Financial Insights" subtitle="Powered by Gemini AI · Rule-based fallback always active" />
      <div className="db-ai-panel">

        {/* Score Ring */}
        <div className="db-ai-score-col">
          <div className="db-ai-ring" style={{ '--ai-color': scoreColor }}>
            <span className="db-ai-ring-num" style={{ color: scoreColor }}>{healthScore}</span>
            <span className="db-ai-ring-max">/100</span>
          </div>
          <div className="db-ai-score-label">Financial Health Score</div>
          <div className="db-ai-score-status" style={{ color: scoreColor }}>
            {healthScore >= 70 ? '✅ Good Health' : healthScore >= 40 ? '⚠ Needs Work' : '🚨 At Risk'}
          </div>
          <button className="db-btn-ai" onClick={() => navigate('/advisor')}>Full AI Report</button>
        </div>

        {/* Risks */}
        <div className="db-ai-col">
          <div className="db-ai-col-title ai-red">⚠ Risks Detected</div>
          {data.aiData ? (
            <ul className="db-ai-list">
              {(data.aiData.risks || []).map((p, i) => (
                <li key={i}><span className="db-ai-bullet red">●</span> {p}</li>
              ))}
              {(!data.aiData.risks || data.aiData.risks.length === 0) && (
                <li className="db-ai-empty">No critical risks found 🎉</li>
              )}
            </ul>
          ) : (
            <ul className="db-ai-list">
              {emiRatio > 40        && <li><span className="db-ai-bullet red">●</span> High EMI burden ({pct(emiRatio)})</li>}
              {savingsRatio < 20    && <li><span className="db-ai-bullet red">●</span> Savings below 20% target</li>}
              {liquidMonths < 3     && <li><span className="db-ai-bullet red">●</span> Emergency fund critically low</li>}
              {data.insurances.length === 0 && <li><span className="db-ai-bullet red">●</span> No insurance coverage detected</li>}
              {emiRatio <= 40 && savingsRatio >= 20 && liquidMonths >= 3 && data.insurances.length > 0 && (
                <li className="db-ai-empty">No critical issues found 🎉</li>
              )}
            </ul>
          )}
        </div>

        {/* Suggestions */}
        <div className="db-ai-col">
          <div className="db-ai-col-title ai-green">💡 Suggestions</div>
          {data.aiData ? (
            <ul className="db-ai-list">
              {(data.aiData.recommendations || data.aiData.insights || []).map((r, i) => (
                <li key={i}><span className="db-ai-bullet green">→</span> {r}</li>
              ))}
              {(data.aiData.recommendations || data.aiData.insights || []).length === 0 && (
                <li className="db-ai-empty">AI analysis in progress…</li>
              )}
            </ul>
          ) : (
            <ul className="db-ai-list">
              {investable > 0       && <li><span className="db-ai-bullet green">→</span> Start a SIP of {fmt(Math.round(investable * 0.5))}/month</li>}
              {savingsRatio < 20    && <li><span className="db-ai-bullet green">→</span> Reduce discretionary expenses by 10%</li>}
              {liquidMonths < 6     && <li><span className="db-ai-bullet green">→</span> Build emergency fund to 6 months of expenses</li>}
              {data.insurances.length === 0 && <li><span className="db-ai-bullet green">→</span> Get a Term + Health insurance plan</li>}
              {data.goals.length === 0      && <li><span className="db-ai-bullet green">→</span> Set a financial goal to stay motivated</li>}
            </ul>
          )}
        </div>
      </div>

      {/* ══ 7. GOALS SUMMARY ══ */}
      <SectionHeader icon="🎯" title="Goals Summary" subtitle={`${data.goals.length} active financial goal${data.goals.length !== 1 ? 's' : ''}`} />
      {data.goals.length > 0 ? (
        <div className="db-goals-panel">
          <div className="db-goals-overview">
            <div className="db-goal-stat">
              <span className="db-gs-num">{data.goals.length}</span>
              <span className="db-gs-label">Total Goals</span>
            </div>
            <div className="db-goal-divider" />
            <div className="db-goal-stat">
              <span className="db-gs-num">{fmt(targetAmount)}</span>
              <span className="db-gs-label">Target Amount</span>
            </div>
            <div className="db-goal-divider" />
            <div className="db-goal-stat">
              <span className="db-gs-num" style={{ color: '#10b981' }}>{fmt(savedAmount)}</span>
              <span className="db-gs-label">Amount Saved</span>
            </div>
            <div className="db-goal-divider" />
            <div className="db-goal-stat">
              <span className="db-gs-num">{goalProgress.toFixed(1)}%</span>
              <span className="db-gs-label">Overall Progress</span>
            </div>
          </div>

          <div className="db-goals-bar-wrap">
            <div className="db-goals-bar-labels">
              <span>Saved: {fmt(savedAmount)}</span>
              <span>Remaining: {fmt(Math.max(0, targetAmount - savedAmount))}</span>
            </div>
            <ProgressBar value={savedAmount} max={targetAmount} color="linear-gradient(90deg, #6366f1, #8b5cf6)" />
          </div>

          <div className="db-goals-list">
            {data.goals.slice(0, 4).map((g, i) => {
              const tgt  = g.target_amount || g.targetAmount || 0;
              const sav  = g.saved_amount  || g.currentAmount || 0;
              const prog = tgt > 0 ? Math.min(100, (sav / tgt) * 100) : 0;
              return (
                <div key={i} className="db-goal-item">
                  <div className="db-gi-top">
                    <span className="db-gi-name">{g.goalName || g.name || 'Goal'}</span>
                    <span className="db-gi-pct">{prog.toFixed(0)}%</span>
                  </div>
                  <ProgressBar value={sav} max={tgt} color={COLORS[i % COLORS.length]} />
                  <div className="db-gi-bottom">
                    <span>{fmt(sav)} saved</span>
                    <span>of {fmt(tgt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <button className="db-btn-ghost-full" onClick={() => navigate('/goals')}>View All Goals →</button>
        </div>
      ) : (
        <div className="db-empty-state tall">
          <span>🎯</span>
          <p>No goals set yet. Start planning your financial future!</p>
          <button className="db-btn-primary" onClick={() => navigate('/goals')}>Create First Goal</button>
        </div>
      )}

      {/* Footer spacer */}
      <div style={{ height: '2rem' }} />
    </div>
  );
};

export default Dashboard;
