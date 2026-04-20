import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`;

const Profile = () => {
    const userId = localStorage.getItem('userId');
    const navigate = useNavigate();

    const [user, setUser] = useState({});
    const [incomes, setIncomes] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [loans, setLoans] = useState([]);
    const [insurances, setInsurances] = useState([]);
    const [assets, setAssets] = useState([]);
    const [goals, setGoals] = useState([]);
    const [household, setHousehold] = useState({});
    const [members, setMembers] = useState([]);
    const [editMode, setEditMode] = useState(false);
    const [editName, setEditName] = useState('');
    const [message, setMessage] = useState('');
    
    // New Family Management state
    const [showAddMember, setShowAddMember] = useState(false);
    const [newMember, setNewMember] = useState({ name: '', relation: 'Spouse', age: '', role: 'Dependent' });

    const fetchAll = useCallback(async () => {
        try {
            const [uRes, iRes, eRes, lRes, insRes, aRes, gRes, hRes, mRes] = await Promise.all([
                api.get(`/auth/user/${userId}`),
                api.get(`/income/${userId}`),
                api.get(`/expense/${userId}`),
                api.get(`/loan/${userId}`),
                api.get(`/insurance/${userId}`),
                api.get(`/asset/${userId}`),
                api.get(`/goal/${userId}`),
                api.get(`/household/${userId}`),
                api.get(`/family/${userId}`)
            ]);
            setUser(uRes.data || {});
            setEditName(uRes.data?.name || '');
            setIncomes(iRes.data || []);
            setExpenses(eRes.data || []);
            setLoans(lRes.data || []);
            setInsurances(insRes.data || []);
            setAssets(aRes.data || []);
            setGoals(gRes.data || []);
            setHousehold(hRes.data || {});
            setMembers(mRes.data || []);
        } catch (err) { console.error(err); }
    }, [userId]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    /* ── Financial Summary ── */
    const totalIncome = incomes.reduce((a, c) => a + c.amount, 0);
    const totalExpenses = expenses.reduce((a, c) => a + c.amount, 0);
    const totalEMI = loans.reduce((a, l) => a + Number(l.emi), 0);
    const totalPremium = insurances.reduce((a, i) => a + Number(i.premium), 0) / 12;
    const totalExpAll = totalExpenses + totalEMI + totalPremium;
    const savings = totalIncome - totalExpAll;
    const savingsRatio = totalIncome > 0 ? (savings / totalIncome * 100).toFixed(1) : 0;
    const totalAssets = assets.reduce((a, c) => a + c.currentValue, 0);
    const completedGoals = goals.filter(g => g.currentSavings >= g.targetAmount).length;

    let healthLabel = 'Poor 😟', healthColor = '#ef4444';
    if (savingsRatio >= 30) { healthLabel = 'Excellent 🌟'; healthColor = '#10b981'; }
    else if (savingsRatio >= 20) { healthLabel = 'Good 👍'; healthColor = '#0ea5e9'; }
    else if (savingsRatio >= 10) { healthLabel = 'Average 😐'; healthColor = '#f59e0b'; }

    const handleSaveName = async () => {
        try {
            await api.put(`/auth/user/${userId}`, { name: editName });
            setUser(u => ({ ...u, name: editName }));
            setEditMode(false);
            setMessage('✅ Profile updated!');
            setTimeout(() => setMessage(''), 3000);
        } catch { setMessage('❌ Update failed'); setTimeout(() => setMessage(''), 3000); }
    };

    const handleAddMember = async (e) => {
        e.preventDefault();
        try {
            await api.post('/family/add', { ...newMember, userId });
            setNewMember({ name: '', relation: 'Spouse', age: '', role: 'Dependent' });
            setShowAddMember(false);
            fetchAll();
            setMessage('✅ Family member added!');
            setTimeout(() => setMessage(''), 3000);
        } catch (err) {
            setMessage('❌ Failed to add member');
            setTimeout(() => setMessage(''), 3000);
        }
    };

    const handleRemoveMember = async (id) => {
        if (!window.confirm('Remove this family member?')) return;
        try {
            await api.delete(`/family/${id}`);
            fetchAll();
            setMessage('🗑️ Member removed');
            setTimeout(() => setMessage(''), 3000);
        } catch (err) {
            setMessage('❌ Failed to remove member');
            setTimeout(() => setMessage(''), 3000);
        }
    };

    const QUICK_LINKS = [
        { icon: '💰', label: 'Manage Income', path: '/income' },
        { icon: '💸', label: 'Manage Expenses', path: '/expense' },
        { icon: '👨‍👩‍👧', label: 'Family Members', path: '/family' },
        { icon: '🏡', label: 'Household Setup', path: '/household' },
        { icon: '🏦', label: 'Loans & EMI', path: '/loan' },
        { icon: '🛡️', label: 'Insurance Policies', path: '/insurance' },
        { icon: '💼', label: 'Asset Portfolio', path: '/assets' },
        { icon: '🎯', label: 'Financial Goals', path: '/goals' },
        { icon: '🧮', label: 'Calculators', path: '/calculators' },
        { icon: '🤖', label: 'AI Advisor', path: '/advisor' },
    ];

    return (
        <div>
            {/* Page Header */}
            <div className="page-header">
                <div className="page-header-left">
                    <h1 className="page-title">👤 My Profile</h1>
                    <p className="page-subtitle">Your financial identity and account summary</p>
                </div>
            </div>

            {message && <div className={`alert ${message.startsWith('✅') ? 'success' : 'error'}`} style={{ marginBottom: '1rem' }}>{message}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>

                {/* ── Profile Card ── */}
                <div className="chart-card">
                    <div className="chart-header">👤 Account Details</div>
                    <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                        <div style={{
                            width: '80px', height: '80px', borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--primary), #818cf8)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '2rem', margin: '0 auto 1rem', color: '#fff', fontWeight: '800'
                        }}>
                            {(user.name || 'U')[0].toUpperCase()}
                        </div>

                        {editMode ? (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
                                <input
                                    value={editName}
                                    onChange={e => setEditName(e.target.value)}
                                    style={{ padding: '0.5rem 0.75rem', border: '1.5px solid var(--primary)', borderRadius: '8px', fontSize: '1rem', fontFamily: 'Inter, sans-serif' }}
                                    placeholder="Your name"
                                />
                                <button className="btn-icon edit" onClick={handleSaveName} style={{ padding: '0.5rem 1rem' }}>Save</button>
                                <button className="btn-icon" onClick={() => setEditMode(false)} style={{ padding: '0.5rem 0.75rem' }}>✕</button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '0.5rem' }}>
                                <span style={{ fontSize: '1.3rem', fontWeight: '800' }}>{user.name || 'User'}</span>
                                <button className="btn-icon edit" onClick={() => setEditMode(true)} style={{ fontSize: '0.75rem' }}>✏️ Edit</button>
                            </div>
                        )}

                        <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>{user.email || ''}</div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', textAlign: 'left' }}>
                            {[
                                ['👨‍👩‍👧 Members', `${household.members || 0} people`],
                                ['💼 Income Earners', `${household.incomeEarners || 0} earners`],
                                ['🏦 Active Loans', `${loans.length}`],
                                ['🛡️ Insurance Policies', `${insurances.length}`],
                                ['💼 Assets', `${assets.length}`],
                                ['🎯 Goals Completed', `${completedGoals}/${goals.length}`],
                            ].map(([label, val]) => (
                                <div key={label} style={{ background: '#f8f9ff', padding: '0.65rem 0.9rem', borderRadius: '8px' }}>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '2px' }}>{label}</div>
                                    <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{val}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ── Financial Health Card ── */}
                <div className="chart-card">
                    <div className="chart-header">📊 Financial Summary</div>
                    <div style={{ padding: '1rem 0', display: 'grid', gap: '0.75rem' }}>
                        {/* Health Score */}
                        <div style={{ padding: '1rem', background: `${healthColor}15`, borderRadius: '10px', border: `2px solid ${healthColor}30`, textAlign: 'center' }}>
                            <div style={{ fontSize: '0.7rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)' }}>Financial Health</div>
                            <div style={{ color: healthColor, fontWeight: '800', fontSize: '1.3rem', margin: '6px 0 2px' }}>{healthLabel}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{savingsRatio}% savings ratio</div>
                        </div>

                        {[
                            { label: '💰 Total Income', val: fmt(totalIncome), color: 'var(--success)' },
                            { label: '💸 Total Expenses', val: fmt(totalExpAll), color: 'var(--danger)' },
                            { label: '🏦 Net Savings', val: fmt(savings), color: 'var(--primary)' },
                            { label: '📋 Monthly EMI', val: fmt(totalEMI), color: 'var(--warning)' },
                            { label: '🛡️ Monthly Ins.', val: fmt(Math.round(totalPremium)), color: 'var(--info)' },
                            { label: '💼 Asset Value', val: fmt(totalAssets), color: '#10b981' },
                        ].map(({ label, val, color }) => (
                            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                                <span style={{ fontSize: '0.87rem', color: 'var(--text-muted)' }}>{label}</span>
                                <span style={{ fontWeight: '800', color }}>{val}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Quick Links Card ── */}
                <div className="chart-card" style={{ gridColumn: 'span 1' }}>
                    <div className="chart-header">⚡ Quick Navigation</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.5rem' }}>
                        {QUICK_LINKS.map(({ icon, label, path }) => (
                            <button
                                key={path}
                                onClick={() => navigate(path)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    padding: '0.75rem 1rem', borderRadius: '10px',
                                    background: '#f8f9ff', border: '1.5px solid var(--border)',
                                    cursor: 'pointer', textAlign: 'left', fontFamily: 'Inter, sans-serif',
                                    fontSize: '0.83rem', fontWeight: '600', color: 'var(--text-main)',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.borderColor = 'var(--primary)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = '#f8f9ff'; e.currentTarget.style.borderColor = 'var(--border)'; }}
                            >
                                <span style={{ fontSize: '1.1rem' }}>{icon}</span> {label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Family Members ── */}
                <div className="chart-card">
                    <div className="chart-header" style={{ justifyContent: 'space-between' }}>
                        <span>👨‍👩‍👧 Family Members ({members.length})</span>
                        <button 
                            className="btn-icon add" 
                            style={{ fontSize: '0.8rem', padding: '4px 10px', background: '#e0e7ff', color: '#4f46e5', borderRadius: '4px' }}
                            onClick={() => setShowAddMember(!showAddMember)}
                        >
                            {showAddMember ? '✕ Cancel' : '➕ Add Member'}
                        </button>
                    </div>

                    {showAddMember && (
                        <form onSubmit={handleAddMember} style={{ padding: '1rem', background: '#f8f9ff', borderRadius: '8px', marginTop: '0.75rem', border: '1.5px dashed var(--primary)' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                                <div>
                                    <label style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>Name</label>
                                    <input type="text" required placeholder="Name" className="form-control" value={newMember.name} onChange={e => setNewMember({...newMember, name: e.target.value})} style={{ padding: '0.4rem' }} />
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>Relation</label>
                                    <select className="form-control" value={newMember.relation} onChange={e => setNewMember({...newMember, relation: e.target.value})} style={{ padding: '0.4rem' }}>
                                        {['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Sibling', 'Other'].map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>Age</label>
                                    <input type="number" required placeholder="Age" className="form-control" value={newMember.age} onChange={e => setNewMember({...newMember, age: e.target.value})} style={{ padding: '0.4rem' }} />
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>Household Role</label>
                                    <select className="form-control" value={newMember.role} onChange={e => setNewMember({...newMember, role: e.target.value})} style={{ padding: '0.4rem' }}>
                                        {['Earner', 'Dependent', 'Admin'].map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </div>
                            </div>
                            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '0.6rem' }}>Save Member</button>
                        </form>
                    )}

                    {members.length > 0 ? (
                        <div style={{ display: 'grid', gap: '0.6rem', marginTop: '0.75rem' }}>
                            {members.map(m => (
                                <div key={m._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 0.9rem', background: '#f8f9ff', borderRadius: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', fontWeight: '700', color: 'var(--primary)' }}>
                                            {(m.name || '?')[0].toUpperCase()}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: '700', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                {m.name} 
                                                <span style={{ fontSize: '0.65rem', background: '#e2e8f0', padding: '2px 6px', borderRadius: '10px', color: '#475569' }}>{m.role || (['Spouse','Father','Mother'].includes(m.relation) ? 'Earner' : 'Dependent')}</span>
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.relation}{m.age ? ` · ${m.age} yrs` : ''}</div>
                                        </div>
                                    </div>
                                    <button onClick={() => handleRemoveMember(m._id)} className="btn-icon delete" style={{ background: 'none', border: 'none', cursor: 'pointer' }} title="Remove Member">🗑️</button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state" style={{ marginTop: '0.75rem', padding: '1.5rem 0' }}>No family members added.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;
