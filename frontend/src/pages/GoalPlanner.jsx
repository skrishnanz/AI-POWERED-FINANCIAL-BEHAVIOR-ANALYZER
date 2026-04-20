import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const GOAL_CATEGORIES = [
  'Vehicle', 'House', 'Education', 'Gold', 'Retirement',
  'Travel', 'Emergency Fund', 'Business', 'Other'
];
const PRIORITY_OPTIONS = ['High', 'Medium', 'Low'];
const PRIORITY_COLOR   = { High: '#ef4444', Medium: '#f59e0b', Low: '#10b981' };
const CATEGORY_ICONS   = {
  Vehicle: '🚗', House: '🏠', Education: '🎓', Gold: '🏅',
  Retirement: '👴', Travel: '✈️', 'Emergency Fund': '🛡️',
  Business: '💼', Other: '🎯'
};

const EMPTY = { goalName: '', category: 'Other', targetAmount: '', currentAmount: '', monthlyContribution: '', deadline: '12', priority: 'Medium', paidBy: 'Self' };
const fmt   = n => `Rs. ${Number(n || 0).toLocaleString()}`;

const GoalPlanner = () => {
  const [formData, setFormData] = useState(EMPTY);
  const [goals, setGoals]       = useState([]);
  const [message, setMessage]   = useState({ text: '', type: '' });
  const [editingId, setEditingId] = useState(null);
  const [income, setIncome]     = useState([]);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [addFundsAmt, setAddFundsAmt] = useState({});
  const [aiSuggestions, setAiSuggestions] = useState({});
  const userId = localStorage.getItem('userId');

  const fetchData = useCallback(async () => {
    try {
      const [gRes, iRes, fRes] = await Promise.all([
        api.get(`/goal/${userId}`),
        api.get(`/income/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setGoals(gRes.data);
      setIncome(iRes.data);
      setFamilyMembers(fRes.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      targetAmount:   Number(formData.targetAmount),
      currentAmount:  Number(formData.currentAmount),
      monthlyContribution: Number(formData.monthlyContribution),
      deadline:       Number(formData.deadline),
      paidBy:         formData.paidBy || 'Self',
    };
    try {
      if (editingId) {
        await api.put(`/goal/${editingId}`, payload);
        showMsg('✅ Goal updated!');
        setEditingId(null);
      } else {
        await api.post('/goal/add', { ...payload, userId });
        showMsg('✅ Goal added!');
      }
      setFormData(EMPTY);
      fetchData();
    } catch (err) { showMsg('❌ Failed to save goal', 'error'); }
  };

  const handleEdit = (g) => {
    setEditingId(g._id);
    setFormData({
      goalName:       g.goalName,
      category:       g.category,
      targetAmount:   g.targetAmount,
      currentAmount:  g.currentAmount,
      monthlyContribution: g.monthlyContribution || 0,
      deadline:       g.deadline,
      priority:       g.priority,
      paidBy:         g.paidBy || 'Self'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await api.delete(`/goal/${id}`);
      showMsg('🗑️ Goal deleted!');
      fetchData();
      if (editingId === id) { setEditingId(null); setFormData(EMPTY); }
    } catch (err) { showMsg('❌ Failed to delete goal', 'error'); }
  };

  const handleAddFunds = async (goalId, currentAmount) => {
    const amt = Number(addFundsAmt[goalId] || 0);
    if(amt <= 0) return showMsg('Please enter a valid amount', 'error');
    try {
      await api.put(`/goal/${goalId}`, { currentAmount: currentAmount + amt });
      showMsg('✅ Funds added successfully!');
      setAddFundsAmt({ ...addFundsAmt, [goalId]: '' });
      fetchData();
    } catch(err) {
      showMsg('❌ Failed to add funds', 'error');
    }
  };

  const suggestMonthlySavings = async (goalId, targetAmount, currentAmount, deadline) => {
    try {
      setAiSuggestions({ ...aiSuggestions, [goalId]: 'Generating...' });
      const remaining = targetAmount - currentAmount;
      const monthlySave = deadline > 0 ? Math.ceil(remaining / deadline) : remaining;
      const res = await api.post('/ai/chat', {
        userId,
        message: `I have a savings goal to accumulate Rs. ${remaining} over the next ${deadline} months. That means I need to save Rs. ${monthlySave} per month. Give me a practical 2-sentence plan on how to achieve this.`
      });
      setAiSuggestions({ ...aiSuggestions, [goalId]: res.data.response || res.data.reply || 'Could not generate suggestion.' });
    } catch(err) {
      const monthlySave = deadline > 0 ? Math.ceil((targetAmount - currentAmount) / deadline) : 0;
      setAiSuggestions({ ...aiSuggestions, [goalId]: `Save Rs. ${monthlySave.toLocaleString()}/month to reach your goal in ${deadline} months. Automate via a recurring RD or SIP to stay on track.` });
    }
  };

  const monthlyIncome = income.reduce((a, c) => a + c.amount, 0) / (
    new Set(income.map(i => new Date(i.date).getMonth())).size || 1
  );

  const totalTarget  = goals.reduce((a, g) => a + g.targetAmount, 0);
  const totalSaved   = goals.reduce((a, g) => a + (g.currentAmount || 0), 0);

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">🎯 Goal Planner</h1>
          <p className="page-subtitle">Set, track, and achieve your financial goals</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div className="summary-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Total Goals</div>
            <div className="card-value" style={{ color: 'var(--primary)', fontSize: '1.4rem' }}>{goals.length}</div>
          </div>
          <div className="summary-card savings-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Total Target</div>
            <div className="card-value savings" style={{ fontSize: '1.3rem' }}>{fmt(totalTarget)}</div>
          </div>
          <div className="summary-card income-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Total Saved</div>
            <div className="card-value income" style={{ fontSize: '1.3rem' }}>{fmt(totalSaved)}</div>
          </div>
        </div>
      </div>

      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title">{editingId ? '✏️ Edit Goal' : '➕ Add New Goal'}</div>
          {message.text && <div className={`alert ${message.type}`}>{message.text}</div>}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Goal Name</label>
              <input type="text" required placeholder="e.g. Buy a Bike"
                value={formData.goalName}
                onChange={e => setFormData({ ...formData, goalName: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Funded By</label>
              <select value={formData.paidBy} onChange={e => setFormData({ ...formData, paidBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Category</label>
              <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                {GOAL_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Target Amount (Rs. )</label>
              <input type="number" required min="1" placeholder="150000"
                value={formData.targetAmount}
                onChange={e => setFormData({ ...formData, targetAmount: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Current Amount (Rs. )</label>
              <input type="number" min="0" placeholder="50000"
                value={formData.currentAmount}
                onChange={e => setFormData({ ...formData, currentAmount: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Monthly Contribution (Rs. )</label>
              <input type="number" min="0" placeholder="5000"
                value={formData.monthlyContribution}
                onChange={e => setFormData({ ...formData, monthlyContribution: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Deadline (Months from now)</label>
              <input type="number" min="1" max="240" placeholder="12"
                value={formData.deadline}
                onChange={e => setFormData({ ...formData, deadline: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Priority</label>
              <select value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value })}>
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <button type="submit" className="btn-primary">
              {editingId ? '💾 Update Goal' : '🎯 Add Goal'}
            </button>
            {editingId && (
              <button type="button" className="btn-secondary"
                onClick={() => { setEditingId(null); setFormData(EMPTY); }}>
                ✕ Cancel
              </button>
            )}
          </form>
        </div>

        {/* Goals Cards + Table */}
        <div>
          {/* Goal Cards */}
          {goals.length === 0 ? (
            <div className="chart-card" style={{ textAlign: 'center', padding: '3rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎯</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                No goals yet. Set your first financial goal!
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              {goals.map(goal => {
                const pct         = Math.min(100, goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount * 100) : 0);
                const remaining   = Math.max(0, goal.targetAmount - goal.currentAmount);
                const monthlyRequired = goal.deadline > 0 ? Math.ceil(remaining / goal.deadline) : remaining;
                const monthsToComplete = monthlyIncome > 0
                  ? Math.ceil(remaining / (monthlyIncome * 0.2))
                  : null;
                const pColor = PRIORITY_COLOR[goal.priority] || '#6b7280';

                return (
                  <div key={goal._id} className="action-card" style={{ borderLeft: `4px solid ${pColor}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '1.4rem' }}>{CATEGORY_ICONS[goal.category] || '🎯'}</span>
                          <span style={{ fontWeight: '800', fontSize: '1rem', color: 'var(--text-main)' }}>{goal.goalName}</span> <span className="badge info" style={{marginLeft: '6px'}}>{goal.paidBy || 'Self'}</span>
                          <span className="badge" style={{ background: `${pColor}20`, color: pColor, fontSize: '0.68rem' }}>
                            {goal.priority}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                          ⏱️ {goal.deadline} months · {goal.category}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => handleEdit(goal)} className="btn-icon edit">Edit</button>
                        <button onClick={() => handleDelete(goal._id)} className="btn-icon delete">Delete</button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ marginBottom: '0.65rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                        <span>{fmt(goal.currentAmount)} saved</span>
                        <span style={{ fontWeight: '700', color: pct >= 100 ? '#10b981' : 'var(--text-main)' }}>{pct.toFixed(1)}%</span>
                        <span>Target: {fmt(goal.targetAmount)}</span>
                      </div>
                      <div style={{ height: '12px', background: '#e5e7eb', borderRadius: '20px', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', width: `${pct}%`,
                          background: pct >= 100
                            ? 'linear-gradient(90deg,#10b981,#34d399)'
                            : `linear-gradient(90deg,${pColor},${pColor}aa)`,
                          borderRadius: '20px',
                          transition: 'width 1s ease'
                        }} />
                      </div>
                    </div>

                    {/* Stats Row */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.75rem', marginTop: '0.5rem' }}>
                      {[
                        { label: 'Remaining',        value: fmt(remaining),                    c: '#ef4444' },
                        { label: 'Monthly Required', value: fmt(monthlyRequired) + '/mo',          c: 'var(--primary)' },
                        { label: 'Est. at 20% savings', value: monthsToComplete ? `${monthsToComplete} mo` : 'N/A', c: '#10b981' },
                      ].map(({ label, value, c }) => (
                        <div key={label} style={{ background: '#f8f9ff', borderRadius: '8px', padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{label}</div>
                          <div style={{ fontWeight: '800', color: c, fontSize: '0.9rem' }}>{value}</div>
                        </div>
                      ))}
                    </div>

                    {pct >= 100 && (
                      <div style={{ marginTop: '0.75rem', padding: '0.5rem 0.75rem', background: '#f0fdf4', borderRadius: '8px', color: '#16a34a', fontWeight: '700', fontSize: '0.85rem', textAlign: 'center' }}>
                        🎉 Goal Achieved! Congratulations!
                      </div>
                    )}
                    
                    {pct < 100 && (
                      <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input type="number" placeholder="Enter amount to add..." value={addFundsAmt[goal._id] || ''} onChange={e => setAddFundsAmt({...addFundsAmt, [goal._id]: e.target.value})} style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border)' }} />
                          <button onClick={() => handleAddFunds(goal._id, goal.currentAmount)} className="btn-primary success" style={{ margin: 0, width: 'auto', padding: '0.5rem 1rem' }}>➕ Add</button>
                        </div>
                        <button onClick={() => suggestMonthlySavings(goal._id, goal.targetAmount, goal.currentAmount, goal.deadline)} className="btn-secondary" style={{ margin: 0, padding: '0.5rem', background: '#f5f3ff', color: '#5b21b6', border: '1px solid #ddd6fe' }}>🤖 Suggest Savings Plan</button>
                        {aiSuggestions[goal._id] && (
                           <div style={{ fontSize: '0.8rem', padding: '0.5rem', background: '#f8fafc', borderLeft: '3px solid #6366f1', marginTop: '4px' }}>
                             {aiSuggestions[goal._id]}
                           </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Summary Table */}
          {goals.length > 0 && (
            <div className="table-card">
              <div className="table-card-header">
                <span className="table-card-title">📋 Goals Summary</span>
                <span className="record-count">{goals.length} goals</span>
              </div>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th><th>Goal</th><th>Funded By</th><th>Category</th>
                      <th>Target</th><th>Saved</th><th>Deadline</th>
                      <th>Progress</th><th>Priority</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {goals.map((goal, idx) => {
                      const pct = Math.min(100, goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount * 100) : 0);
                      const pColor = PRIORITY_COLOR[goal.priority] || '#6b7280';
                      return (
                        <tr key={goal._id}>
                          <td className="td-muted">{idx + 1}</td>
                          <td className="td-bold">{CATEGORY_ICONS[goal.category]} {goal.goalName}</td>
                          <td>{goal.paidBy || 'Self'}</td>
                          <td><span className="badge info">{goal.category}</span></td>
                          <td className="td-primary">{fmt(goal.targetAmount)}</td>
                          <td className="td-success">{fmt(goal.currentAmount)}</td>
                          <td className="td-muted">{goal.deadline} mo</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '100px' }}>
                              <div style={{ flex: 1, height: '6px', background: '#e5e7eb', borderRadius: '10px', overflow: 'hidden' }}>
                                <div style={{ width: `${pct}%`, height: '100%', background: pColor, borderRadius: '10px' }} />
                              </div>
                              <span style={{ fontSize: '0.75rem', fontWeight: '700', color: pColor }}>{pct.toFixed(0)}%</span>
                            </div>
                          </td>
                          <td><span className="badge" style={{ background: `${pColor}20`, color: pColor }}>{goal.priority}</span></td>
                          <td>
                            <div className="actions" style={{ justifyContent: 'flex-end' }}>
                              <button onClick={() => handleEdit(goal)} className="btn-icon edit">Edit</button>
                              <button onClick={() => handleDelete(goal._id)} className="btn-icon delete">Delete</button>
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
        </div>
      </div>
    </div>
  );
};

export default GoalPlanner;
