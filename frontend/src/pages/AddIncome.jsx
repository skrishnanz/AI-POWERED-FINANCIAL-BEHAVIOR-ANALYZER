import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Title, Tooltip, Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const INCOME_SOURCES = [
  'Salary', 'Freelance', 'Business', 'Investment Returns',
  'Rental Income', 'Pension', 'Bonus', 'Dividend', 'Interest', 'Other'
];

const INCOME_CATEGORIES = [
  'Salary', 'Business', 'Freelance', 'Rental', 'Investment', 'Bonus', 'Pension', 'Other'
];

// Auto-map source → category
const sourceToCategory = (source) => {
  if (['Salary','Pension','Bonus'].includes(source)) return source;
  if (['Freelance'].includes(source)) return 'Freelance';
  if (['Business'].includes(source)) return 'Business';
  if (['Investment Returns','Dividend','Interest'].includes(source)) return 'Investment';
  if (['Rental Income'].includes(source)) return 'Rental';
  return 'Other';
};

const AddIncome = () => {
  const today = new Date().toISOString().split('T')[0];
  const [formData, setFormData] = useState({ name: '', earnedBy: 'Self', earnerId: '', source: '', customSource: '', category: 'Other', amount: '', date: today });
  const [incomes, setIncomes] = useState([]);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [editingId, setEditingId] = useState(null);
  const userId = localStorage.getItem('userId');
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);

  const fetchIncomes = useCallback(async () => {
    try {
      const [res, famRes] = await Promise.all([
        api.get(`/income/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setIncomes(res.data);
      setFamilyMembers(famRes.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => {
    if (!userId) navigate('/auth');
    fetchIncomes();
  }, [userId, navigate, fetchIncomes]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const emptyForm = { name: '', earnedBy: 'Self', earnerId: '', source: '', customSource: '', category: 'Other', amount: '', date: today };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalSource = formData.source === 'Other' ? formData.customSource : formData.source;
    const finalCategory = formData.category || sourceToCategory(finalSource);
    try {
      if (editingId) {
        await api.put(`/income/${editingId}`, { ...formData, source: finalSource, category: finalCategory });
        showMsg('✅ Income updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/income/add', { ...formData, source: finalSource, category: finalCategory, userId });
        showMsg('✅ Income added successfully!');
      }
      setFormData(emptyForm);
      fetchIncomes();
    } catch (err) {
      showMsg('❌ Failed to save income', 'error');
    }
  };

  const handleScanReceipt = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsScanning(true);
    showMsg('📸 Scanning document...', 'info');

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target.result.split(',')[1];
      try {
        const res = await api.post('/ai/extract-receipt', { 
          imageBase64: base64, 
          mimeType: file.type 
        });
        
        const data = res.data;
        const validSources = ['Salary', 'Freelance', 'Business', 'Investment Returns', 'Rental Income', 'Pension', 'Bonus', 'Dividend', 'Interest', 'Other'];
        
        // Let's assume the OCR "name" matches the source payer, or if category resembles source.
        let detectedSource = validSources.find(s => s.toLowerCase() === (data.category||'').toLowerCase());
        
        setFormData(prev => ({
          ...prev,
          amount: data.amount || prev.amount,
          date: data.date || prev.date,
          earnedBy: data.name || prev.earnedBy,
          source: detectedSource ? detectedSource : 'Other',
          customSource: !detectedSource ? (data.category || data.name || '') : ''
        }));

        showMsg('✅ Scan successful! Data autofilled.');
      } catch (err) {
        showMsg('❌ Scan failed. Please enter manually.', 'error');
      } finally {
        setIsScanning(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleEdit = (inc) => {
    setEditingId(inc._id);
    const knownSources = ['Salary', 'Business', 'Freelance', 'Investment Returns', 'Rental Income', 'Pension', 'Bonus', 'Dividend', 'Interest'];
    const isOther = !knownSources.includes(inc.source);
    setFormData({
      name: inc.name || '',
      earnedBy: inc.earnedBy || 'Self',
      earnerId: inc.earnerId || '',
      source: isOther ? 'Other' : inc.source,
      customSource: isOther ? inc.source : '',
      category: inc.category || sourceToCategory(inc.source) || 'Other',
      amount: inc.amount,
      date: inc.date ? new Date(inc.date).toISOString().split('T')[0] : today
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this income?')) return;
    try {
      await api.delete(`/income/${id}`);
      showMsg('🗑️ Income deleted successfully!');
      fetchIncomes();
      if (editingId === id) { setEditingId(null); setFormData(emptyForm); }
    } catch (err) {
      showMsg('❌ Failed to delete income', 'error');
    }
  };

  const totalIncome = incomes.reduce((a, c) => a + c.amount, 0);

  /* ── Income by Earner ── */
  const earnerMap = incomes.reduce((acc, inc) => {
    const name = inc.earnedBy || 'Self';
    acc[name] = (acc[name] || 0) + inc.amount;
    return acc;
  }, {});
  const earnerNames = Object.keys(earnerMap);
  const earnerAmounts = Object.values(earnerMap);
  const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6'];

  const barData = {
    labels: earnerNames,
    datasets: [{
      label: 'Income (Rs. )',
      data: earnerAmounts,
      backgroundColor: earnerNames.map((_, i) => COLORS[i % COLORS.length]),
      borderRadius: 8,
      borderWidth: 0,
    }]
  };
  const barOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { ticks: { callback: v => `Rs. ${(v / 1000).toFixed(0)}K` } } }
  };

  const sourceIsCustom = formData.source && !INCOME_SOURCES.includes(formData.source);

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">💰 Income Tracker</h1>
          <p className="page-subtitle">Record all income sources — support multiple earners</p>
        </div>
        <div className="summary-card income-card" style={{ padding: '1rem 1.5rem', margin: 0, minWidth: '180px', textAlign: 'right' }}>
          <div className="card-title">Total Income</div>
          <div className="card-value income">Rs. {totalIncome.toLocaleString()}</div>
        </div>
      </div>

      {/* Income by Earner Chart */}
      {earnerNames.length > 1 && (
        <div className="chart-card" style={{ marginBottom: '1.5rem' }}>
          <div className="chart-header">👨‍👩‍👧 Income by Earner</div>
          <div style={{ height: '220px' }}>
            <Bar data={barData} options={barOpts} />
          </div>
        </div>
      )}

      {/* Page Layout */}
      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{editingId ? '✏️ Edit Income Entry' : '➕ Add New Income'}</span>
            
            <div style={{ position: 'relative' }}>
              <input type="file" accept="image/*" onChange={handleScanReceipt} style={{ opacity: 0, position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', cursor: 'pointer' }} />
              <button type="button" className="btn-secondary" style={{ padding: '0.45rem 0.8rem', fontSize: '0.85rem' }} disabled={isScanning}>
                {isScanning ? '⏳ Scanning...' : '📸 Scan Bill/Payslip'}
              </button>
            </div>
          </div>

          {message.text && (
            <div className={`alert ${message.type}`}>{message.text}</div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Earner Name */}
            <div className="input-group">
              <label>Earner</label>
              <select
                value={formData.earnerId || formData.earnedBy}
                onChange={e => {
                  if (e.target.value === 'Self') {
                    setFormData({ ...formData, earnedBy: 'Self', earnerId: '' });
                  } else if (e.target.value === 'add_new') {
                    navigate('/profile'); // or wherever Add Member is located
                  } else {
                    const mem = familyMembers.find(m => m._id === e.target.value);
                    if (mem) setFormData({ ...formData, earnedBy: mem.name, earnerId: mem._id });
                  }
                }}
              >
                <option value="Self">Self</option>
                {familyMembers.map(m => (
                  <option key={m._id} value={m._id}>{m.name} ({m.relation})</option>
                ))}
                <option value="add_new">+ Add Member</option>
              </select>
            </div>

            <div className="input-group">
              <label>Income Name</label>
              <input type="text" placeholder="e.g. April Salary, Freelance project" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            </div>

            {/* Category dropdown */}
            <div className="input-group">
              <label>Category</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              >
                {INCOME_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Source dropdown */}
            <div className="input-group">
              <label>Income Source</label>
              <select
                required
                value={sourceIsCustom ? 'Other' : formData.source}
                onChange={e => setFormData({ ...formData, source: e.target.value, category: sourceToCategory(e.target.value) })}
              >
                <option value="">Select Source…</option>
                {INCOME_SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {(formData.source === 'Other' || sourceIsCustom) && (
              <div className="input-group">
                <label>Custom Source</label>
                <input
                  type="text"
                  required
                  placeholder="Select or type custom option"
                  value={formData.customSource}
                  onChange={e => setFormData({ ...formData, customSource: e.target.value })}
                />
              </div>
            )}

            {/* Amount */}
            <div className="input-group">
              <label>Amount (Rs. )</label>
              <input
                type="number"
                required
                min="0"
                placeholder="0"
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: e.target.value })}
              />
            </div>

            {/* Date */}
            <div className="input-group">
              <label>Date</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
              />
            </div>

            <button type="submit" className="btn-primary success">
              {editingId ? '💾 Update Income' : '➕ Add Income'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setEditingId(null); setFormData(emptyForm); }}
              >
                ✕ Cancel Edit
              </button>
            )}
          </form>
        </div>

        {/* Table Card */}
        <div className="table-card">
          <div className="table-card-header">
            <span className="table-card-title">📋 Income Records</span>
            <span className="record-count">{incomes.length} records</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Earner</th>
                  <th>Category</th>
                  <th>Source</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incomes.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className="empty-state">
                        <div className="empty-state-icon">📭</div>
                        <div className="empty-state-text">No income records yet. Add your first entry!</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  incomes.map((inc, idx) => (
                    <tr key={inc._id}>
                      <td className="td-muted">{idx + 1}</td>
                      <td>
                        <span className="badge info">{inc.earnedBy || 'Self'}</span>
                      </td>
                      <td><span className="badge" style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>{inc.category || 'Other'}</span></td>
                      <td className="td-bold">{inc.name || inc.source} <br/><span style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>{inc.source}</span></td>
                      <td className="td-muted">
                        {new Date(inc.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="td-success">+Rs. {inc.amount.toLocaleString()}</td>
                      <td>
                        <div className="actions" style={{ justifyContent: 'flex-end' }}>
                          <button onClick={() => handleEdit(inc)} className="btn-icon edit">Edit</button>
                          <button onClick={() => handleDelete(inc._id)} className="btn-icon delete">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {incomes.length > 0 && (
                <tfoot>
                  <tr style={{ background: '#f8fafc', fontWeight: '700' }}>
                    <td colSpan="4" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Total</td>
                    <td style={{ padding: '1rem 1.25rem', color: 'var(--success)', fontWeight: '800' }}>
                      +Rs. {totalIncome.toLocaleString()}
                    </td>
                    <td />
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

export default AddIncome;
