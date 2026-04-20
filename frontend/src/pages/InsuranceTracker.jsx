import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const INS_TYPES = ['Health Insurance', 'Term Life Insurance', 'Vehicle Insurance', 'Property Insurance', 'Travel Insurance'];

const InsuranceTracker = () => {
  const [formData, setFormData]   = useState({ type: '', customType: '', policyType: 'Individual', members: [], premium: '', renewalDate: '', ownedBy: 'Self' });
  const [familyMembers, setFamilyMembers] = useState([]);
  const [insurances, setInsurances] = useState([]);
  const [income, setIncome] = useState([]);
  const [message, setMessage]     = useState({ text: '', type: '' });
  const [editingId, setEditingId] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const userId = localStorage.getItem('userId');

  const fetchInsurances = useCallback(async () => {
    try {
      const [insRes, famRes, incRes] = await Promise.all([
        api.get(`/insurance/${userId}`),
        api.get(`/family/${userId}`),
        api.get(`/income/${userId}`)
      ]);
      setInsurances(insRes.data);
      setFamilyMembers(famRes.data);
      setIncome(incRes.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => { fetchInsurances(); }, [fetchInsurances]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalType = formData.type === 'Other' ? formData.customType : formData.type;
    try {
      if (editingId) {
        await api.put(`/insurance/${editingId}`, { ...formData, type: finalType });
        showMsg('✅ Insurance updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/insurance/add', { ...formData, type: finalType, userId });
        showMsg('✅ Insurance policy saved!');
      }
      setFormData({ type: '', customType: '', policyType: 'Individual', members: [], premium: '', renewalDate: '', ownedBy: 'Self' });
      fetchInsurances();
    } catch (err) {
      showMsg('❌ Failed to save insurance', 'error');
    }
  };

  const handleEdit = (ins) => {
    setEditingId(ins._id);
    const formattedDate = ins.renewalDate
      ? new Date(ins.renewalDate).toISOString().split('T')[0]
      : '';
    const isOther = ins.type && !INS_TYPES.includes(ins.type);
    setFormData({ type: isOther ? 'Other' : ins.type, customType: isOther ? ins.type : '', policyType: ins.policyType || 'Individual', members: ins.members || [], premium: ins.premium, renewalDate: formattedDate, ownedBy: ins.ownedBy || 'Self' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this policy?')) return;
    try {
      await api.delete(`/insurance/${id}`);
      showMsg('🗑️ Insurance deleted successfully!');
      fetchInsurances();
      if (editingId === id) { setEditingId(null); setFormData({ type: '', customType: '', policyType: 'Individual', members: [], premium: '', renewalDate: '', ownedBy: 'Self' }); }
    } catch (err) {
      showMsg('❌ Failed to delete insurance', 'error');
    }
  };

  const totalPremium = insurances.reduce((a, i) => a + Number(i.premium), 0);

  // Days until renewal helper
  const daysUntil = (dateStr) => {
    const diff = new Date(dateStr) - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const renewalStatus = (dateStr) => {
    const days = daysUntil(dateStr);
    if (days < 0)   return { label: 'Expired',    cls: 'danger' };
    if (days <= 30) return { label: `${days}d left`, cls: 'warning' };
    if (days <= 90) return { label: `${days}d left`, cls: 'info' };
    return              { label: `${days}d left`, cls: 'success' };
  };

  const getAiCoverageAnalysis = async () => {
    setAiLoading(true);
    const totalInc = income.reduce((a,c) => a + c.amount, 0);
    try {
      const res = await api.post('/ai/chat', {
        userId,
        message: `I earn Rs. ${totalInc} total. I have ${familyMembers.length} family members. I currently pay Rs. ${totalPremium}/year for insurance. Could you give a very brief (2-3 sentences max) AI evaluation on whether my insurance coverage is adequate or if I should consider term/health insurance?`
      });
      setAiAnalysis(res.data.response);
    } catch (err) {
      console.error(err);
    }
    setAiLoading(false);
  };

  const renewingSoon = insurances.filter(ins => {
    const d = daysUntil(ins.renewalDate);
    return d >= 0 && d <= 30;
  });

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">🛡️ Insurance Tracker</h1>
          <p className="page-subtitle">Monitor your insurance policies and renewal dates</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div className="summary-card info-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Total Policies</div>
            <div className="card-value info" style={{ fontSize: '1.4rem' }}>{insurances.length}</div>
          </div>
          <div className="summary-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Total Premium</div>
            <div className="card-value" style={{ color: 'var(--info)', fontSize: '1.4rem' }}>Rs. {totalPremium.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {renewingSoon.length > 0 && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '0.85rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '12px', color: '#b45309', fontSize: '0.88rem' }}>
          <span style={{ fontSize: '1.2rem' }}>⚠️</span>
          <span><strong>Auto-Alert:</strong> You have {renewingSoon.length} polic{renewingSoon.length > 1 ? 'ies' : 'y'} renewing in the next 30 days! Please prepare for the premium payment.</span>
        </div>
      )}

      {/* AI Analyzer */}
      <div className="action-card" style={{ marginBottom: '1.5rem', borderLeft: '4px solid #8b5cf6' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: aiAnalysis ? '1rem' : '0' }}>
          <div>
            <h4 style={{ color: '#6d28d9', margin: 0 }}>🤖 AI Coverage Analyzer</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Evaluate if your insurance is adequate based on your income and dependents.</p>
          </div>
          <button onClick={getAiCoverageAnalysis} className="btn-secondary" style={{ margin: 0, padding: '0.5rem 1rem', background: '#ede9fe', color: '#5b21b6', border: '1px solid #ddd6fe' }} disabled={aiLoading}>
            {aiLoading ? 'Analyzing...' : 'Evaluate Coverage'}
          </button>
        </div>
        {aiAnalysis && (
          <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', fontSize: '0.88rem', whiteSpace: 'pre-line', color: 'var(--text-main)', border: '1px solid #e2e8f0' }}>
            {aiAnalysis}
          </div>
        )}
      </div>

      {/* Page Layout */}
      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title">
            {editingId ? '✏️ Edit Policy' : '➕ Add New Policy'}
          </div>

          {message.text && (
            <div className={`alert ${message.type}`}>{message.text}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Owned By</label>
              <select value={formData.ownedBy} onChange={e => setFormData({ ...formData, ownedBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Insurance Type</label>
              <select
                required
                value={formData.type && !INS_TYPES.includes(formData.type) ? 'Other' : formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="">Select Type…</option>
                {INS_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                <option value="Other">Other</option>
              </select>
            </div>
            {((formData.type && !INS_TYPES.includes(formData.type)) || formData.type === 'Other') && (
              <div className="input-group fade-in">
                <label>Custom Insurance Type</label>
                <input
                  type="text"
                  required
                  placeholder="Select or type custom option"
                  value={formData.customType}
                  onChange={e => setFormData({ ...formData, customType: e.target.value })}
                />
              </div>
            )}
            <div className="input-group">
              <label>Policy Type</label>
              <select
                required
                value={formData.policyType}
                onChange={e => setFormData({ ...formData, policyType: e.target.value, members: e.target.value === 'Individual' ? [] : formData.members })}
              >
                <option value="Individual">Individual</option>
                <option value="Family">Family Floater</option>
              </select>
            </div>
            {formData.policyType === 'Family' && (
              <div className="input-group">
                <label>Covered Members</label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', padding: '0.5rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                   {['Self', ...familyMembers.map(m=>m.name)].map(name => (
                     <label key={name} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem', cursor: 'pointer', background: '#f8fafc', padding: '0.4rem 0.8rem', borderRadius: '20px', border: '1px solid #cbd5e1' }}>
                       <input 
                         type="checkbox" 
                         checked={formData.members.includes(name)}
                         onChange={(e) => {
                           if(e.target.checked) setFormData({...formData, members: [...formData.members, name]});
                           else setFormData({...formData, members: formData.members.filter(m => m !== name)});
                         }}
                       />
                       {name}
                     </label>
                   ))}
                </div>
              </div>
            )}
            <div className="input-group">
              <label>Annual Premium (Rs. )</label>
              <input
                type="number"
                required
                min="0"
                placeholder="0"
                value={formData.premium}
                onChange={e => setFormData({ ...formData, premium: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label>Renewal Date</label>
              <input
                type="date"
                required
                value={formData.renewalDate}
                onChange={e => setFormData({ ...formData, renewalDate: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary info">
              {editingId ? '💾 Update Policy' : '➕ Add Policy'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setEditingId(null); setFormData({ type: '', customType: '', policyType: 'Individual', members: [], premium: '', renewalDate: '', ownedBy: 'Self' }); }}
              >
                ✕ Cancel Edit
              </button>
            )}
          </form>
        </div>

        {/* Table Card */}
        <div className="table-card">
          <div className="table-card-header">
            <span className="table-card-title">📋 Active Policies</span>
            <span className="record-count">{insurances.length} policies</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Owned By</th>
                  <th>Policy Type</th>
                  <th>Coverage</th>
                  <th>Annual Premium</th>
                  <th>Renewal Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {insurances.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className="empty-state">
                        <div className="empty-state-icon">🛡️</div>
                        <div className="empty-state-text">No insurance policies added yet.</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  insurances.map((ins, idx) => {
                    const status = renewalStatus(ins.renewalDate);
                    return (
                      <tr key={ins._id}>
                        <td className="td-muted">{idx + 1}</td>
                        <td><span className="badge info">{ins.ownedBy || 'Self'}</span></td>
                        <td className="td-bold">{ins.type}</td>
                        <td>
                          <div style={{ fontSize: '0.85rem' }}>
                            <span style={{ fontWeight: 'bold' }}>{ins.policyType || 'Individual'}</span>
                            {ins.policyType === 'Family' && ins.members && ins.members.length > 0 && (
                              <div style={{ color: 'var(--text-muted)', marginTop: '0.2rem' }}>Covering: {ins.members.join(', ')}</div>
                            )}
                          </div>
                        </td>
                        <td className="td-info">Rs. {Number(ins.premium).toLocaleString()}<span className="td-muted">/yr</span></td>
                        <td className="td-muted">
                          {new Date(ins.renewalDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td>
                          <span className={`badge ${status.cls}`}>{status.label}</span>
                        </td>
                        <td>
                          <div className="actions" style={{ justifyContent: 'flex-end' }}>
                            <button onClick={() => handleEdit(ins)} className="btn-icon edit">Edit</button>
                            <button onClick={() => handleDelete(ins._id)} className="btn-icon delete">Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {insurances.length > 0 && (
                <tfoot>
                  <tr style={{ background: '#f8fafc' }}>
                    <td colSpan="4" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Total
                    </td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--info)', fontWeight: '800' }}>
                      Rs. {totalPremium.toLocaleString()}/yr
                    </td>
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

export default InsuranceTracker;
