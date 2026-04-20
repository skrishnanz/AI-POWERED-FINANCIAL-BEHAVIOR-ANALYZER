import React, { useState, useEffect } from 'react';
import api from '../services/api';

const HouseholdSetup = () => {
  const [formData, setFormData] = useState({
    members: '', incomeEarners: '', rent: '', insurance: '', loan: ''
  });
  const [message, setMessage] = useState({ text: '', type: '' });
  const userId = localStorage.getItem('userId');

  useEffect(() => { fetchHousehold(); }, []); // eslint-disable-line

  const fetchHousehold = async () => {
    try {
      const res = await api.get(`/household/${userId}`);
      if (res.data._id) {
        setFormData({
          members:      res.data.members,
          incomeEarners: res.data.incomeEarners,
          rent:         res.data.rent,
          insurance:    res.data.insurance,
          loan:         res.data.loan
        });
      }
    } catch (err) { console.error(err); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/household/setup', { ...formData, userId });
      setMessage({ text: '✅ Household data saved successfully!', type: 'success' });
      setTimeout(() => setMessage({ text: '', type: '' }), 3500);
    } catch (err) {
      setMessage({ text: '❌ Failed to setup household', type: 'error' });
    }
  };

  const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`;

  const summaryRows = [
    { icon: '👥', label: 'Total Members',    value: formData.members || '—',          color: 'var(--primary)' },
    { icon: '💼', label: 'Income Earners',   value: formData.incomeEarners || '—',    color: 'var(--success)' },
    { icon: '🏠', label: 'Monthly Rent',     value: fmt(formData.rent),               color: 'var(--info)' },
    { icon: '🛡️', label: 'Insurance Costs', value: fmt(formData.insurance),           color: 'var(--warning)' },
    { icon: '📋', label: 'Total Loan EMI',   value: fmt(formData.loan),               color: 'var(--danger)' },
  ];

  const totalFixedCosts = Number(formData.rent || 0) + Number(formData.insurance || 0) + Number(formData.loan || 0);

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">🏡 Household Setup</h1>
          <p className="page-subtitle">Configure your household financial baseline</p>
        </div>
        <div className="summary-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
          <div className="card-title">Total Fixed Monthly Costs</div>
          <div className="card-value expense" style={{ fontSize: '1.4rem' }}>{fmt(totalFixedCosts)}</div>
        </div>
      </div>

      {/* Page Layout */}
      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title">⚙️ Update Household Information</div>

          {message.text && (
            <div className={`alert ${message.type}`}>{message.text}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Total Family Members</label>
              <input
                type="number"
                required
                min="1"
                placeholder="e.g. 4"
                value={formData.members}
                onChange={e => setFormData({ ...formData, members: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label>Income Earners</label>
              <input
                type="number"
                required
                min="0"
                placeholder="e.g. 2"
                value={formData.incomeEarners}
                onChange={e => setFormData({ ...formData, incomeEarners: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label>Monthly Rent (Rs. )</label>
              <input
                type="number"
                required
                min="0"
                placeholder="0"
                value={formData.rent}
                onChange={e => setFormData({ ...formData, rent: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label>Total Insurance Cost (Rs. /yr)</label>
              <input
                type="number"
                required
                min="0"
                placeholder="0"
                value={formData.insurance}
                onChange={e => setFormData({ ...formData, insurance: e.target.value })}
              />
            </div>
            <div className="input-group">
              <label>Total Loan EMI (Rs. /mo)</label>
              <input
                type="number"
                required
                min="0"
                placeholder="0"
                value={formData.loan}
                onChange={e => setFormData({ ...formData, loan: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary">
              💾 Save Household Setup
            </button>
          </form>
        </div>

        {/* Current Configuration Panel */}
        <div>
          <div className="table-card">
            <div className="table-card-header">
              <span className="table-card-title">📊 Current Configuration</span>
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th style={{ textAlign: 'right' }}>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {summaryRows.map(row => (
                    <tr key={row.label}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600' }}>
                          <span style={{ fontSize: '1.1rem' }}>{row.icon}</span>
                          <span>{row.label}</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '700', fontSize: '1rem', color: row.color }}>
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: '#f8fafc' }}>
                    <td style={{ padding: '1rem 1.25rem', fontWeight: '700', color: 'var(--text-muted)', fontSize: '0.82rem', textTransform: 'uppercase' }}>
                      Total Fixed Costs
                    </td>
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right', fontWeight: '800', fontSize: '1.1rem', color: 'var(--danger)' }}>
                      {fmt(totalFixedCosts)}<span style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--text-muted)', marginLeft: '4px' }}>/mo + ins</span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Tips Card */}
          <div className="action-card" style={{ marginTop: '1.25rem' }}>
            <h3 style={{ marginBottom: '1rem', fontWeight: '700', color: 'var(--primary)' }}>💡 Financial Tips</h3>
            {[
              'Keep rent below 30% of your monthly income.',
              'Maintain 3–6 months of expenses as an emergency fund.',
              'Avoid total EMIs exceeding 40% of your income.',
              'Review insurance policies annually for better coverage.',
            ].map((tip, i) => (
              <div key={i} className="list-item">
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  <span style={{ color: 'var(--success)', fontWeight: '700', marginRight: '6px' }}>✓</span>
                  {tip}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HouseholdSetup;
