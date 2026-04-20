import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const LOAN_TYPES = [
  'Home Loan', 'Education Loan', 'Personal Loan',
  'Vehicle Loan', 'Gold Loan', 'Business Loan', 'Other'
];
const COLLATERAL_TYPES = ['', 'Gold', 'Land', 'House', 'Car', 'Bike', 'None'];

const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`;

/* EMI Formula */
const calcEMI = (P, annualRate, months) => {
  if (!P || !annualRate || !months) return 0;
  const r = annualRate / 100 / 12;
  if (r === 0) return P / months;
  return Math.round(P * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1));
};

const EMPTY = { loanType: '', loanAmount: '', interestRate: '', tenure: '', emi: '', remaining: '', assetCollateral: '', takenBy: 'Self' };

const LoanTracker = () => {
  const [formData, setFormData]   = useState(EMPTY);
  const [loans, setLoans]         = useState([]);
  const [income, setIncome]       = useState([]);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [message, setMessage]     = useState({ text: '', type: '' });
  const [editingId, setEditingId] = useState(null);
  const [showPrepay, setShowPrepay] = useState(null);
  const [prepayAmt, setPrepayAmt] = useState('');
  const [prepayResults, setPrepayResults] = useState(null);
  const [aiLoading, setAiLoading] = useState({});
  const [refinanceAdvice, setRefinanceAdvice] = useState({});

  const userId   = localStorage.getItem('userId');
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    try {
      const [lRes, iRes, fRes] = await Promise.all([
        api.get(`/loan/${userId}`),
        api.get(`/income/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setLoans(lRes.data);
      setIncome(iRes.data);
      setFamilyMembers(fRes.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  /* Auto-calculate EMI when loan params change */
  const handleLoanParam = (field, value) => {
    const updated = { ...formData, [field]: value };
    const autoEMI = calcEMI(
      Number(updated.loanAmount),
      Number(updated.interestRate),
      Number(updated.tenure)
    );
    if (autoEMI > 0) updated.emi = String(autoEMI);
    if (updated.loanAmount && !updated.remaining) updated.remaining = updated.loanAmount;
    setFormData(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      loanType:        formData.loanType,
      loanAmount:      Number(formData.loanAmount) || 0,
      interestRate:    Number(formData.interestRate) || 0,
      tenure:          Number(formData.tenure) || 0,
      emi:             Number(formData.emi),
      remaining:       Number(formData.remaining),
      assetCollateral: formData.assetCollateral || '',
      takenBy:         formData.takenBy || 'Self',
    };
    try {
      if (editingId) {
        await api.put(`/loan/${editingId}`, payload);
        showMsg('✅ Loan updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/loan/add', { ...payload, userId });
        showMsg('✅ Loan tracked successfully!');
      }
      setFormData(EMPTY);
      fetchData();
    } catch (err) { showMsg('❌ Failed to save loan', 'error'); }
  };

  const handleEdit = (loan) => {
    setEditingId(loan._id);
    setFormData({
      loanType:        loan.loanType,
      loanAmount:      String(loan.loanAmount || ''),
      interestRate:    String(loan.interestRate || ''),
      tenure:          String(loan.tenure || ''),
      emi:             String(loan.emi),
      remaining:       String(loan.remaining),
      assetCollateral: loan.assetCollateral || '',
      takenBy:         loan.takenBy || 'Self'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this loan?')) return;
    try {
      await api.delete(`/loan/${id}`);
      showMsg('🗑️ Loan deleted!');
      fetchData();
      if (editingId === id) { setEditingId(null); setFormData(EMPTY); }
    } catch (err) { showMsg('❌ Failed to delete loan', 'error'); }
  };

  const handlePayEmi = async (loan) => {
    if (!window.confirm(`Pay EMI of ${fmt(loan.emi)} for ${loan.loanType}?`)) return;
    try {
      const res = await api.post(`/loan/pay-emi/${loan._id}`);
      const { split, newRemaining } = res.data;
      showMsg(`✅ EMI Paid! Principal: ${fmt(split.principal)}, Interest: ${fmt(split.interest)}. Remaining is now ${fmt(newRemaining)}.`);
      fetchData();
    } catch (err) { console.error(err); showMsg('❌ Failed to process EMI payment', 'error'); }
  };

  const calculatePrepayment = (loan) => {
    const extra = Number(prepayAmt);
    if (extra <= 0) return setPrepayResults(null);
    const P = loan.remaining;
    const r = loan.interestRate / 100 / 12;
    const currentEMI = loan.emi;
    const newEMI = currentEMI + extra;

    // Calc original months left:
    const nOrg = Math.log(currentEMI / (currentEMI - P * r)) / Math.log(1 + r);
    const orgTotalInt = (nOrg * currentEMI) - P;

    // Calc new months left:
    const nNew = Math.log(newEMI / (newEMI - P * r)) / Math.log(1 + r);
    const newTotalInt = (nNew * newEMI) - P;

    const savedInt = orgTotalInt - newTotalInt;
    const monthsSaved = nOrg - nNew;

    setPrepayResults({
      savedInterest: savedInt > 0 ? savedInt : 0,
      monthsSaved: monthsSaved > 0 ? monthsSaved : 0,
      newTenure: nNew
    });
  };

  const getRefinanceAdvice = async (loan) => {
    setAiLoading(prev => ({ ...prev, [loan._id]: true }));
    try {
      const res = await api.post('/ai/chat', {
        userId,
        message: `My ${loan.loanType} has an outstanding balance of Rs. ${loan.remaining} at ${loan.interestRate}% interest. Should I refinance or prepay? Briefly give 2 actionable points with emojis.`
      });
      setRefinanceAdvice(prev => ({ ...prev, [loan._id]: res.data.response }));
    } catch(err) {
      console.error(err);
    }
    setAiLoading(prev => ({ ...prev, [loan._id]: false }));
  };

  const totalEMI       = loans.reduce((a, l) => a + Number(l.emi), 0);
  const totalRemaining = loans.reduce((a, l) => a + Number(l.remaining), 0);
  const monthlyIncome  = income.reduce((a, c) => a + c.amount, 0) /
    (new Set(income.map(i => new Date(i.date).getMonth())).size || 1);
  const emiPct         = monthlyIncome > 0 ? (totalEMI / monthlyIncome * 100).toFixed(1) : null;
  const emiRisk        = emiPct !== null && emiPct > 40;

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">🏦 Loan Tracker</h1>
          <p className="page-subtitle">Manage active loans and EMI schedules</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div className="summary-card warning-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Monthly EMI</div>
            <div className="card-value" style={{ color: 'var(--warning)', fontSize: '1.4rem' }}>{fmt(totalEMI)}</div>
            {emiPct && (
              <div className="card-meta" style={{ color: emiRisk ? 'var(--danger)' : 'var(--success)' }}>
                {emiRisk ? '⚠️' : '✅'} {emiPct}% of income
              </div>
            )}
          </div>
          <div className="summary-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Total Remaining</div>
            <div className="card-value" style={{ color: 'var(--danger)', fontSize: '1.4rem' }}>{fmt(totalRemaining)}</div>
          </div>
          <button className="btn-primary" style={{ alignSelf: 'center' }} onClick={() => navigate('/loan/calculator')}>
            🧮 EMI Calculator
          </button>
        </div>
      </div>

      {/* EMI Risk Warning */}
      {emiRisk && (
        <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '10px', padding: '0.85rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '12px', color: '#991b1b', fontSize: '0.88rem' }}>
          <span style={{ fontSize: '1.2rem' }}>⚠️</span>
          <span><strong>Loan Risk: High</strong> — Your total EMI ({fmt(totalEMI)}/mo) is {emiPct}% of income, exceeding the safe 40% limit.</span>
        </div>
      )}

      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title">{editingId ? '✏️ Edit Loan Entry' : '➕ Track New Loan'}</div>
          {message.text && <div className={`alert ${message.type}`}>{message.text}</div>}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Taken By</label>
              <select value={formData.takenBy} onChange={e => setFormData({ ...formData, takenBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Loan Type</label>
              <select required value={formData.loanType}
                onChange={e => setFormData({ ...formData, loanType: e.target.value })}>
                <option value="">Select Type…</option>
                {LOAN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Loan Amount (Rs. )</label>
              <input type="number" min="0" placeholder="e.g. 500000"
                value={formData.loanAmount}
                onChange={e => handleLoanParam('loanAmount', e.target.value)} />
            </div>
            <div className="input-group">
              <label>Interest Rate (% per year)</label>
              <input type="number" min="0" max="36" step="0.1" placeholder="e.g. 8.5"
                value={formData.interestRate}
                onChange={e => handleLoanParam('interestRate', e.target.value)} />
            </div>
            <div className="input-group">
              <label>Tenure (Months)</label>
              <input type="number" min="1" max="360" placeholder="e.g. 60"
                value={formData.tenure}
                onChange={e => handleLoanParam('tenure', e.target.value)} />
            </div>
            <div className="input-group">
              <label>Monthly EMI (Rs. ) <span style={{ color: 'var(--primary)', fontSize: '0.72rem' }}>— auto-calculated</span></label>
              <input type="number" required min="0" placeholder="0"
                value={formData.emi}
                onChange={e => setFormData({ ...formData, emi: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Remaining Balance (Rs. )</label>
              <input type="number" required min="0" placeholder="0"
                value={formData.remaining}
                onChange={e => setFormData({ ...formData, remaining: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Asset Collateral (Optional)</label>
              <select value={formData.assetCollateral}
                onChange={e => setFormData({ ...formData, assetCollateral: e.target.value })}>
                {COLLATERAL_TYPES.map(t => <option key={t} value={t}>{t || 'None'}</option>)}
              </select>
            </div>
            <button type="submit" className="btn-primary warning">
              {editingId ? '💾 Update Loan' : '➕ Track Loan'}
            </button>
            {editingId && (
              <button type="button" className="btn-secondary"
                onClick={() => { setEditingId(null); setFormData(EMPTY); }}>
                ✕ Cancel Edit
              </button>
            )}
          </form>
        </div>

        {/* Table Card */}
        <div className="table-card">
          <div className="table-card-header">
            <span className="table-card-title">📋 Active Loans</span>
            <span className="record-count">{loans.length} loans</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th><th>Taken By</th><th>Loan Type</th><th>Amount</th>
                  <th>Rate</th><th>Monthly EMI</th><th>Remaining</th>
                  <th>Months Left</th><th>Collateral</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loans.length === 0 ? (
                  <tr><td colSpan="9">
                    <div className="empty-state">
                      <div className="empty-state-icon">🎉</div>
                      <div className="empty-state-text">No active loans. You're debt-free!</div>
                    </div>
                  </td></tr>
                ) : loans.map((loan, idx) => {
                  const monthsLeft = loan.emi > 0 ? Math.ceil(loan.remaining / loan.emi) : '—';
                  const loanEmiPct = monthlyIncome > 0 ? (loan.emi / monthlyIncome * 100) : 0;
                  return (
                    <React.Fragment key={loan._id}>
                    <tr>
                      <td className="td-muted">{idx + 1}</td>
                      <td><span className="badge info">{loan.takenBy || 'Self'}</span></td>
                      <td className="td-bold">{loan.loanType}</td>
                      <td>{fmt(loan.loanAmount)}</td>
                      <td className="td-muted">{loan.interestRate ? `${loan.interestRate}%` : '—'}</td>
                      <td>
                        <span style={{ fontWeight: '700', color: loanEmiPct > 40 ? 'var(--danger)' : 'var(--warning)' }}>
                          {fmt(loan.emi)}/mo
                        </span>
                      </td>
                      <td className="td-danger">{fmt(loan.remaining)}</td>
                      <td>{monthsLeft !== '—' ? <span className="badge warning">{monthsLeft} mo</span> : <span className="td-muted">—</span>}</td>
                      <td>{loan.assetCollateral ? <span className="badge info">{loan.assetCollateral}</span> : <span className="td-muted">—</span>}</td>
                      <td>
                        <div className="actions" style={{ justifyContent: 'flex-end' }}>
                          <button onClick={() => handlePayEmi(loan)} className="btn-icon" style={{background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0'}}>💸 Pay EMI</button>
                          <button onClick={() => setShowPrepay(showPrepay === loan._id ? null : loan._id)} className="btn-icon">💡 Insights</button>
                          <button onClick={() => handleEdit(loan)} className="btn-icon edit">Edit</button>
                          <button onClick={() => handleDelete(loan._id)} className="btn-icon delete">Delete</button>
                        </div>
                      </td>
                    </tr>
                    {showPrepay === loan._id && (
                      <tr key={`prepay-${loan._id}`}>
                        <td colSpan="10" style={{ background: '#f8fafc', padding: '1rem' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                            {/* Prepayment Calc */}
                            <div>
                              <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontWeight: 'bold' }}>⚡ Prepayment Calculator</h4>
                              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>How much extra can you pay monthly?</p>
                              <div style={{ display: 'flex', gap: '8px', marginBottom: '0.5rem' }}>
                                <input type="number" value={prepayAmt} onChange={(e) => setPrepayAmt(e.target.value)} placeholder="e.g. 5000" style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border)', flex: 1 }} />
                                <button onClick={() => calculatePrepayment(loan)} className="btn-primary" style={{ margin: 0, padding: '0.5rem 1rem' }}>Calculate</button>
                              </div>
                              {prepayResults && (
                                <div style={{ background: 'var(--success-light)', padding: '0.85rem', borderRadius: '6px', fontSize: '0.85rem' }}>
                                  <strong style={{ color: 'var(--success)' }}>You could save {fmt(prepayResults.savedInterest)} in interest!</strong><br />
                                  <span style={{ color: 'var(--text-main)' }}>Your loan tenure reduces by {Math.floor(prepayResults.monthsSaved)} months.</span>
                                </div>
                              )}
                            </div>
                            {/* Refinance AI */}
                            <div>
                               <h4 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontWeight: 'bold' }}>🤖 AI Refinance Advisor</h4>
                               <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Is {loan.interestRate}% too high? Let AI check.</p>
                               {!refinanceAdvice[loan._id] ? (
                                  <button onClick={() => getRefinanceAdvice(loan)} className="btn-secondary" style={{ margin: 0, padding: '0.5rem 1rem' }}>
                                     {aiLoading[loan._id] ? '⏳ Thinking...' : 'Analyze My Rate'}
                                  </button>
                               ) : (
                                  <div style={{ background: 'var(--primary-light)', padding: '0.85rem', borderRadius: '6px', fontSize: '0.85rem', whiteSpace: 'pre-line' }}>
                                     {refinanceAdvice[loan._id]}
                                  </div>
                               )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                  );
                })}
              </tbody>
              {loans.length > 0 && (
                <tfoot>
                  <tr style={{ background: '#f8fafc', fontWeight: '700' }}>
                    <td colSpan="5" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Totals</td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--warning)', fontWeight: '800' }}>{fmt(totalEMI)}/mo</td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--danger)', fontWeight: '800' }}>{fmt(totalRemaining)}</td>
                    <td colSpan="3" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoanTracker;
