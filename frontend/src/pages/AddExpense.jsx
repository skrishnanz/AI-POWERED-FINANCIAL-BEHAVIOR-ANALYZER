import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const BASE_CATEGORIES = [
  'Food & Dining', 'Rent & Utilities', 'Travel & Transport',
  'Shopping', 'Bills & Fees', 'Healthcare', 'Entertainment', 'Other'
];

const EDU_CATEGORIES = [
  'Tuition Fees', 'School Fees', 'Transport Fees', 'Education Other'
];




const AddExpense = () => {
  const today = new Date().toISOString().split('T')[0];
  const [formData, setFormData] = useState({ name: '', category: '', customCategory: '', amount: '', date: today, member: '', memberId: '', type: 'PERSONAL', paidBy: 'Self', note: '', isRecurring: false });
  const [expenses, setExpenses] = useState([]);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [editingId, setEditingId] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const userId = localStorage.getItem('userId');
  const navigate = useNavigate();

  const isEduCategory = EDU_CATEGORIES.includes(formData.category);

  const children = familyMembers.filter(m => ['Son', 'Daughter'].includes(m.relation));

  const fetchData = useCallback(async () => {
    try {
      const [expRes, famRes] = await Promise.all([
        api.get(`/expense/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setExpenses(expRes.data);
      setFamilyMembers(famRes.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => {
    if (!userId) navigate('/auth');
    fetchData();
  }, [userId, navigate, fetchData]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const handleCategoryChange = (cat) => {
    // Clear child selection if switching away from education category
    const newIsEdu = EDU_CATEGORIES.includes(cat);
    setFormData(f => ({
      ...f,
      category: cat,
      member: newIsEdu ? f.member : '',
      memberId: newIsEdu ? f.memberId : ''
    }));
  };

  const handleChildSelect = (childId) => {
    const child = familyMembers.find(m => m._id === childId);
    setFormData(f => ({
      ...f,
      memberId: childId,
      member: child ? child.name : ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalCategory = formData.category === 'Other' ? formData.customCategory : formData.category;
    const payload = {
      category: finalCategory,
      name: formData.name,
      amount: Number(formData.amount),
      date: formData.date,
      member: formData.type === 'FAMILY' ? undefined : (formData.member || undefined),
      memberId: formData.type === 'FAMILY' ? undefined : (formData.memberId || undefined),
      type: formData.type,
      paidBy: formData.paidBy,
      note: formData.note,
      isRecurring: formData.isRecurring
    };
    try {
      if (editingId) {
        await api.put(`/expense/${editingId}`, payload);
        showMsg('✅ Expense updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/expense/add', { ...payload, userId });
        showMsg('✅ Expense added successfully!');
      }
      setFormData({ name: '', category: '', customCategory: '', amount: '', date: today, member: '', memberId: '', type: 'PERSONAL', paidBy: 'Self', note: '', isRecurring: false });
      fetchData();
    } catch (err) {
      showMsg('❌ Failed to save expense', 'error');
    }
  };

  const handleEdit = (exp) => {
    setEditingId(exp._id);
    const isOther = !['Grocery', 'Rent', 'Electricity', 'Water', 'Internet', 'Medical', 'Insurance', 'Loan EMI', 'Education', 'Travel', 'Shopping', 'Food & Dining'].includes(exp.category);
    setFormData({
      category: isOther ? 'Other' : exp.category,
      customCategory: isOther ? exp.category : '',
      name: exp.name || '',
      amount: exp.amount,
      date: exp.date ? new Date(exp.date).toISOString().split('T')[0] : today,
      member: exp.member || '',
      memberId: exp.memberId || '',
      type: exp.type || 'PERSONAL',
      paidBy: exp.paidBy || 'Self',
      note: exp.note || '',
      isRecurring: exp.isRecurring || false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    try {
      await api.delete(`/expense/${id}`);
      showMsg('🗑️ Expense deleted successfully!');
      fetchData();
      if (editingId === id) {
        setEditingId(null);
        setFormData({ name: '', category: '', customCategory: '', amount: '', date: today, member: '', memberId: '', type: 'PERSONAL', paidBy: 'Self', note: '', isRecurring: false });
      }
    } catch (err) {
      showMsg('❌ Failed to delete expense', 'error');
    }
  };

  const handleVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return showMsg('❌ Voice input not supported in this browser.', 'error');
    
    setIsListening(true);
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.onresult = async (event) => {
      setIsListening(false);
      const text = event.results[0][0].transcript;
      showMsg(`🎙️ Heard: "${text}"... analyzing`, 'info');
      try {
        const res = await api.post('/ai/extract-receipt', { text });
        const { name, amount, category, date, note } = res.data;
        if (amount) setFormData(f => ({ ...f, name: name || f.name, amount, category: category || f.category, date: date || f.date, note: note || f.note || text }));
        showMsg('✅ Voice expense applied!');
      } catch(err) { showMsg('❌ Voice parsing failed', 'error'); }
    };
    recognition.onerror = () => { setIsListening(false); showMsg('❌ Voice recognition error', 'error'); };
    recognition.start();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result.split(',')[1];
      try {
        showMsg('📸 Scanning receipt...', 'info');
        const res = await api.post('/ai/extract-receipt', { imageBase64: base64String, mimeType: file.type });
        const { name, amount, category, date, note } = res.data;
        if (amount) setFormData(f => ({ ...f, name: name || f.name, amount, category: category || f.category, date: date || f.date, note: note || f.note }));
        showMsg('✅ Receipt scanned successfully!');
      } catch (err) {
        showMsg('❌ Scan failed', 'error');
      }
      setIsUploading(false);
      e.target.value = ''; // Reset input
    };
    reader.readAsDataURL(file);
  };

  const handleAutoCategorize = async () => {
    if (!formData.name) return showMsg('Please enter an expense name first', 'error');
    try {
      showMsg('🤖 Auto-categorizing...', 'info');
      const res = await api.post('/ai/extract-receipt', { text: formData.name });
      if (res.data.category && BASE_CATEGORIES.includes(res.data.category)) {
        setFormData(f => ({ ...f, category: res.data.category }));
        showMsg(`✅ Auto-categorized as ${res.data.category}`);
      } else {
        setFormData(f => ({ ...f, category: 'Other', customCategory: res.data.category || 'General' }));
        showMsg(`✅ Auto-categorized as Other (${res.data.category})`);
      }
    } catch(err) {
      showMsg('❌ Auto-category failed', 'error');
    }
  };

  const totalExpense = expenses.reduce((a, c) => a + c.amount, 0);

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">💸 Expense Tracker</h1>
          <p className="page-subtitle">Track and categorize your spending</p>
        </div>
        <div className="summary-card expense-card" style={{ padding: '1rem 1.5rem', margin: 0, minWidth: '180px', textAlign: 'right' }}>
          <div className="card-title">Total Expenses</div>
          <div className="card-value expense">Rs. {totalExpense.toLocaleString()}</div>
        </div>
      </div>

      {/* Page Layout */}
      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span>{editingId ? '✏️ Edit Expense' : '➕ Add New Expense'}</span>
            {!editingId && (
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  type="button" 
                  onClick={handleVoice} 
                  disabled={isListening}
                  style={{ background: isListening ? '#fef08a' : '#fef9c3', color: '#854d0e', border: '1px solid #fde047', padding: '6px 12px', borderRadius: '20px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 'bold' }}>
                  {isListening ? '🎙️ Listening...' : '🎤 Voice Info'}
                </button>
                <label style={{ background: '#e0e7ff', color: '#3730a3', border: '1px solid #c7d2fe', padding: '6px 12px', borderRadius: '20px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 'bold', margin: 0 }}>
                  {isUploading ? '📸 Scanning...' : '📸 Scan Bill'}
                  <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} disabled={isUploading} />
                </label>
              </div>
            )}
          </div>

          {message.text && (
            <div className={`alert ${message.type}`}>{message.text}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group" style={{ flexDirection: 'row', gap: '1rem', alignItems: 'center' }}>
              <label style={{ marginBottom: 0 }}>Expense Type:</label>
              <label style={{ fontWeight: 'normal', display: 'flex', gap: '5px', alignItems: 'center', margin: 0 }}>
                <input type="radio" value="PERSONAL" checked={formData.type === 'PERSONAL'} onChange={e => setFormData({ ...formData, type: e.target.value })} /> Personal
              </label>
              <label style={{ fontWeight: 'normal', display: 'flex', gap: '5px', alignItems: 'center', margin: 0 }}>
                <input type="radio" value="FAMILY" checked={formData.type === 'FAMILY'} onChange={e => setFormData({ ...formData, type: e.target.value, member: '', memberId: '' })} /> Family (Shared)
              </label>
            </div>

            <div className="input-group">
               <label>Paid By</label>
               <select required value={formData.paidBy} onChange={e => setFormData({...formData, paidBy: e.target.value})}>
                 <option value="Self">Self</option>
                 {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
               </select>
            </div>

            <div className="input-group">
              <label>Expense Name</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input type="text" required placeholder="e.g. Swiggy Order, Electric Bill" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} style={{ flex: 1 }} />
                <button type="button" onClick={handleAutoCategorize} className="btn-secondary" style={{ width: 'auto', margin: 0, padding: '0 1rem' }}>🤖 Categorize</button>
              </div>
            </div>

            <div className="input-group">
              <label>Category</label>
              <select
                required
                value={formData.category}
                onChange={e => handleCategoryChange(e.target.value)}
              >
                <option value="">Select Category…</option>
                <optgroup label="General">
                  {BASE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </optgroup>
                <optgroup label="📚 Education (Child)">
                  {EDU_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </optgroup>
              </select>
            </div>
            
            {formData.category === 'Other' && (
              <div className="input-group fade-in">
                <label>Custom Category</label>
                <input type="text" required placeholder="Select or type custom option" value={formData.customCategory} onChange={e => setFormData({...formData, customCategory: e.target.value})} />
              </div>
            )}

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

            <div className="input-group">
              <label>Date</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
              />
            </div>

            {/* Child selector – shown only for education categories */}
            {isEduCategory && children.length > 0 && (
              <div className="input-group">
                <label>👦👧 Child (Education Expense)</label>
                <select
                  value={formData.memberId}
                  onChange={e => handleChildSelect(e.target.value)}
                >
                  <option value="">Select Child…</option>
                  {children.map(m => (
                    <option key={m._id} value={m._id}>{m.name} ({m.relation})</option>
                  ))}
                </select>
                {formData.memberId && (
                  <div style={{ fontSize: '0.76rem', color: 'var(--primary)', marginTop: '4px' }}>
                    ✓ Expense will be linked to {formData.member} for analytics
                  </div>
                )}
              </div>
            )}

            {/* General member selector – for non-education categories */}
            {!isEduCategory && formData.type === 'PERSONAL' && (
              <div className="input-group">
                <label>Family Member (Optional)</label>
                <select
                  value={formData.member}
                  onChange={e => setFormData({ ...formData, member: e.target.value, memberId: '' })}
                >
                  <option value="">None (Self)</option>
                  {familyMembers.map(m => (
                    <option key={m._id} value={m.name}>{m.name} ({m.relation})</option>
                  ))}
                </select>
              </div>
            )}

            <div className="input-group">
              <label>Note / Description (Optional)</label>
              <input type="text" placeholder="What was this for?" value={formData.note} onChange={e => setFormData({...formData, note: e.target.value})} />
            </div>

            <div className="input-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" id="isRecur" checked={formData.isRecurring} onChange={e => setFormData({...formData, isRecurring: e.target.checked})} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
              <label htmlFor="isRecur" style={{ margin: 0, fontSize: '0.85rem', cursor: 'pointer', textTransform: 'none', color: 'var(--text-main)', display: 'flex', alignItems: 'center' }}>
                🔁 Mark as Recurring Expense (Monthly)
              </label>
            </div>

            <button type="submit" className="btn-primary danger">
              {editingId ? '💾 Update Expense' : '➕ Add Expense'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setEditingId(null); setFormData({ name: '', category: '', customCategory: '', amount: '', date: today, member: '', memberId: '', type: 'PERSONAL', paidBy: 'Self', note: '', isRecurring: false }); }}
              >
                ✕ Cancel Edit
              </button>
            )}
          </form>
        </div>

        {/* Table Card */}
        <div className="table-card">
          <div className="table-card-header">
            <span className="table-card-title">📋 Expense Records</span>
            <span className="record-count">{expenses.length} records</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Category</th>
                  <th>Member / Child</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className="empty-state">
                        <div className="empty-state-icon">📭</div>
                        <div className="empty-state-text">No expense records yet. Add your first entry!</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp, idx) => (
                    <tr key={exp._id}>
                      <td className="td-muted">{idx + 1}</td>
                      <td>
                        <span className="td-bold">{exp.name || exp.category}</span>
                        {EDU_CATEGORIES.includes(exp.category) && (
                          <span className="badge info" style={{ marginLeft: '6px', fontSize: '0.65rem' }}>EDU</span>
                        )}
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                           {exp.category} {exp.isRecurring && <span className="badge warning" style={{marginLeft: '4px', fontSize: '0.6rem'}}>🔁 Recurring</span>}
                        </div>
                      </td>
                      <td>
                        {exp.type === 'FAMILY' ? <span className="badge warning">Family</span> :
                        (exp.member ? <span className="badge info">{exp.member}</span> : <span className="badge" style={{background: '#f1f5f9', color: '#64748b'}}>Self</span>)}
                      </td>
                      <td className="td-muted">{new Date(exp.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                      <td className="td-danger">-Rs. {exp.amount.toLocaleString()}</td>
                      <td>
                        <div className="actions" style={{ justifyContent: 'flex-end' }}>
                          <button onClick={() => handleEdit(exp)} className="btn-icon edit">Edit</button>
                          <button onClick={() => handleDelete(exp._id)} className="btn-icon delete">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddExpense;
