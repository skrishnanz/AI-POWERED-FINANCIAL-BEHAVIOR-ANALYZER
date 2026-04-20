import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const LOAN_TYPES = [
  'Home Loan', 'Education Loan', 'Personal Loan',
  'Vehicle Loan', 'Gold Loan', 'Business Loan', 'Other'
];
const ASSET_TYPES = ['', 'Gold', 'Land', 'House', 'Car', 'Bike', 'Other'];

const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`;

/* EMI Formula: P × r × (1+r)^n / ((1+r)^n − 1) */
const calcEMI = (P, annualRate, months) => {
  if (!P || !annualRate || !months) return 0;
  const r = annualRate / 100 / 12;
  if (r === 0) return P / months;
  return P * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
};

const LoanCalculator = () => {
  const [calc, setCalc] = useState({ loanAmount: '', interestRate: '', tenure: '', assetCollateral: '' });
  const [income, setIncome]   = useState([]);
  const [loans, setLoans]     = useState([]);
  const [assets, setAssets]   = useState([]);
  const userId = localStorage.getItem('userId');

  const fetchData = useCallback(async () => {
    try {
      const [iRes, lRes, aRes] = await Promise.all([
        api.get(`/income/${userId}`),
        api.get(`/loan/${userId}`),
        api.get(`/asset/${userId}`)
      ]);
      setIncome(iRes.data);
      setLoans(lRes.data);
      setAssets(aRes.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ── Calculations ── */
  const emi          = calcEMI(Number(calc.loanAmount), Number(calc.interestRate), Number(calc.tenure));
  const totalPayable = emi * Number(calc.tenure);
  const totalInterest = totalPayable - Number(calc.loanAmount);
  const monthlyIncome = income.reduce((a, c) => a + c.amount, 0) /
    (new Set(income.map(i => new Date(i.date).getMonth())).size || 1);
  const existingEMI   = loans.reduce((a, l) => a + Number(l.emi), 0);
  const totalEMIBurden = existingEMI + emi;
  const emiPct        = monthlyIncome > 0 ? (totalEMIBurden / monthlyIncome * 100) : 0;
  const totalAssets   = assets.reduce((a, c) => a + c.currentValue, 0);

  let eligibility     = 'N/A';
  let eligColor       = '#6b7280';
  let riskLevel       = 'Unknown';
  let riskColor       = '#6b7280';
  let eligMsg         = 'Enter income data to see eligibility.';
  let maxLoan         = 0;

  if (monthlyIncome > 0) {
    maxLoan      = (monthlyIncome * 0.4 - existingEMI) / (Number(calc.interestRate || 9) / 100 / 12) *
      (1 - 1 / Math.pow(1 + (Number(calc.interestRate || 9) / 100 / 12), Number(calc.tenure || 60)));
    maxLoan      = Math.max(0, Math.round(maxLoan));

    if (emiPct <= 30) {
      eligibility = 'Highly Eligible ✅'; eligColor = '#10b981';
      riskLevel   = 'Low Risk';          riskColor = '#10b981';
      eligMsg     = `EMI burden is ${emiPct.toFixed(1)}% of income. Excellent!`;
    } else if (emiPct <= 40) {
      eligibility = 'Eligible 👍';    eligColor = '#0ea5e9';
      riskLevel   = 'Medium Risk';    riskColor = '#f59e0b';
      eligMsg     = `EMI burden is ${emiPct.toFixed(1)}% of income. Manageable but watch spending.`;
    } else if (emiPct <= 55) {
      eligibility = 'Risky ⚠️';      eligColor = '#f59e0b';
      riskLevel   = 'High Risk';     riskColor = '#ef4444';
      eligMsg     = `EMI burden is ${emiPct.toFixed(1)}% of income — exceeds 40% safe limit. Consider smaller loan.`;
    } else {
      eligibility = 'Not Eligible ❌'; eligColor = '#ef4444';
      riskLevel   = 'Very High Risk'; riskColor  = '#ef4444';
      eligMsg     = `EMI burden is ${emiPct.toFixed(1)}% of income. Loan repayment will be very difficult.`;
    }
  }

  const hasCollateral = calc.assetCollateral && calc.assetCollateral !== '';
  const collateralAsset = assets.find(a => a.assetType === calc.assetCollateral);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">🧮 Loan Calculator</h1>
          <p className="page-subtitle">EMI calculation, eligibility check & loan feasibility analysis</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Calculator Form */}
        <div className="form-card">
          <div className="form-title">💰 Loan Parameters</div>
          <div className="input-group">
            <label>Loan Amount (Rs. )</label>
            <input type="number" min="0" placeholder="e.g. 2000000"
              value={calc.loanAmount}
              onChange={e => setCalc({ ...calc, loanAmount: e.target.value })} />
          </div>
          <div className="input-group">
            <label>Annual Interest Rate (%)</label>
            <input type="number" min="0" max="36" step="0.1" placeholder="e.g. 8.5"
              value={calc.interestRate}
              onChange={e => setCalc({ ...calc, interestRate: e.target.value })} />
          </div>
          <div className="input-group">
            <label>Tenure (Months)</label>
            <input type="number" min="1" max="360" placeholder="e.g. 240"
              value={calc.tenure}
              onChange={e => setCalc({ ...calc, tenure: e.target.value })} />
          </div>
          <div className="input-group">
            <label>Asset Collateral (Optional)</label>
            <select value={calc.assetCollateral} onChange={e => setCalc({ ...calc, assetCollateral: e.target.value })}>
              <option value="">None</option>
              {ASSET_TYPES.slice(1).map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* Quick tenure buttons */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
              Quick Tenure
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[12, 24, 36, 60, 120, 180, 240].map(mo => (
                <button key={mo} type="button"
                  onClick={() => setCalc({ ...calc, tenure: String(mo) })}
                  style={{
                    padding: '4px 10px', borderRadius: '6px', fontSize: '0.78rem',
                    border: `1.5px solid ${calc.tenure === String(mo) ? 'var(--primary)' : 'var(--border)'}`,
                    background: calc.tenure === String(mo) ? 'var(--primary-light)' : '#fff',
                    color: calc.tenure === String(mo) ? 'var(--primary)' : 'var(--text-muted)',
                    cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: '600'
                  }}>
                  {mo >= 12 ? `${mo / 12}yr` : `${mo}mo`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* EMI Results */}
          <div className="chart-card">
            <div className="chart-header">📊 EMI Calculation Results</div>
            {emi > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                {[
                  { label: 'Monthly EMI',      value: fmt(Math.round(emi)),          color: '#4f46e5', big: true },
                  { label: 'Total Interest',   value: fmt(Math.round(totalInterest)), color: '#ef4444' },
                  { label: 'Total Repayment',  value: fmt(Math.round(totalPayable)), color: '#f59e0b' },
                ].map(({ label, value, color, big }) => (
                  <div key={label} style={{ textAlign: 'center', padding: '1.25rem', background: '#f8f9ff', borderRadius: '12px', border: `2px solid ${color}20` }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '8px' }}>{label}</div>
                    <div style={{ fontSize: big ? '1.6rem' : '1.2rem', fontWeight: '800', color }}>{value}</div>
                    {label === 'Monthly EMI' && calc.tenure && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        for {calc.tenure} months
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '2rem 0' }}>
                <div className="empty-state-icon">🧮</div>
                <div className="empty-state-text">Enter loan amount, interest rate and tenure to see EMI calculation.</div>
              </div>
            )}
          </div>

          {/* Eligibility Card */}
          <div className="chart-card">
            <div className="chart-header">🏦 Loan Eligibility & Risk Assessment</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ padding: '1rem', borderRadius: '12px', background: `${eligColor}15`, border: `2px solid ${eligColor}30`, textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '8px' }}>Eligibility</div>
                <div style={{ fontSize: '1.1rem', fontWeight: '800', color: eligColor }}>{eligibility}</div>
              </div>
              <div style={{ padding: '1rem', borderRadius: '12px', background: `${riskColor}15`, border: `2px solid ${riskColor}30`, textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: '8px' }}>Risk Level</div>
                <div style={{ fontSize: '1.1rem', fontWeight: '800', color: riskColor }}>{riskLevel}</div>
              </div>
            </div>

            <div style={{ padding: '0.75rem 1rem', background: `${eligColor}10`, borderRadius: '10px', borderLeft: `3px solid ${eligColor}`, fontSize: '0.87rem', color: 'var(--text-main)', marginBottom: '1rem' }}>
              {eligMsg}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
              {[
                { label: 'Monthly Income',    value: fmt(Math.round(monthlyIncome)),   c: '#10b981' },
                { label: 'Existing EMI',      value: fmt(existingEMI),                  c: '#f59e0b' },
                { label: 'New EMI',           value: emi > 0 ? fmt(Math.round(emi)) : '—', c: '#4f46e5' },
                { label: 'Total EMI Burden',  value: emi > 0 ? `${emiPct.toFixed(1)}% of income` : '—', c: emiPct > 40 ? '#ef4444' : '#10b981' },
                { label: 'Max Safe Loan',     value: maxLoan > 0 ? fmt(maxLoan) : '—', c: '#0ea5e9' },
                { label: 'Total Asset Value', value: fmt(totalAssets),                  c: '#8b5cf6' },
              ].map(({ label, value, c }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0.75rem', background: '#f8f9ff', borderRadius: '8px', fontSize: '0.84rem' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>{label}</span>
                  <span style={{ fontWeight: '800', color: c }}>{value}</span>
                </div>
              ))}
            </div>

            {/* Collateral Info */}
            {hasCollateral && (
              <div style={{ marginTop: '1rem', padding: '0.85rem 1rem', background: 'var(--primary-light)', borderRadius: '10px', fontSize: '0.87rem' }}>
                <div style={{ fontWeight: '700', color: 'var(--primary)', marginBottom: '4px' }}>
                  🏦 Collateral: {calc.assetCollateral}
                </div>
                {collateralAsset ? (
                  <div style={{ color: 'var(--text-muted)' }}>
                    Asset found in portfolio: <strong>{collateralAsset.assetName}</strong> — Current Value: <strong style={{ color: '#10b981' }}>{fmt(collateralAsset.currentValue)}</strong>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-muted)' }}>
                    No {calc.assetCollateral} found in your asset portfolio. Add it in the Assets section.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* EMI Breakdown timeline */}
          {emi > 0 && calc.tenure && (
            <div className="chart-card">
              <div className="chart-header">📅 Repayment Breakdown</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
                {[1, 3, 5, 10].filter(y => y * 12 <= Number(calc.tenure)).map(yr => {
                  const paidEMI = emi * yr * 12;
                  const approxInterest = totalInterest * (yr * 12 / Number(calc.tenure));
                  const approxPrincipal = paidEMI - approxInterest;
                  return (
                    <div key={yr} style={{ textAlign: 'center', padding: '0.85rem', background: '#f8f9ff', borderRadius: '10px' }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>After {yr} yr{yr > 1 ? 's' : ''}</div>
                      <div style={{ fontWeight: '800', color: '#4f46e5', fontSize: '1rem', marginBottom: '2px' }}>
                        {fmt(Math.round(paidEMI))}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>total paid</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoanCalculator;
