import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const RELATION_OPTIONS = ['Spouse','Father','Mother','Son','Daughter','Sibling','Other'];
const EDUCATION_LEVELS = ['School','College','University'];
const CHILD_RELATIONS  = ['Son','Daughter'];

const EMPTY_FORM = {
  name: '', relation: '', age: '',
  educationLevel: '', schoolOrCollege: '',
  tuitionFees: '', schoolFees: '', transportFees: '', otherExpenses: ''
};

const AddFamilyMember = () => {
  const [formData, setFormData]   = useState(EMPTY_FORM);
  const [members, setMembers]     = useState([]);
  const [message, setMessage]     = useState({ text: '', type: '' });
  const [editingId, setEditingId] = useState(null);
  const userId = localStorage.getItem('userId');

  const isChild = CHILD_RELATIONS.includes(formData.relation);

  const fetchMembers = useCallback(async () => {
    try {
      const res = await api.get(`/family/${userId}`);
      setMembers(res.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData };
    // Convert numeric strings
    ['age','tuitionFees','schoolFees','transportFees','otherExpenses'].forEach(k => {
      payload[k] = payload[k] !== '' ? Number(payload[k]) : undefined;
    });
    // Clear education fields if not a child
    if (!isChild) {
      ['educationLevel','schoolOrCollege','tuitionFees','schoolFees','transportFees','otherExpenses']
        .forEach(k => { payload[k] = undefined; });
    }
    try {
      if (editingId) {
        await api.put(`/family/${editingId}`, payload);
        showMsg('✅ Family member updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/family/add', { ...payload, userId });
        showMsg('✅ Family member added successfully!');
      }
      setFormData(EMPTY_FORM);
      fetchMembers();
    } catch (err) {
      showMsg('❌ Failed to save family member', 'error');
    }
  };

  const handleEdit = (mem) => {
    setEditingId(mem._id);
    setFormData({
      name:            mem.name        || '',
      relation:        mem.relation    || '',
      age:             mem.age         ?? '',
      educationLevel:  mem.educationLevel  || '',
      schoolOrCollege: mem.schoolOrCollege || '',
      tuitionFees:     mem.tuitionFees  ?? '',
      schoolFees:      mem.schoolFees   ?? '',
      transportFees:   mem.transportFees ?? '',
      otherExpenses:   mem.otherExpenses ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this family member?')) return;
    try {
      await api.delete(`/family/${id}`);
      showMsg('🗑️ Family member removed successfully!');
      fetchMembers();
      if (editingId === id) { setEditingId(null); setFormData(EMPTY_FORM); }
    } catch (err) {
      showMsg('❌ Failed to delete family member', 'error');
    }
  };

  const f = (k) => ({ value: formData[k], onChange: e => setFormData({ ...formData, [k]: e.target.value }) });

  const relationColors = {
    Spouse: 'danger', Father: 'info', Mother: 'warning',
    Son: 'success', Daughter: 'success', Sibling: 'info', Other: 'success'
  };

  const getInitials = (name) =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const annualCost = (m) =>
    (m.schoolFees || 0) + (m.tuitionFees || 0) + (m.transportFees || 0) + (m.otherExpenses || 0);

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">👨‍👩‍👧 Family Members</h1>
          <p className="page-subtitle">Manage your household members and education details</p>
        </div>
        <div className="summary-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
          <div className="card-title">Total Members</div>
          <div className="card-value" style={{ color: 'var(--primary)', fontSize: '1.4rem' }}>
            {members.length}
          </div>
        </div>
      </div>

      {/* Page Layout */}
      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title">
            {editingId ? '✏️ Edit Family Member' : '➕ Add Family Member'}
          </div>

          {message.text && (
            <div className={`alert ${message.type}`}>{message.text}</div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Basic Info */}
            <div className="input-group">
              <label>Full Name</label>
              <input type="text" required placeholder="e.g. Arjun Kumar" {...f('name')} />
            </div>
            <div className="input-group">
              <label>Relation</label>
              <select required {...f('relation')}>
                <option value="">Select Relation…</option>
                {RELATION_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Age</label>
              <input type="number" min="0" max="100" placeholder="e.g. 12" {...f('age')} />
            </div>

            {/* Education fields – shown only for Son / Daughter */}
            {isChild && (
              <>
                <div style={{
                  padding: '0.75rem 1rem', background: 'var(--primary-light)',
                  borderRadius: '8px', marginBottom: '1rem',
                  fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '600'
                }}>
                  📚 Education Details
                </div>
                <div className="input-group">
                  <label>Education Level</label>
                  <select {...f('educationLevel')}>
                    <option value="">Select Level…</option>
                    {EDUCATION_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>School / College Name</label>
                  <input type="text" placeholder="e.g. Delhi Public School" {...f('schoolOrCollege')} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label>School Fees (Rs. /yr)</label>
                    <input type="number" min="0" placeholder="0" {...f('schoolFees')} />
                  </div>
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label>Tuition Fees (Rs. /yr)</label>
                    <input type="number" min="0" placeholder="0" {...f('tuitionFees')} />
                  </div>
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label>Transport (Rs. /yr)</label>
                    <input type="number" min="0" placeholder="0" {...f('transportFees')} />
                  </div>
                  <div className="input-group" style={{ marginBottom: 0 }}>
                    <label>Other (Rs. /yr)</label>
                    <input type="number" min="0" placeholder="0" {...f('otherExpenses')} />
                  </div>
                </div>
                <div style={{ marginTop: '0.75rem', marginBottom: '0.5rem' }}></div>
              </>
            )}

            <button type="submit" className="btn-primary">
              {editingId ? '💾 Update Member' : '➕ Add Member'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => { setEditingId(null); setFormData(EMPTY_FORM); }}
              >
                ✕ Cancel Edit
              </button>
            )}
          </form>
        </div>

        {/* Table Card */}
        <div className="table-card">
          <div className="table-card-header">
            <span className="table-card-title">📋 Family List</span>
            <span className="record-count">{members.length} members</span>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Member</th>
                  <th>Relation</th>
                  <th>Age</th>
                  <th>Education</th>
                  <th>School / College</th>
                  <th>Annual Cost</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.length === 0 ? (
                  <tr>
                    <td colSpan="8">
                      <div className="empty-state">
                        <div className="empty-state-icon">👪</div>
                        <div className="empty-state-text">No family members added yet.</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  members.map((mem, idx) => (
                    <tr key={mem._id}>
                      <td className="td-muted">{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '36px', height: '36px', borderRadius: '50%',
                            background: 'var(--primary-light)', color: 'var(--primary)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: '700', fontSize: '0.85rem', flexShrink: 0
                          }}>
                            {getInitials(mem.name)}
                          </div>
                          <span className="td-bold">{mem.name}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${relationColors[mem.relation] || 'info'}`}>
                          {mem.relation}
                        </span>
                      </td>
                      <td className="td-muted">{mem.age || '—'}</td>
                      <td>
                        {mem.educationLevel
                          ? <span className="badge info">{mem.educationLevel}</span>
                          : <span className="td-muted">—</span>}
                      </td>
                      <td className="td-muted">{mem.schoolOrCollege || '—'}</td>
                      <td>
                        {annualCost(mem) > 0
                          ? <span className="td-primary">Rs. {annualCost(mem).toLocaleString()}</span>
                          : <span className="td-muted">—</span>}
                      </td>
                      <td>
                        <div className="actions" style={{ justifyContent: 'flex-end' }}>
                          <button onClick={() => handleEdit(mem)} className="btn-icon edit">Edit</button>
                          <button onClick={() => handleDelete(mem._id)} className="btn-icon delete">Delete</button>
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

export default AddFamilyMember;
