import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  ArcElement, Title, Tooltip, Legend, Filler
);

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const fv = (monthly, years, rate) => {
  if (rate === 0) return monthly * 12 * years;
  const r = rate / 100 / 12;
  const n = years * 12;
  return monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
};

const INVESTMENT_OPTIONS = [
  { name: 'Mutual Funds (Equity)', avgReturn: 12, risk: 'Medium', tag: 'Popular', icon: '📈', color: '#4f46e5' },
  { name: 'Nifty 50 Index Fund', avgReturn: 11, risk: 'Medium', tag: 'Passive', icon: '📊', color: '#6366f1' },
  { name: 'PPF', avgReturn: 7.1, risk: 'Low', tag: 'Safe', icon: '🏛️', color: '#10b981' },
  { name: 'NPS', avgReturn: 10, risk: 'Low-Med', tag: 'Retire', icon: '👴', color: '#0ea5e9' },
  { name: 'Gold ETF', avgReturn: 8, risk: 'Low', tag: 'Hedge', icon: '🏅', color: '#f59e0b' },
  { name: 'Fixed Deposit', avgReturn: 6.5, risk: 'None', tag: 'Secure', icon: '🏦', color: '#64748b' },
];

/* ── Score Ring Component ── */
const ScoreRing = ({ score }) => {
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const progress = ((100 - score) / 100) * circ;
  const color = score >= 70 ? '#10b981' : score >= 45 ? '#f59e0b' : '#ef4444';
  const label = score >= 70 ? 'Healthy' : score >= 45 ? 'Needs Work' : 'Critical';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width="130" height="130" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r={radius} fill="none" stroke="#f0f0f0" strokeWidth="12" />
        <circle
          cx="65" cy="65" r={radius} fill="none"
          stroke={color} strokeWidth="12"
          strokeDasharray={circ} strokeDashoffset={progress}
          strokeLinecap="round"
          transform="rotate(-90 65 65)"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
        <text x="65" y="60" textAnchor="middle" fontSize="26" fontWeight="800" fill={color}>{score}</text>
        <text x="65" y="78" textAnchor="middle" fontSize="11" fill="#888">/100</text>
      </svg>
      <div style={{ fontWeight: '700', color, fontSize: '0.9rem', marginTop: '-8px' }}>{label}</div>
    </div>
  );
};

/* ── Loading Skeleton ── */
const AILoadingCard = ({ label }) => (
  <div style={{
    padding: '2rem', textAlign: 'center', background: 'linear-gradient(135deg,#f8f9ff,#f0f2ff)',
    borderRadius: '14px', border: '1px dashed #c7d2fe'
  }}>
    <div style={{ fontSize: '2rem', marginBottom: '0.5rem', animation: 'pulse 1.5s infinite' }}>🤖</div>
    <div style={{ fontWeight: '600', color: '#4f46e5', marginBottom: '4px' }}>Generating {label}…</div>
    <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>This usually takes a few seconds</div>
    <div style={{ height: '4px', background: '#e2e8f0', borderRadius: '4px', marginTop: '1rem', overflow: 'hidden' }}>
      <div style={{
        height: '100%', width: '60%', background: 'linear-gradient(90deg,#4f46e5,#8b5cf6)',
        borderRadius: '4px', animation: 'slideProgress 1.5s ease infinite'
      }} />
    </div>
  </div>
);

const AIAdvisor = () => {
  const userId = localStorage.getItem('userId');

  // Financial data
  const [incomes, setIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loans, setLoans] = useState([]);
  const [insurances, setInsurances] = useState([]);
  const [goals, setGoals] = useState([]);
  const [assets, setAssets] = useState([]);
  const [investments, setInvestments] = useState([]);

  // AI advisor structured result (score, problems, recommendations, insights)
  const [advisorData, setAdvisorData] = useState(null);
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const advisorFetched = useRef(false);

  // Chat-based AI advice for tabs
  const [generalAdvice, setGeneralAdvice] = useState('');
  const [retireAdvice, setRetireAdvice] = useState('');
  const [taxAdvice, setTaxAdvice] = useState('');
  const [portfolioAdvice, setPortfolioAdvice] = useState('');
  const [tabLoading, setTabLoading] = useState(false);

  // UI state
  const [activeTab, setActiveTab] = useState('overview');
  const [monthly, setMonthly] = useState(5000);
  const [invYears, setInvYears] = useState(10);
  const [pickedInv, setPickedInv] = useState(INVESTMENT_OPTIONS[0]);
  const [retAge, setRetAge] = useState(60);
  const [currentAge, setCurrentAge] = useState(30);
  const [retRate, setRetRate] = useState(12);

  const dataLoaded = useRef(false);
  const tabFetched = useRef({
    general: false,
    retirement: false,
    tax: false,
    portfolio: false
  });

  /* ── Fetch all financial data ── */
  const fetchData = useCallback(async () => {
    if (!userId) return;
    const safe = async (p) => { try { const r = await p; return r; } catch { return null; } };

    const [incRes, expRes, lnRes, insRes, goRes, asRes, invRes] = await Promise.all([
      safe(api.get(`/income/${userId}`)),
      safe(api.get(`/expense/${userId}`)),
      safe(api.get(`/loan/${userId}`)),
      safe(api.get(`/insurance/${userId}`)),
      safe(api.get(`/goal/${userId}`)),
      safe(api.get(`/asset/${userId}`)),
      safe(api.get(`/investment/${userId}`)),
    ]);

    setIncomes(incRes?.data || []);
    setExpenses(expRes?.data || []);
    setLoans(lnRes?.data || []);
    setInsurances(insRes?.data || []);
    setGoals(goRes?.data || []);
    setAssets(asRes?.data || []);
    setInvestments(invRes?.data || []);
    dataLoaded.current = true;
  }, [userId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ── Core calculations ── */
  const totalIncome = incomes.reduce((a, c) => a + c.amount, 0);
  const totalExpenseRaw = expenses.reduce((a, c) => a + c.amount, 0);
  const totalEMI = loans.reduce((a, l) => a + Number(l.emi || 0), 0);
  const totalInsuranceMonthly = Math.round(insurances.reduce((a, i) => a + Number(i.premium || 0), 0) / 12);
  const totalExpense = totalExpenseRaw + totalEMI + totalInsuranceMonthly;
  const totalSavings = totalIncome - totalExpense;
  const savingsRatio = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0;
  const totalAssetValue = assets.reduce((a, c) => a + (c.currentValue || c.current_value || 0), 0);

  /* ── Fetch structured AI advisor score ── */
  const fetchAdvisor = useCallback(async () => {
    if (advisorFetched.current) return;
    advisorFetched.current = true;
    setAdvisorLoading(true);

    try {
      const resp = await api.post('/ai/advisor', {
        incomes, expenses, loans, insurances, goals, assets
      });

      if (resp.data && resp.data.success) {
        setAdvisorData(resp.data.data);
      } else {
        setAdvisorData(resp.data);
      }
    } catch (err) {
      console.error("AI Advisor error:", err);
      setAdvisorData(null);
    }
    setAdvisorLoading(false);
  }, [incomes, expenses, loans, insurances, goals, assets]);

  /* Wait for data before fetching advisor */
  useEffect(() => {
    if (dataLoaded.current && !advisorFetched.current) {
      fetchAdvisor();
    }
  }, [fetchAdvisor]);

  /* ── Load tab-specific AI advice ── */
  const loadTabAdvice = useCallback(async (type) => {
    if (tabLoading) return;
    if (tabFetched.current[type]) return; // ✅ STOP REPEAT CALL

    tabFetched.current[type] = true;
    setTabLoading(true);

    const buildPrompt = () => {
      switch (type) {
        case 'general':
          return `Give me 3 actionable financial improvement tips. My income is ₹${totalIncome}/month, expenses ₹${totalExpense}/month, savings ₹${totalSavings}/month, EMI ₹${totalEMI}/month. Use bullet points with emojis.`;
        case 'retirement':
          return `I am ${currentAge} years old, want to retire at ${retAge}. My monthly expenses are ₹${totalExpense}. Assume 6% inflation. Using 25x rule, tell me: (1) retirement corpus needed, (2) monthly SIP required at ${retRate}% return. 2-3 sentences max, be specific.`;
        case 'tax':
          return `Tax savings advice for Indian salaried individual with ₹${totalIncome * 12}/year income. Explain Section 80C, 80D opportunities with estimated savings. Bullet points, emojis, concise.`;
        case 'portfolio':
          return `Portfolio diversification advice. I have ${assets.length} assets worth ₹${totalAssetValue}, savings ratio ${savingsRatio.toFixed(1)}%, ${investments.length} investments. Suggest allocation across Equity/FD/Gold/Bonds. Bullet points.`;
        default:
          return '';
      }
    };

    const prompt = buildPrompt();
    if (!prompt) { setTabLoading(false); return; }

    try {
      const res = await api.post('/ai/chat', { userId, message: prompt });
      const reply = res.data?.reply || res.data?.response || '';
      if (reply) {
        if (type === 'general') setGeneralAdvice(reply);
        if (type === 'retirement') setRetireAdvice(reply);
        if (type === 'tax') setTaxAdvice(reply);
        if (type === 'portfolio') setPortfolioAdvice(reply);
      }
    } catch {
      // Fallback text
      const fallbacks = {
        general: '💡 **Key Tips:**\n• Save 20% of income before spending\n• Keep EMIs below 40% of salary\n• Build 6-month emergency fund\n• Start SIP with even ₹500/month',
        retirement: `📊 Based on 25x rule with 6% inflation:\n• At ${retAge}, your expenses will be ~₹${Math.round(totalExpense * 12 * Math.pow(1.06, retAge - currentAge)).toLocaleString()}/year\n• Required corpus: ₹${Math.round(totalExpense * 12 * Math.pow(1.06, retAge - currentAge) * 25).toLocaleString()}\n• Start investing early to let compounding work!`,
        tax: '📝 **Tax Saving Tips (India):**\n• Section 80C: PPF, ELSS, LIC (up to ₹1.5L)\n• Section 80D: Health insurance (up to ₹25K)\n• NPS 80CCD(1B): Extra ₹50K deduction\n• HRA exemption if paying rent',
        portfolio: '💼 **Suggested Allocation:**\n• 40% Equity (Nifty 50 SIP)\n• 25% Debt (PPF/FD)\n• 15% Gold (ETF)\n• 10% Real Estate (REITs)\n• 10% Emergency Fund (Liquid Fund)',
      };
      if (type === 'general') setGeneralAdvice(fallbacks.general);
      if (type === 'retirement') setRetireAdvice(fallbacks.retirement);
      if (type === 'tax') setTaxAdvice(fallbacks.tax);
      if (type === 'portfolio') setPortfolioAdvice(fallbacks.portfolio);
    }
    setTabLoading(false);
  }, [userId, totalIncome, totalExpense, totalSavings, totalEMI, totalAssetValue, savingsRatio,
    assets, investments, currentAge, retAge, retRate, tabLoading]);

  // Load general advice once data is ready
  useEffect(() => {
    if (activeTab === 'general' && !tabFetched.current.general) {
      loadTabAdvice('general');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    // Load advice for this tab if not yet loaded
    if (tab === 'general') loadTabAdvice('general');
    if (tab === 'retirement') loadTabAdvice('retirement');
    if (tab === 'tax') loadTabAdvice('tax');
    if (tab === 'portfolio') loadTabAdvice('portfolio');
  };

  /* ── Investment Chart ── */
  const chartLabels = Array.from({ length: invYears }, (_, i) => `Yr ${i + 1}`);
  const chartDatasets = INVESTMENT_OPTIONS.slice(0, 3).map((inv, idx) => ({
    label: inv.name,
    data: chartLabels.map((_, i) => Math.round(fv(monthly, i + 1, inv.avgReturn))),
    fill: idx === 0,
    borderColor: inv.color,
    backgroundColor: idx === 0 ? `${inv.color}18` : 'transparent',
    tension: 0.4, pointRadius: 3, pointBackgroundColor: inv.color,
  }));
  const growthData = { labels: chartLabels, datasets: chartDatasets };
  const growthOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { font: { size: 11 }, boxWidth: 12 } } },
    scales: { y: { ticks: { callback: v => v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${v.toLocaleString('en-IN')}` } } },
  };
  const finalValue = Math.round(fv(monthly, invYears, pickedInv.avgReturn));

  /* ── Retirement Calculator ── */
  const yearsToRetire = Math.max(1, retAge - currentAge);
  const currentAnnualExpense = totalExpense > 0 ? totalExpense * 12 : 480000;
  const futureAnnualExpense = currentAnnualExpense * Math.pow(1.06, yearsToRetire);
  const requiredCorpus = Math.round(futureAnnualExpense * 25);
  const r = retRate / 100 / 12;
  const n = yearsToRetire * 12;
  const requiredSIP = r > 0 ? Math.round(requiredCorpus * r / (Math.pow(1 + r, n) - 1)) : Math.round(requiredCorpus / n);

  const TABS = [
    { id: 'overview', label: '🧠 Smart Insights' },
    { id: 'general', label: '📊 General Advisor' },
    { id: 'calculator', label: '📈 Growth Calculator' },
    { id: 'retirement', label: '👴 Retirement Plan' },
    { id: 'tax', label: '📝 Tax Planning' },
    { id: 'portfolio', label: '💼 Portfolio' },
  ];

  const advisorScore = advisorData?.score ?? null;
  const advisorRisks = advisorData?.risks || [];
  const advisorTips = advisorData?.recommendations || [];
  const advisorInsights = advisorData?.insights || [];

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">🤖 AI Financial Advisor</h1>
          <p className="page-subtitle">Smart, personalized insights powered by your real financial data</p>
        </div>
        <div className="summary-card" style={{ padding: '1rem 1.5rem', margin: 0, minWidth: '220px', textAlign: 'right' }}>
          <div className="card-title">Savings Ratio</div>
          <div className="card-value" style={{ color: savingsRatio >= 20 ? '#10b981' : savingsRatio >= 10 ? '#f59e0b' : '#ef4444', fontSize: '1.6rem' }}>
            {savingsRatio.toFixed(1)}%
          </div>
          <div className="card-meta">{totalIncome > 0 ? `${fmt(totalSavings)} saved / month` : 'Add income to get started'}</div>
        </div>
      </div>

      {/* ── Quick Stats ── */}
      <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
        {[
          { icon: '💰', label: 'Monthly Income', value: fmt(totalIncome), color: '#10b981' },
          { icon: '💸', label: 'Monthly Expenses', value: fmt(totalExpense), color: '#ef4444' },
          { icon: '🏦', label: 'Net Savings', value: fmt(totalSavings), color: '#4f46e5' },
          { icon: '📋', label: 'Monthly EMI', value: fmt(totalEMI), color: '#f59e0b' },
          { icon: '🛡️', label: 'Monthly Insurance', value: fmt(totalInsuranceMonthly), color: '#0ea5e9' },
          { icon: '💼', label: 'Total Assets', value: fmt(totalAssetValue), color: '#10b981' },
        ].map(card => (
          <div key={card.label} className="summary-card">
            <div className="card-icon">{card.icon}</div>
            <div className="card-title">{card.label}</div>
            <div className="card-value" style={{ color: card.color, fontSize: '1.25rem' }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ── */}
      <div style={{
        display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '1.5rem',
        background: '#f3f4f6', padding: '6px', borderRadius: '12px'
      }}>
        {TABS.map(({ id, label }) => (
          <button key={id} onClick={() => handleTabSwitch(id)} style={{
            flex: '1 1 auto', minWidth: '120px',
            padding: '0.55rem 0.9rem', borderRadius: '8px', border: 'none',
            cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: '600',
            fontSize: '0.83rem', transition: 'all 0.2s',
            background: activeTab === id ? 'white' : 'transparent',
            color: activeTab === id ? 'var(--primary)' : 'var(--text-muted)',
            boxShadow: activeTab === id ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
          }}>
            {label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════
          TAB: Smart Insights (Overview + Score)
      ═══════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>

          {/* Score Ring */}
          <div className="action-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
            <div style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--primary)', marginBottom: '0.5rem' }}>
              🧠 Financial Health Score
            </div>
            {advisorLoading ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <div style={{ fontSize: '2rem', animation: 'pulse 1s infinite' }}>⏳</div>
                <div style={{ color: 'var(--text-muted)', fontWeight: '600', marginTop: '0.5rem' }}>Analyzing…</div>
              </div>
            ) : (
              <ScoreRing score={advisorScore ?? 0} />
            )}
            {advisorData?.isFallback && (
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', textAlign: 'center', padding: '0 0.5rem' }}>
                ℹ️ Rule-based analysis — AI model temporarily not available
              </div>
            )}
            <button
              onClick={() => { advisorFetched.current = false; setAdvisorData(null); fetchAdvisor(); }}
              className="btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={advisorLoading}
            >
              🔄 Refresh Analysis
            </button>
          </div>

          {/* Problems + Recommendations + Insights */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Risks */}
            {advisorRisks.length > 0 && (
              <div className="action-card" style={{ borderLeft: '4px solid #ef4444', background: '#fff5f5' }}>
                <div style={{ fontWeight: '700', color: '#dc2626', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                  ⚠️ Risks Detected
                </div>
                {advisorRisks.map((p, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: '8px', alignItems: 'flex-start',
                    marginBottom: '0.5rem', fontSize: '0.88rem', color: '#7f1d1d'
                  }}>
                    <span style={{ color: '#ef4444', fontWeight: '800', flexShrink: 0 }}>•</span>
                    {p}
                  </div>
                ))}
              </div>
            )}

            {/* Recommendations */}
            {advisorTips.length > 0 && (
              <div className="action-card" style={{ borderLeft: '4px solid #4f46e5', background: '#f8f7ff' }}>
                <div style={{ fontWeight: '700', color: '#4f46e5', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                  💡 Recommendations
                </div>
                {advisorTips.map((r, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: '8px', alignItems: 'flex-start',
                    marginBottom: '0.5rem', fontSize: '0.88rem', color: '#312e81'
                  }}>
                    <span style={{ color: '#4f46e5', fontWeight: '800', flexShrink: 0 }}>→</span>
                    {r}
                  </div>
                ))}
              </div>
            )}

            {/* Insights */}
            {advisorInsights.length > 0 && (
              <div className="action-card" style={{ borderLeft: '4px solid #10b981', background: '#f0fdf4' }}>
                <div style={{ fontWeight: '700', color: '#059669', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                  ✅ Positive Insights
                </div>
                {advisorInsights.map((ins, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: '8px', alignItems: 'flex-start',
                    marginBottom: '0.5rem', fontSize: '0.88rem', color: '#064e3b'
                  }}>
                    <span style={{ color: '#10b981', fontWeight: '800', flexShrink: 0 }}>✓</span>
                    {ins}
                  </div>
                ))}
              </div>
            )}

            {/* No data state */}
            {!advisorLoading && !advisorData && (
              <div className="action-card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
                <div>Add income and expenses to get AI-powered insights.</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB: General Advisor
      ═══════════════════════════════════════════════ */}
      {activeTab === 'general' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="action-card">
            <h3 style={{ marginBottom: '1rem', color: 'var(--primary)', fontWeight: '700', fontSize: '1rem' }}>
              🧠 AI Spending Insights
            </h3>
            {tabLoading && !generalAdvice ? (
              <AILoadingCard label="insights" />
            ) : (
              <div style={{ lineHeight: '1.7', whiteSpace: 'pre-line', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                {generalAdvice || '📊 Click "Refresh" to get your personalized insights.'}
              </div>
            )}
            <button
              onClick={() => {
                tabFetched.current.general = false;
                setGeneralAdvice('');
                loadTabAdvice('general');
              }}
              className="btn-primary" style={{ marginTop: '1rem' }}
              disabled={tabLoading}
            >
              🔄 Refresh Insights
            </button>
          </div>

          <div className="action-card">
            <h3 style={{ marginBottom: '0.5rem', color: 'var(--success)', fontWeight: '700', fontSize: '1rem' }}>
              💹 Investment Recommendations
            </h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Based on your savings ratio of {savingsRatio.toFixed(1)}%
            </div>
            {savingsRatio < 5 && totalIncome > 0 && (
              <div style={{ padding: '0.85rem', background: 'var(--danger-light)', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.86rem', color: '#991b1b' }}>
                ⚠️ Build an emergency fund first. Target: {fmt(totalExpense * 3)} (3 months of expenses).
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {INVESTMENT_OPTIONS.slice(0, 3).map(inv => (
                <div
                  key={inv.name}
                  onClick={() => setPickedInv(inv)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '0.75rem 1rem', borderRadius: '10px',
                    border: `2px solid ${pickedInv.name === inv.name ? 'var(--primary)' : 'var(--border)'}`,
                    background: pickedInv.name === inv.name ? 'var(--primary-light)' : '#fafafa',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}
                >
                  <div style={{ fontSize: '1.5rem' }}>{inv.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '700', fontSize: '0.88rem' }}>{inv.name}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Risk: {inv.risk}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: '800', color: 'var(--success)', fontSize: '0.9rem' }}>{inv.avgReturn}%</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>avg/yr</div>
                  </div>
                  <span style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', fontSize: '0.68rem', padding: '2px 8px', borderRadius: '50px', fontWeight: '700' }}>
                    {inv.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB: Growth Calculator
      ═══════════════════════════════════════════════ */}
      {activeTab === 'calculator' && (
        <div className="chart-card">
          <div className="chart-header">📈 Investment Growth Projection</div>
          <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="input-group" style={{ margin: 0, minWidth: '180px' }}>
              <label>Monthly SIP (₹)</label>
              <input type="number" min="500" step="500" value={monthly} onChange={e => setMonthly(Number(e.target.value))} />
            </div>
            <div className="input-group" style={{ margin: 0, minWidth: '180px' }}>
              <label>Investment Period (Years)</label>
              <input type="number" min="1" max="30" value={invYears} onChange={e => setInvYears(Number(e.target.value))} />
            </div>
            <div style={{ padding: '0.75rem 1.25rem', background: 'var(--primary-light)', borderRadius: '10px', minWidth: '220px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.5px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                {pickedInv.name} · {invYears} yrs
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>
                {finalValue >= 100000 ? `₹${(finalValue / 100000).toFixed(2)}L` : fmt(finalValue)}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Invested: {fmt(monthly * 12 * invYears)} · Returns: {fmt(finalValue - monthly * 12 * invYears)}
              </div>
            </div>
          </div>

          <div style={{ height: '280px' }}>
            <Line data={growthData} options={growthOpts} />
          </div>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '1rem', textAlign: 'center' }}>
            * Projected returns are estimates based on historical averages. Consult a SEBI-registered advisor before investing.
          </p>

          {/* All investment options */}
          <div className="dashboard-grid" style={{ marginTop: '1.5rem' }}>
            {INVESTMENT_OPTIONS.map(inv => {
              const val = Math.round(fv(5000, 10, inv.avgReturn));
              return (
                <div
                  key={inv.name}
                  onClick={() => setPickedInv(inv)}
                  className="action-card"
                  style={{
                    borderTop: `3px solid ${inv.color}`, textAlign: 'center', cursor: 'pointer',
                    outline: pickedInv.name === inv.name ? `2px solid ${inv.color}` : 'none',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{inv.icon}</div>
                  <div style={{ fontWeight: '700', fontSize: '0.9rem', marginBottom: '4px' }}>{inv.name}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>₹5,000/month × 10 yrs</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: inv.color }}>
                    {val >= 100000 ? `₹${(val / 100000).toFixed(2)}L` : fmt(val)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>{inv.avgReturn}% avg return</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB: Retirement Plan
      ═══════════════════════════════════════════════ */}
      {activeTab === 'retirement' && (
        <div className="chart-card">
          <div className="chart-header">👴 AI Retirement Planner</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '1rem' }}>
            <div>
              <div className="input-group">
                <label>Current Age</label>
                <input type="number" min="18" max="80" value={currentAge} onChange={e => setCurrentAge(Number(e.target.value))} />
              </div>
              <div className="input-group">
                <label>Retirement Age</label>
                <input type="number" min={currentAge + 1} max="85" value={retAge} onChange={e => setRetAge(Number(e.target.value))} />
              </div>
              <div className="input-group">
                <label>Expected Investment Return (%)</label>
                <input type="number" min="1" max="25" value={retRate} onChange={e => setRetRate(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <div style={{ padding: '1.25rem', background: '#f8f9ff', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Required Retirement Corpus</span>
                  <span style={{ fontWeight: '800', fontSize: '1.2rem', color: 'var(--primary)' }}>
                    {requiredCorpus >= 10000000 ? `₹${(requiredCorpus / 10000000).toFixed(2)} Cr` : `₹${(requiredCorpus / 100000).toFixed(2)} L`}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Monthly SIP Needed</span>
                  <span style={{ fontWeight: '800', fontSize: '1.2rem', color: 'var(--danger)' }}>{fmt(requiredSIP)}</span>
                </div>
              </div>

              <div style={{ padding: '1rem', background: 'var(--primary-light)', borderRadius: '12px', borderLeft: '4px solid var(--primary)', fontSize: '0.9rem', lineHeight: '1.7', whiteSpace: 'pre-line', minHeight: '80px' }}>
                <strong>🤖 AI Suggestion:</strong><br />
                {tabLoading && !retireAdvice ? '⏳ Calculating…' : retireAdvice || '—'}
              </div>

              <button
                onClick={() => {
                  tabFetched.current.retirement = false;
                  setRetireAdvice('');
                  loadTabAdvice('retirement');
                }}
                className="btn-primary" style={{ marginTop: '1rem' }}
                disabled={tabLoading}
              >
                🔄 Recalculate AI Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB: Tax Planning
      ═══════════════════════════════════════════════ */}
      {activeTab === 'tax' && (
        <div className="chart-card">
          <div className="chart-header">📝 AI Tax Planning</div>
          {tabLoading && !taxAdvice ? (
            <AILoadingCard label="tax advice" />
          ) : (
            <div style={{ marginTop: '1rem', lineHeight: '1.8', whiteSpace: 'pre-line', fontSize: '0.95rem', color: 'var(--text-main)', padding: '1.25rem', background: '#f9fafb', borderRadius: '10px' }}>
              {taxAdvice || '💡 Click Refresh to get personalized tax saving suggestions.'}
            </div>
          )}
          <button
            onClick={() => {
              tabFetched.current.tax = false;
              setTaxAdvice('');
              loadTabAdvice('tax');
            }}
            className="btn-primary" style={{ marginTop: '1rem' }}
            disabled={tabLoading}
          >
            🔄 Refresh Tax Advice
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB: Portfolio Optimizer
      ═══════════════════════════════════════════════ */}
      {activeTab === 'portfolio' && (
        <div className="chart-card">
          <div className="chart-header">💼 AI Portfolio Optimizer</div>
          {tabLoading && !portfolioAdvice ? (
            <AILoadingCard label="portfolio analysis" />
          ) : (
            <div style={{ marginTop: '1rem', lineHeight: '1.8', whiteSpace: 'pre-line', fontSize: '0.95rem', color: 'var(--text-main)', padding: '1.25rem', background: '#f9fafb', borderRadius: '10px' }}>
              {portfolioAdvice || '💡 Click Refresh to get personalized portfolio recommendations.'}
            </div>
          )}
          <button
            onClick={() => {
              tabFetched.current.portfolio = false;
              setPortfolioAdvice('');
              loadTabAdvice('portfolio');
            }}
            className="btn-primary" style={{ marginTop: '1rem' }}
            disabled={tabLoading}
          >
            🔄 Refresh Portfolio Analysis
          </button>
        </div>
      )}
    </div>
  );
};

export default AIAdvisor;
