import React, { useState, useEffect } from 'react';
import api from '../services/api';

const MonthlyBudget = () => {
    const userId = localStorage.getItem('userId');
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [budgetData, setBudgetData] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchBudget();
    }, [month, year]); // eslint-disable-line

    const fetchBudget = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/budget/monthly/${userId}?month=${month}&year=${year}`);
            setBudgetData(res.data);
        } catch (err) {
            console.error('Failed to load budget data');
        }
        setLoading(false);
    };

    const handlePrint = () => {
        window.print();
    };

    const MONTHS = [
        "January", "February", "March", "April", "May", "June", 
        "July", "August", "September", "October", "November", "December"
    ];

    const generateYears = () => {
        const y = new Date().getFullYear();
        return [y-2, y-1, y, y+1, y+2];
    };

    return (
        <div className="page-container fade-in printable-budget">
            <style>
            {`
                @media print {
                    .sidebar, .navbar, .no-print { display: none !important; }
                    .main-content { margin-left: 0 !important; width: 100% !important; padding: 20px !important; }
                    .printable-budget { background: white !important; font-size: 11pt; }
                    .printable-budget .card { box-shadow: none !important; border: 1px solid #ccc !important; }
                    .printable-budget h1 { text-align: center; }
                    body { background: white; }
                }
            `}
            </style>

            <div className="page-header no-print">
                <div>
                    <h1 className="page-title">📊 Smart Monthly Budget</h1>
                    <p className="page-subtitle">Auto-generated budget sheet for your household</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <select className="form-control" style={{ width: 'auto' }} value={month} onChange={e => setMonth(Number(e.target.value))}>
                        {MONTHS.map((m, i) => <option key={m} value={i+1}>{m}</option>)}
                    </select>
                    <select className="form-control" style={{ width: 'auto' }} value={year} onChange={e => setYear(Number(e.target.value))}>
                        {generateYears().map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <button className="btn-primary" onClick={handlePrint}>🖨️ Export PDF</button>
                </div>
            </div>

            {loading ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Generating budget sheet...</div>
            ) : !budgetData ? (
                <div className="empty-state">No budget data available for this period.</div>
            ) : (
                <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                    
                    {/* PRINT HEADER */}
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <h2 style={{ fontSize: '1.8rem', color: 'var(--text-main)' }}>Monthly Budget Sheet</h2>
                        <h3 style={{ color: 'var(--text-muted)', fontWeight: '500' }}>{MONTHS[month-1]} {year}</h3>
                    </div>

                    {/* OVERVIEW SECTION */}
                    <div className="dashboard-grid" style={{ marginBottom: '2rem' }}>
                        <div className="summary-card" style={{ background: '#f8fafc', borderLeft: '4px solid #3b82f6' }}>
                            <div className="card-title">Total Income</div>
                            <div className="card-value" style={{ color: '#3b82f6' }}>Rs. {budgetData.totalIncome.toLocaleString()}</div>
                        </div>
                        <div className="summary-card" style={{ background: '#f8fafc', borderLeft: '4px solid #ef4444' }}>
                            <div className="card-title">Total Expenses</div>
                            <div className="card-value" style={{ color: '#ef4444' }}>Rs. {budgetData.totalExpense.toLocaleString()}</div>
                        </div>
                        <div className="summary-card" style={{ background: '#f0fdf4', borderLeft: '4px solid #10b981' }}>
                            <div className="card-title">Net Savings</div>
                            <div className="card-value" style={{ color: '#10b981' }}>Rs. {budgetData.savings.toLocaleString()}</div>
                            <div className="card-meta">
                              Savings Ratio: {budgetData.totalIncome > 0 ? ((budgetData.savings / budgetData.totalIncome) * 100).toFixed(1) : 0}%
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }} className="print-flex">

                        {/* INCOME SECTION */}
                        <div className="card">
                            <h3 style={{ borderBottom: '2px solid #3b82f6', paddingBottom: '0.5rem', marginBottom: '1rem', color: '#1e3a8a' }}>INCOME</h3>
                            {budgetData.income.length === 0 ? <p style={{ color: '#94a3b8' }}>No income logged.</p> : (
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                    <tbody>
                                        {budgetData.income.map((inc, i) => (
                                            <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                                <td style={{ padding: '0.5rem 0', color: 'var(--text-main)' }}>{inc.description}</td>
                                                <td style={{ padding: '0.5rem 0', textAlign: 'right', fontWeight: 'bold' }}>Rs. {inc.amount.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* FIXED EXPENSES */}
                        <div className="card">
                            <h3 style={{ borderBottom: '2px solid #f59e0b', paddingBottom: '0.5rem', marginBottom: '1rem', color: '#78350f' }}>FIXED EXPENSES</h3>
                            {budgetData.fixedExpenses.length === 0 ? <p style={{ color: '#94a3b8' }}>No fixed expenses.</p> : (
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                    <tbody>
                                        {budgetData.fixedExpenses.map((exp, i) => (
                                            <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                                <td style={{ padding: '0.5rem 0', color: 'var(--text-main)' }}>
                                                    {exp.description} <br/>
                                                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(exp.date).toLocaleDateString()}</span>
                                                </td>
                                                <td style={{ padding: '0.5rem 0', textAlign: 'right', fontWeight: 'bold', color: '#ea580c' }}>Rs. {exp.amount.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* VARIABLE EXPENSES */}
                        <div className="card">
                            <h3 style={{ borderBottom: '2px solid #ef4444', paddingBottom: '0.5rem', marginBottom: '1rem', color: '#7f1d1d' }}>VARIABLE EXPENSES</h3>
                            {budgetData.variableExpenses.length === 0 ? <p style={{ color: '#94a3b8' }}>No variable expenses.</p> : (
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                    <tbody>
                                        {budgetData.variableExpenses.map((exp, i) => (
                                            <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                                <td style={{ padding: '0.5rem 0', color: 'var(--text-main)' }}>
                                                    {exp.description} <br/>
                                                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(exp.date).toLocaleDateString()}</span>
                                                </td>
                                                <td style={{ padding: '0.5rem 0', textAlign: 'right', fontWeight: 'bold', color: '#dc2626' }}>Rs. {exp.amount.toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* AI NOTES SECTION */}
                        <div className="card" style={{ background: '#f8fafc' }}>
                            <h3 style={{ borderBottom: '2px solid #8b5cf6', paddingBottom: '0.5rem', marginBottom: '1rem', color: '#4c1d95', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span>🧠 AI NOTES & INSIGHTS</span>
                            </h3>
                            <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.85rem', lineHeight: '1.6', color: 'var(--text-main)' }}>
                                {budgetData.notes}
                            </div>
                        </div>

                    </div>
                    
                    {/* FOOTER */}
                    <div style={{ textAlign: 'center', fontSize: '0.75rem', color: '#94a3b8', marginTop: '2rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                        Auto-generated by FinTech Smart Budget Planner • Date: {new Date().toLocaleDateString()}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MonthlyBudget;
