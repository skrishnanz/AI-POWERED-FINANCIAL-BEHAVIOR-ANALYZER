import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const InvestmentTracker = () => {
  const [investments, setInvestments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // AI Form State
  const [aiForm, setAiForm] = useState({ risk: 'Medium', goal: 'Wealth Building' });
  const [aiPlan, setAiPlan] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [financials, setFinancials] = useState({ income: 0, expense: 0, savings: 0 });
  const [autoInvestLoading, setAutoInvestLoading] = useState(false);

  // Manual Form State
  const [formData, setFormData] = useState({
    investmentType: 'Mutual Funds', amount: '', expectedReturn: '', riskLevel: 'Medium'
  });
  
  const userId = localStorage.getItem('userId');

  useEffect(() => { 
    fetchData(); 
  }, []); // eslint-disable-line

  const fetchData = async () => {
    try {
      const [invRes, iRes, eRes, lRes, insRes] = await Promise.all([
        api.get(`/investment/${userId}`),
        api.get(`/income/${userId}`),
        api.get(`/expense/${userId}`),
        api.get(`/loan/${userId}`),
        api.get(`/insurance/${userId}`)
      ]);
      setInvestments(invRes.data);

      // Calc monthly averages for AI
      const inc = iRes.data;
      const exp = eRes.data;
      const mthsInc = new Set(inc.map(i => new Date(i.date).getMonth())).size || 1;
      const mthsExp = new Set(exp.map(e => new Date(e.date).getMonth())).size || 1;
      
      const avgInc = Math.round(inc.reduce((a, c) => a + c.amount, 0) / mthsInc);
      const avgExpRaw = Math.round(exp.reduce((a, c) => a + c.amount, 0) / mthsExp);
      const totalEMI = lRes.data.reduce((a, c) => a + Number(c.emi || 0), 0);
      const monthlyIns = Math.round(insRes.data.reduce((a, c) => a + Number(c.premium || 0), 0) / 12);
      
      const finalExp = avgExpRaw + totalEMI + monthlyIns;
      const sav = avgInc - finalExp;

      setFinancials({ income: avgInc, expense: finalExp, savings: sav });
    } catch (err) { console.error('Error fetching data', err); }
    setLoading(false);
  };

  const generateAiPlan = async (e) => {
    e.preventDefault();
    setIsGenerating(true);
    try {
      const payload = {
        income: financials.income,
        expense: financials.expense,
        savings: financials.savings,
        risk: aiForm.risk,
        goal: aiForm.goal
      };
      const res = await api.post('/ai/investment-plan', payload);
      setAiPlan(res.data);
    } catch(err) {
      console.error(err);
      alert("Failed to generate AI plan. Check backend logs.");
    }
    setIsGenerating(false);
  };

  const handleAutoInvest = async () => {
    if (financials.savings <= 0) return alert('No available savings to auto-invest!');
    setAutoInvestLoading(true);
    try {
      const res = await api.post('/ai/chat', {
        userId,
        message: `I have Rs. ${financials.savings}/mo remaining balance. Act as an Auto-Invest bot. Suggest exactly ONE generic mutual fund or stock (e.g., Nifty 50 Index Fund) and an expected return rate (e.g. 12).  Return exactly a JSON like this, no markdown: {"type": "Mutual Funds", "expectedReturn": 12, "risk": "Medium"}`
      });
      let raw = res.data.response.trim();
      if(raw.startsWith('```')) {
         raw = raw.replace(/```json/g,'').replace(/```/g,'').trim();
      }
      const p = JSON.parse(raw);
      setFormData({
         investmentType: p.type || 'Mutual Funds',
         amount: financials.savings,
         expectedReturn: String(p.expectedReturn || 12),
         riskLevel: p.risk || 'Medium'
      });
      alert(`Auto-fill complete! AI suggested ${p.type} with ~${p.expectedReturn}% return.`);
    } catch(err) {
      console.error('Auto-invest failed', err);
      // Fallback
      setFormData({ investmentType: 'Mutual Funds', amount: financials.savings, expectedReturn: '12', riskLevel: 'Medium' });
    }
    setAutoInvestLoading(false);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      if (!formData.amount || !formData.expectedReturn) return alert("Please fill amount and expected return");
      await api.post('/investment', { ...formData, userId, amount: Number(formData.amount), expectedReturn: Number(formData.expectedReturn) });
      setFormData({ ...formData, amount: '', expectedReturn: '' });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/investment/${id}`);
      fetchData();
    } catch (err) { console.error(err); }
  };

  const TYPES = ['Stocks', 'Mutual Funds', 'PPF', 'FD', 'Crypto', 'Bonds', 'Real Estate'];
  const RISKS = ['Low', 'Medium', 'High'];
  const totalInvested = investments.reduce((sum, item) => sum + item.amount, 0);

  // AI chart data
  const aiChartData = aiPlan ? {
    labels: ['Low Risk', 'Medium Risk', 'High Risk'],
    datasets: [{
      data: [aiPlan.distribution.Low, aiPlan.distribution.Medium, aiPlan.distribution.High],
      backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
      borderWidth: 0
    }]
  } : null;

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🤖 AI Investment Tracker</h1>
          <p className="page-subtitle">Get personalized investment advice based on your real financial data</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button onClick={handleAutoInvest} disabled={autoInvestLoading || financials.savings <= 0} className="btn-primary" style={{ height: 'fit-content', padding: '0.75rem 1.25rem', margin: 0, borderRadius: '50px', background: 'linear-gradient(90deg, #10b981, #059669)' }}>
             {autoInvestLoading ? '⏳ AI Thinking...' : '⚡ Auto-Invest Magic'}
          </button>
          <div className="stat-pill" style={{ background: 'rgba(79,70,229,0.1)', color: '#4f46e5', border: '1px solid rgba(79,70,229,0.3)' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase' }}>Available Savings</span>
            <span style={{ fontSize: '1.2rem', fontWeight: '800' }}>Rs. {financials.savings.toLocaleString()}/mo</span>
          </div>
          <div className="stat-pill" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase' }}>Total Invested</span>
            <span style={{ fontSize: '1.2rem', fontWeight: '800' }}>Rs. {totalInvested.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginBottom: '2rem' }}>
        {/* AI PLANNER FORM */}
        <div className="card" style={{ borderTop: '4px solid #8b5cf6' }}>
          <h3 style={{ marginBottom: '1rem', color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '6px' }}>
             Start AI Planner
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            We'll analyze your {financials.income ? `Rs. ${financials.income.toLocaleString()}` : '...'} income and {financials.expense ? `Rs. ${financials.expense.toLocaleString()}` : '...'} expenses to map out the perfect path for you!
          </p>
          <form onSubmit={generateAiPlan} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div className="form-group">
                <label>Investment Goal</label>
                <select className="form-control" value={aiForm.goal} onChange={e=>setAiForm({...aiForm, goal: e.target.value})}>
                   <option>Wealth Building</option>
                   <option>Retirement (Long term)</option>
                   <option>House/Car (Medium term)</option>
                   <option>Emergency/Vacation (Short term)</option>
                </select>
             </div>
             <div className="form-group">
                <label>Risk Preference</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {['Low', 'Medium', 'High'].map(r => (
                    <label key={r} style={{ flex: 1, padding: '10px', background: aiForm.risk === r ? '#f3e8ff' : '#f8fafc', border: `2px solid ${aiForm.risk === r ? '#a855f7' : '#e2e8f0'}`, borderRadius: '8px', cursor: 'pointer', textAlign: 'center', fontWeight: 'bold', color: aiForm.risk === r ? '#7e22ce' : '#64748b' }}>
                      <input type="radio" name="risk" value={r} checked={aiForm.risk === r} onChange={(e)=>setAiForm({...aiForm, risk: e.target.value})} style={{ display: 'none' }} />
                      {r}
                    </label>
                  ))}
                </div>
             </div>
             <button type="submit" disabled={isGenerating || financials.income === 0} className="btn-primary" style={{ background: 'linear-gradient(135deg, #8b5cf6, #c084fc)', border: 'none', padding: '12px' }}>
                {isGenerating ? '⏳ Analyzing Finances...' : '✨ Generate AI Investment Plan'}
             </button>
          </form>
        </div>

        {/* AI PLAN DISPLAY */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
           {aiPlan ? (
             <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 300px' }}>
                  <h3 style={{ fontSize: '1.3rem', marginBottom: '0.2rem', color: 'var(--text-main)' }}>Your Custom Blueprint 🚀</h3>
                  <div style={{ fontSize: '0.9rem', color: 'var(--success)', fontWeight: 'bold', marginBottom: '1.5rem' }}>Expected Return: ~{aiPlan.expectedReturn}% p.a.</div>
                  
                  <div style={{ background: 'var(--primary-light)', padding: '1rem', borderRadius: '10px', color: 'var(--primary)', marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Suggested Monthly SIP</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: '900' }}>Rs. {(aiPlan.monthlyInvestment).toLocaleString()}</div>
                  </div>

                  <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>{aiPlan.plan}</p>
                </div>
                
                <div style={{ flex: '1 1 250px', background: '#f8fafc', padding: '1rem', borderRadius: '12px' }}>
                  <h4 style={{ marginBottom: '1rem', textAlign: 'center' }}>Allocation by Risk</h4>
                  <div style={{ height: '180px', display: 'flex', justifyContent: 'center' }}>
                     <Doughnut data={aiChartData} options={{ maintainAspectRatio: false, cutout: '70%', plugins: { legend: { position: 'right' } } }} />
                  </div>
                </div>

                <div style={{ flex: '1 1 100%', display: 'flex', gap: '1rem', marginTop: '1rem', overflowX: 'auto', paddingBottom: '10px' }}>
                  {['Low', 'Medium', 'High'].map(r => {
                     const alloc = aiPlan.allocations[r];
                     if(!alloc || alloc.amount === 0) return null;
                     const colors = { Low: '#10b981', Medium: '#f59e0b', High: '#ef4444' };
                     return (
                        <div key={r} style={{ flex: 1, minWidth: '200px', borderTop: `4px solid ${colors[r]}`, background: '#fff', padding: '1rem', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                           <h4 style={{ color: colors[r], margin: '0 0 5px 0' }}>{r} Risk</h4>
                           <div style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '10px' }}>Rs. {alloc.amount.toLocaleString()}/mo</div>
                           <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Instruments:</div>
                           <ul style={{ margin: '5px 0 0 15px', padding: 0, fontSize: '0.85rem' }}>
                             {alloc.instruments.map(inst => <li key={inst}>{inst}</li>)}
                           </ul>
                        </div>
                     );
                  })}
                </div>
             </div>
           ) : (
             <div className="empty-state" style={{ height: '100%', minHeight: '300px' }}>
                <div className="empty-state-icon">🪄</div>
                <div className="empty-state-text">Tell us your goals and we'll craft the perfect investment strategy for you using AI.</div>
             </div>
           )}
        </div>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: 'minmax(300px, 350px) 1fr', alignItems: 'start' }}>
        
        {/* ADD INVESTMENT FORM */}
        <div className="card" style={{ position: 'sticky', top: '20px' }}>
          <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.4rem' }}>➕</span> Manual Tracking
          </h3>
          <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label>Investment Type</label>
              <select className="form-control" value={formData.investmentType} onChange={e => setFormData({...formData, investmentType: e.target.value})}>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Amount Invested Total (Rs. )</label>
              <input type="number" className="form-control" placeholder="0" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Expected Annual Return (%)</label>
              <input type="number" className="form-control" placeholder="e.g. 12" value={formData.expectedReturn} onChange={e => setFormData({...formData, expectedReturn: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Risk Level</label>
              <select className="form-control" value={formData.riskLevel} onChange={e => setFormData({...formData, riskLevel: e.target.value})}>
                {RISKS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem', width: '100%' }}>
              ➕ Save Holding
            </button>
          </form>
        </div>

        {/* INVESTMENTS LIST */}
        <div className="card">
          <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'space-between' }}>
            <span><span style={{ fontSize: '1.4rem' }}>📋</span> My Actual Portfolio</span>
            <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-muted)', background: '#f3f4f6', padding: '4px 12px', borderRadius: '50px' }}>
              {investments.length} assets
            </span>
          </h3>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>Loading...</div>
          ) : investments.length === 0 ? (
            <div className="empty-state" style={{ padding: '4rem 0' }}>
              <div className="empty-state-icon">📉</div>
              <div className="empty-state-text">No active investments tracked yet.</div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Risk</th>
                    <th>Total Capital</th>
                    <th>Est. Return</th>
                    <th>Est. 1Yr Profit</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {investments.map((inv) => {
                    const profit1y = (inv.amount * (inv.expectedReturn / 100));
                    const badgeColor = inv.riskLevel === 'Low' ? '#10b981' : inv.riskLevel === 'Medium' ? '#f59e0b' : '#ef4444';
                    return (
                      <tr key={inv._id}>
                        <td style={{ fontWeight: '600' }}>{inv.investmentType}</td>
                        <td>
                          <span style={{ background: `${badgeColor}15`, color: badgeColor, padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700' }}>
                            {inv.riskLevel}
                          </span>
                        </td>
                        <td style={{ fontWeight: '700', color: 'var(--text-main)' }}>Rs. {inv.amount.toLocaleString()}</td>
                        <td style={{ fontWeight: '600', color: 'var(--primary)' }}>{inv.expectedReturn}%</td>
                        <td style={{ fontWeight: '700', color: 'var(--success)' }}>+Rs. {profit1y.toLocaleString()}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button onClick={() => handleDelete(inv._id)} className="btn-icon delete" title="Delete Investment">🗑️</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvestmentTracker;
