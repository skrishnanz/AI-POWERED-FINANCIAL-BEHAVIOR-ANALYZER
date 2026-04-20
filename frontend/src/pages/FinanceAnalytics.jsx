import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import {
    Chart as ChartJS,
    ArcElement, Tooltip, Legend,
    CategoryScale, LinearScale, PointElement,
    LineElement, BarElement, Title, Filler
} from 'chart.js';
import { Pie, Line, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Filler);

const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`;
const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6', '#ec4899', '#64748b'];
const PRIORITY_CLR = { High: '#ef4444', Medium: '#f59e0b', Low: '#10b981' };
const CATEGORY_ICONS = {
    Vehicle: '🚗', House: '🏠', Education: '🎓', Gold: '🏅',
    Retirement: '👴', Travel: '✈️', 'Emergency Fund': '🛡️', Business: '💼', Other: '🎯'
};

/* Date filter presets for Analytics */
const ANALYTICS_PRESETS = [
  { key: 'alltime', label: 'All Time'    },
  { key: 'last5',   label: 'Last 5 Days' },
  { key: 'last10',  label: 'Last 10 Days'},
  { key: 'last30',  label: 'Last 30 Days'},
  { key: 'monthly', label: 'This Month'  },
  { key: 'yearly',  label: 'This Year'   },
  { key: 'custom',  label: 'Custom'      },
];

const getAnalyticsRange = (key) => {
  const d = new Date();
  const pad = (x) => String(x).padStart(2, '0');
  const fmt = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}`;
  const today = fmt(d);
  switch (key) {
    case 'last5':   return { from: fmt(new Date(d - 5  * 86400000)), to: today };
    case 'last10':  return { from: fmt(new Date(d - 10 * 86400000)), to: today };
    case 'last30':  return { from: fmt(new Date(d - 30 * 86400000)), to: today };
    case 'monthly': return { from: fmt(new Date(d.getFullYear(), d.getMonth(), 1)), to: today };
    case 'yearly':  return { from: `${d.getFullYear()}-01-01`, to: today };
    default:        return { from: null, to: null };
  }
};

const FinanceAnalytics = () => {
    const [data, setData] = useState(null);
    const [members, setMembers] = useState([]);
    const [selectedPerson, setSelectedPerson] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    /* Date filter state */
    const [activePreset, setActivePreset] = useState('alltime');
    const [customFrom, setCustomFrom] = useState('');
    const [customTo, setCustomTo] = useState('');
    const userId = localStorage.getItem('userId');

    const fetchData = useCallback(async () => {
        setLoading(true); setError(false);
        try {
            /* Build date range params */
            const range = activePreset === 'custom' && customFrom && customTo
              ? { from: customFrom, to: customTo }
              : getAnalyticsRange(activePreset);

            const params = new URLSearchParams();
            if (selectedPerson) params.set('person', selectedPerson);
            if (range.from)     params.set('from', range.from);
            if (range.to)       params.set('to',   range.to);

            const [res, memRes] = await Promise.all([
                api.get(`/analytics/full/${userId}?${params.toString()}`),
                api.get(`/family/${userId}`)
            ]);
            
            setData(res.data);
            setMembers(memRes.data || []);
        } catch (err) {
            console.error(err);
            setError(true);
        }
        setLoading(false);
    }, [userId, selectedPerson, activePreset, customFrom, customTo]);

    useEffect(() => { fetchData(); }, [fetchData]);

    if (loading) return (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem', animation: 'spin 1.5s linear infinite' }}>📊</div>
            <div style={{ fontSize: '1rem', fontWeight: '600' }}>Loading financial analytics…</div>
        </div>
    );

    if (error || !data) return (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⚠️</div>
            <div style={{ color: 'var(--danger)', fontWeight: '600', marginBottom: '1rem' }}>Failed to load analytics.</div>
            <button className="btn-primary" onClick={fetchData}>Retry</button>
        </div>
    );

    const {
        monthlyLabels, monthlyIncomeSeries, monthlyExpenseSeries, monthlySavingsSeries,
        totalIncome, totalExpenseFull, totalSavings, savingsRatio,
        totalEMI, monthlyInsurance, totalInsuranceAnnual,
        categoryMap, incomeCategoryMap = {}, earnerMap,
        assets, totalAssetValue, totalAssetPurchase, totalAssetGain,
        goalsSummary, completedGoals, totalGoals,
        spenderMap = {}, typeSplit = { PERSONAL: 0, FAMILY: 0 }
    } = data;

    /* ── Chart Data ── */
    const barData = {
        labels: monthlyLabels,
        datasets: [
            { label: 'Income', data: monthlyIncomeSeries, backgroundColor: 'rgba(16,185,129,0.7)', borderColor: '#10b981', borderWidth: 1, borderRadius: 4 },
            { label: 'Expenses', data: monthlyExpenseSeries, backgroundColor: 'rgba(239,68,68,0.7)', borderColor: '#ef4444', borderWidth: 1, borderRadius: 4 },
        ]
    };

    const savingsLine = {
        labels: monthlyLabels,
        datasets: [{
            label: 'Net Savings',
            data: monthlySavingsSeries,
            fill: true,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79,70,229,0.08)',
            tension: 0.4, pointRadius: 4, pointBackgroundColor: '#4f46e5'
        }]
    };

    const catLabels = Object.keys(categoryMap);
    const catValues = Object.values(categoryMap);
    const pieData = {
        labels: catLabels,
        datasets: [{ data: catValues, backgroundColor: COLORS, borderWidth: 0 }]
    };

    const assetBar = {
        labels: assets.map(a => a.assetName || a.assetType),
        datasets: [
            { label: 'Purchased', data: assets.map(a => a.purchaseValue), backgroundColor: 'rgba(79,70,229,0.4)', borderColor: '#4f46e5', borderWidth: 2, borderRadius: 4 },
            { label: 'Current', data: assets.map(a => a.currentValue), backgroundColor: assets.map(a => a.currentValue >= a.purchaseValue ? 'rgba(16,185,129,0.7)' : 'rgba(239,68,68,0.7)'), borderRadius: 4 }
        ]
    };

    const barOpts = {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'top' } },
        scales: { y: { beginAtZero: true, ticks: { callback: v => `Rs. ${(v / 1000).toFixed(0)}K` } } }
    };
    const lineOpts = {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'top' } },
        scales: {
            y: { ticks: { callback: v => `Rs. ${(v / 1000).toFixed(0)}K` } }
        }
    };

    /* ── Health Score ── */
    let healthLabel = 'Poor 😟', healthColor = '#ef4444';
    if (savingsRatio >= 30) { healthLabel = 'Excellent 🌟'; healthColor = '#10b981'; }
    else if (savingsRatio >= 20) { healthLabel = 'Good 👍'; healthColor = '#0ea5e9'; }
    else if (savingsRatio >= 10) { healthLabel = 'Average 😐'; healthColor = '#f59e0b'; }

    return (
        <div>
            {/* ── Page Header ── */}
            <div className="page-header" style={{ alignItems: 'flex-start' }}>
                <div className="page-header-left">
                    <h1 className="page-title">📊 Financial Analytics</h1>
                    <p className="page-subtitle">Complete income, expense, savings & asset analysis</p>
                    
                    {/* Filter by Person */}
                    <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)' }}>👤 Filter by Person:</span>
                        <select 
                            value={selectedPerson} 
                            onChange={e => setSelectedPerson(e.target.value)}
                            style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', border: '1.5px solid var(--border)', fontSize: '0.85rem', outline: 'none' }}
                        >
                            <option value="">All Members (Overall)</option>
                            <option value="Self">Self</option>
                            {members.map(m => <option key={m._id} value={m.name}>{m.name} ({m.relation})</option>)}
                        </select>
                    </div>
                </div>
                <div style={{ display: 'inline-flex', padding: '0.6rem 1.2rem', borderRadius: '50px', background: `${healthColor}20`, border: `2px solid ${healthColor}40`, textAlign: 'center' }}>
                    <div>
                        <div style={{ fontSize: '0.65rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Financial Health</div>
                        <div style={{ fontWeight: '800', color: healthColor }}>{healthLabel}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{(savingsRatio ?? 0).toFixed(1)}% savings ratio</div>
                    </div>
                </div>
            </div>

            {/* ── Date Filter Bar ── */}
            <div className="db-filter-bar" style={{ marginBottom: '1.25rem' }}>
                <div className="db-filter-presets">
                    {ANALYTICS_PRESETS.map(p => (
                        <button
                            key={p.key}
                            className={`db-filter-pill ${activePreset === p.key ? 'db-filter-active' : ''}`}
                            onClick={() => setActivePreset(p.key)}
                        >{p.label}</button>
                    ))}
                </div>
                {activePreset === 'custom' && (
                    <div className="db-filter-custom">
                        <label>From</label>
                        <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} />
                        <label>To</label>
                        <input type="date" value={customTo}   onChange={e => setCustomTo(e.target.value)} />
                        <button className="db-filter-pill db-filter-active" onClick={fetchData}>Apply</button>
                    </div>
                )}
            </div>

            {/* ── Summary Cards ── */}
            <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
                {[
                    { icon: '💰', label: 'Total Income', value: fmt(totalIncome), color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
                    { icon: '💸', label: 'Total Expenses', value: fmt(totalExpenseFull), color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
                    { icon: '🏦', label: 'Net Savings', value: fmt(totalSavings), color: '#4f46e5', bg: 'rgba(79,70,229,0.1)' },
                    { icon: '💼', label: 'Total Assets', value: fmt(totalAssetValue), color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
                    { icon: '📋', label: 'Monthly EMI', value: fmt(totalEMI), color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
                    { icon: '🛡️', label: 'Monthly Insurance', value: fmt(monthlyInsurance), color: '#0ea5e9', bg: 'rgba(14,165,233,0.1)' },
                ].map(card => (
                    <div key={card.label} className="summary-card">
                        <div className="card-icon" style={{ background: card.bg }}>{card.icon}</div>
                        <div className="card-title">{card.label}</div>
                        <div className="card-value" style={{ color: card.color, fontSize: '1.4rem' }}>{card.value}</div>
                    </div>
                ))}
            </div>

            {/* ── Savings Progress Bar ── */}
            <div className="chart-card" style={{ marginBottom: '1.5rem', padding: '1.25rem 1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ fontWeight: '700' }}>📊 Savings Ratio</div>
                    <div style={{ fontSize: '0.85rem', color: healthColor, fontWeight: '700' }}>{(savingsRatio ?? 0).toFixed(1)}% · {healthLabel}</div>
                </div>
                <div style={{ height: '20px', background: '#e5e7eb', borderRadius: '20px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, Math.max(0, savingsRatio))}%`, height: '100%', background: healthColor, borderRadius: '20px', transition: 'width 1.2s ease' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <span>0% (Critical)</span><span>10% (Min)</span><span>20% (Good)</span><span>30%+ (Excellent)</span>
                </div>
            </div>

            {/* ── Row 1: Income vs Expense + Savings Trend ── */}
            <div className="charts-grid" style={{ marginBottom: '1.5rem' }}>
                <div className="chart-card">
                    <div className="chart-header">📊 Monthly Income vs Expenses</div>
                    {monthlyIncomeSeries.some(v => v > 0) || monthlyExpenseSeries.some(v => v > 0) ? (
                        <div style={{ height: '280px' }}><Bar data={barData} options={barOpts} /></div>
                    ) : (
                        <div className="empty-state"><div className="empty-state-icon">📉</div><div className="empty-state-text">No income or expense data yet.</div></div>
                    )}
                </div>
                <div className="chart-card">
                    <div className="chart-header">💰 Monthly Savings Trend</div>
                    {monthlySavingsSeries.some(v => v !== 0) ? (
                        <div style={{ height: '280px' }}><Line data={savingsLine} options={lineOpts} /></div>
                    ) : (
                        <div className="empty-state"><div className="empty-state-icon">📈</div><div className="empty-state-text">No savings data yet.</div></div>
                    )}
                </div>
            </div>

            {/* ── Row 2: Expense Pie + Income Category Pie ── */}
            <div className="charts-grid" style={{ marginBottom: '1.5rem' }}>
                <div className="chart-card">
                    <div className="chart-header">🥧 Expense Category Breakdown</div>
                    {catLabels.length > 0 ? (
                        <div style={{ height: '280px', display: 'flex', justifyContent: 'center' }}>
                            <Pie data={pieData} options={{ maintainAspectRatio: false }} />
                        </div>
                    ) : (
                        <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-text">No expense data yet.</div></div>
                    )}
                </div>
                <div className="chart-card">
                    <div className="chart-header">💰 Income by Category</div>
                    {Object.keys(incomeCategoryMap).length > 0 ? (
                        <div style={{ height: '280px', display: 'flex', justifyContent: 'center' }}>
                            <Pie
                                data={{
                                    labels: Object.keys(incomeCategoryMap),
                                    datasets: [{ data: Object.values(incomeCategoryMap), backgroundColor: COLORS, borderWidth: 0 }]
                                }}
                                options={{ maintainAspectRatio: false }}
                            />
                        </div>
                    ) : (
                        <div className="empty-state"><div className="empty-state-icon">💰</div><div className="empty-state-text">No income category data yet. Add income with categories.</div></div>
                    )}
                </div>
            </div>

            {/* ── Row 3 (was Row 2): Asset Growth ── */}
            <div className="charts-grid" style={{ marginBottom: '1.5rem' }}>
                <div className="chart-card">
                    <div className="chart-header">💼 Asset Growth (Purchase vs Current)</div>
                    {assets.length > 0 ? (
                        <div style={{ height: '280px' }}><Bar data={assetBar} options={barOpts} /></div>
                    ) : (
                        <div className="empty-state"><div className="empty-state-icon">💼</div><div className="empty-state-text">No assets added yet.</div></div>
                    )}
                </div>
            </div>

            {/* ── Income & Spender Breakdown ── */}
            <div className="charts-grid" style={{ marginBottom: '1.5rem' }}>
                {Object.keys(earnerMap).length > 0 && (
                    <div className="chart-card">
                        <div className="chart-header">👨‍👩‍👧 Income by Earner</div>
                        <div style={{ height: '220px', marginTop: '1.5rem' }}>
                            <Bar
                                data={{ labels: Object.keys(earnerMap), datasets: [{ label: 'Income (Rs. )', data: Object.values(earnerMap), backgroundColor: COLORS, borderRadius: 8 }] }}
                                options={{ ...barOpts, plugins: { legend: { display: false } } }}
                            />
                        </div>
                    </div>
                )}
                {Object.keys(spenderMap).length > 0 && (
                    <div className="chart-card">
                        <div className="chart-header">💸 Top Spenders</div>
                        <div style={{ height: '220px', marginTop: '1.5rem' }}>
                            <Bar
                                data={{ labels: Object.keys(spenderMap), datasets: [{ label: 'Expense (Rs. )', data: Object.values(spenderMap), backgroundColor: '#ef4444', borderRadius: 8 }] }}
                                options={{ ...barOpts, plugins: { legend: { display: false } } }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* ── Personal vs Family Split ── */}
            {(typeSplit.PERSONAL > 0 || typeSplit.FAMILY > 0) && (
                <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
                    <div className="summary-card" style={{ borderLeft: '4px solid #10b981' }}>
                        <div className="card-title">Personal Expenses</div>
                        <div className="card-value" style={{ color: '#10b981', fontSize: '1.4rem' }}>{fmt(typeSplit.PERSONAL)}</div>
                    </div>
                    <div className="summary-card" style={{ borderLeft: '4px solid #4f46e5' }}>
                        <div className="card-title">Family / Shared</div>
                        <div className="card-value" style={{ color: '#4f46e5', fontSize: '1.4rem' }}>{fmt(typeSplit.FAMILY)}</div>
                    </div>
                </div>
            )}

            {/* ── Category Detail Table ── */}
            {catLabels.length > 0 && (
                <div className="table-card" style={{ marginBottom: '1.5rem' }}>
                    <div className="table-card-header">
                        <span className="table-card-title">📋 Expense Category Breakdown</span>
                        <span className="record-count">{catLabels.length} categories</span>
                    </div>
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr><th>#</th><th>Category</th><th>Amount</th><th>% of Total</th><th>Visual</th></tr>
                            </thead>
                            <tbody>
                                {catLabels
                                    .map((cat, idx) => ({ cat, val: catValues[idx] }))
                                    .sort((a, b) => b.val - a.val)
                                    .map(({ cat, val }, idx) => {
                                        const pct = totalExpenseFull > 0 ? (val / totalExpenseFull * 100) : 0;
                                        return (
                                            <tr key={cat}>
                                                <td className="td-muted">{idx + 1}</td>
                                                <td className="td-bold">{cat}</td>
                                                <td className="td-danger">{fmt(val)}</td>
                                                <td><span className="badge" style={{ background: 'var(--danger-light)', color: '#991b1b' }}>{(pct ?? 0).toFixed(1)}%</span></td>
                                                <td style={{ minWidth: '140px' }}>
                                                    <div style={{ height: '8px', background: '#e5e7eb', borderRadius: '8px', overflow: 'hidden' }}>
                                                        <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: COLORS[idx % COLORS.length], borderRadius: '8px' }} />
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ── Goal Progress ── */}
            {goalsSummary.length > 0 && (
                <div className="chart-card" style={{ marginBottom: '1.5rem' }}>
                    <div className="chart-header" style={{ justifyContent: 'space-between' }}>
                        <span>🎯 Goal Progress ({completedGoals}/{totalGoals} Completed)</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                        {goalsSummary.map((goal, idx) => {
                            const pColor = PRIORITY_CLR[goal.priority] || '#6b7280';
                            return (
                                <div key={goal._id} style={{ padding: '1rem', background: '#f8f9ff', borderRadius: '12px', borderLeft: `4px solid ${pColor}` }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                        <span style={{ fontWeight: '700', fontSize: '0.88rem' }}>{CATEGORY_ICONS[goal.category] || '🎯'} {goal.goalName}</span>
                                        <span style={{ fontWeight: '800', color: goal.progress >= 100 ? '#10b981' : pColor }}>{(goal.progress ?? 0).toFixed(0)}%</span>
                                    </div>
                                    <div style={{ height: '8px', background: '#e5e7eb', borderRadius: '20px', overflow: 'hidden', marginBottom: '6px' }}>
                                        <div style={{ width: `${goal.progress}%`, height: '100%', background: goal.progress >= 100 ? '#10b981' : pColor, borderRadius: '20px' }} />
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        <span>{fmt(goal.currentSavings)} saved</span>
                                        <span>{fmt(goal.targetAmount)} target</span>
                                    </div>
                                    {goal.progress >= 100 && (
                                        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#16a34a', fontWeight: '700', textAlign: 'center' }}>🎉 Achieved!</div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Asset Details ── */}
            {assets.length > 0 && (
                <div className="table-card">
                    <div className="table-card-header">
                        <span className="table-card-title">💼 Asset Portfolio Detail</span>
                        <span style={{ color: totalAssetGain >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: '700', fontSize: '0.85rem' }}>
                            {totalAssetGain >= 0 ? '+' : ''}{fmt(totalAssetGain)} overall gain
                        </span>
                    </div>
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr><th>#</th><th>Asset</th><th>Type</th><th>Purchased</th><th>Current Value</th><th>Gain/Loss</th><th>Return %</th></tr>
                            </thead>
                            <tbody>
                                {assets.map((asset, idx) => {
                                    const gain = asset.currentValue - asset.purchaseValue;
                                    const ret = asset.purchaseValue > 0 ? ((gain / asset.purchaseValue) * 100).toFixed(1) : "0.0";
                                    return (
                                        <tr key={asset._id}>
                                            <td className="td-muted">{idx + 1}</td>
                                            <td className="td-bold">{asset.assetName}</td>
                                            <td><span className="badge info">{asset.assetType}</span></td>
                                            <td>{fmt(asset.purchaseValue)}</td>
                                            <td className="td-primary">{fmt(asset.currentValue)}</td>
                                            <td className={gain >= 0 ? 'td-success' : 'td-danger'}>{gain >= 0 ? '+' : ''}{fmt(gain)}</td>
                                            <td><span className="badge" style={{ background: gain >= 0 ? 'var(--success-light)' : 'var(--danger-light)', color: gain >= 0 ? '#065f46' : '#991b1b' }}>{gain >= 0 ? '▲' : '▼'} {Math.abs(ret)}%</span></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            <tfoot>
                                <tr style={{ background: '#f8fafc', fontWeight: '700' }}>
                                    <td colSpan="3" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Portfolio Total</td>
                                    <td style={{ padding: '1rem 1.25rem' }}>{fmt(totalAssetPurchase)}</td>
                                    <td style={{ padding: '1rem 1.25rem', color: 'var(--primary)', fontWeight: '800' }}>{fmt(totalAssetValue)}</td>
                                    <td style={{ padding: '1rem 1.25rem', color: totalAssetGain >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: '800' }}>{totalAssetGain >= 0 ? '+' : ''}{fmt(totalAssetGain)}</td>
                                    <td style={{ padding: '1rem 1.25rem' }}>
                                        <span className="badge" style={{ background: totalAssetGain >= 0 ? 'var(--success-light)' : 'var(--danger-light)', color: totalAssetGain >= 0 ? '#065f46' : '#991b1b' }}>
                                            {totalAssetGain >= 0 ? '▲' : '▼'} {totalAssetPurchase > 0 ? Math.abs(totalAssetGain / totalAssetPurchase * 100).toFixed(1) : "0.0"}%
                                        </span>
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FinanceAnalytics;
