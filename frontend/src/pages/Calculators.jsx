import React, { useState } from 'react';

const fmt = n => `Rs. ${Number(n || 0).toLocaleString()}`;

/* ── EMI Formula ── */
const calcEMI = (P, annualRate, months) => {
    if (!P || !annualRate || !months) return 0;
    const r = annualRate / 100 / 12;
    if (r === 0) return P / months;
    return Math.round(P * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1));
};

/* ── Compound Interest ── */
const calcFV = (P, annualRate, years) => {
    if (!P || !annualRate || !years) return 0;
    return Math.round(P * Math.pow(1 + annualRate / 100, years));
};

/* ── SIP Future Value ── */
const calcSIP = (monthly, annualRate, years) => {
    if (!monthly || !annualRate || !years) return 0;
    const r = annualRate / 100 / 12;
    const n = years * 12;
    if (r === 0) return monthly * n;
    return Math.round(monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r));
};

/* ── Insurance Estimate ── */
const estimatePremium = (age, coverage, type) => {
    const base = { Health: 3000, Term: 5000, Vehicle: 4000, Property: 2500 }[type] || 3000;
    const ageMultiplier = age < 25 ? 0.8 : age < 35 ? 1.0 : age < 45 ? 1.3 : age < 55 ? 1.7 : 2.4;
    const coverageMultiplier = coverage / 1000000; // per Rs. 10L
    return Math.round(base * ageMultiplier * coverageMultiplier * 10);
};

const CALC_TABS = [
    { id: 'basic', label: '🔢 Basic', title: 'Basic Calculator' },
    { id: 'emi', label: '🏦 EMI', title: 'EMI Calculator' },
    { id: 'inflation', label: '📈 Inflation', title: 'Inflation Calculator' },
    { id: 'investment', label: '💹 Investment', title: 'Investment Calculator' },
    { id: 'insurance', label: '🛡️ Insurance', title: 'Insurance Estimator' },
];

/* ═══════════ BASIC CALCULATOR ═══════════ */
const BasicCalc = () => {
    const [display, setDisplay] = useState('0');
    const [prev, setPrev] = useState(null);
    const [op, setOp] = useState(null);
    const [newNum, setNewNum] = useState(true);

    const press = (val) => {
        if (newNum) { setDisplay(String(val)); setNewNum(false); }
        else { setDisplay(d => d === '0' ? String(val) : d + val); }
    };
    const pressOp = (o) => {
        setPrev(parseFloat(display));
        setOp(o);
        setNewNum(true);
    };
    const pressEq = () => {
        if (!prev || !op) return;
        const cur = parseFloat(display);
        const res = op === '+' ? prev + cur : op === '-' ? prev - cur : op === '×' ? prev * cur : op === '÷' && cur !== 0 ? prev / cur : 0;
        setDisplay(String(Math.round(res * 1e8) / 1e8));
        setPrev(null); setOp(null); setNewNum(true);
    };
    const clear = () => { setDisplay('0'); setPrev(null); setOp(null); setNewNum(true); };
    const decimal = () => { if (!display.includes('.')) setDisplay(d => d + '.'); setNewNum(false); };

    const BTN_STYLE = (bg = '#f3f4f6', color = '#1a1d2e') => ({
        padding: '1.1rem', borderRadius: '10px', border: 'none', cursor: 'pointer',
        fontSize: '1.1rem', fontWeight: '700', fontFamily: 'Inter, sans-serif',
        background: bg, color, transition: 'transform 0.1s, opacity 0.1s',
    });

    return (
        <div style={{ maxWidth: '320px', margin: '0 auto' }}>
            <div style={{ background: '#1e2140', borderRadius: '14px', padding: '1.25rem', marginBottom: '1rem', textAlign: 'right' }}>
                {prev && op && <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem' }}>{prev} {op}</div>}
                <div style={{ color: '#fff', fontSize: '2rem', fontWeight: '800', wordBreak: 'break-all' }}>{display}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px' }}>
                {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '=', '+'].map(k => (
                    <button key={k} style={BTN_STYLE(
                        k === '=' ? '#4f46e5' : ['÷', '×', '-', '+'].includes(k) ? '#e0e7ff' : '#f3f4f6',
                        k === '=' ? '#fff' : ['÷', '×', '-', '+'].includes(k) ? '#4f46e5' : '#1a1d2e'
                    )}
                        onClick={() => {
                            if (k === '=') pressEq();
                            else if (['÷', '×', '-', '+'].includes(k)) pressOp(k);
                            else if (k === '.') decimal();
                            else press(k);
                        }}>
                        {k}
                    </button>
                ))}
                <button style={{ ...BTN_STYLE('#fef2f2', '#ef4444'), gridColumn: 'span 4' }} onClick={clear}>C  Clear</button>
            </div>
        </div>
    );
};

/* ═══════════ EMI CALCULATOR ═══════════ */
const EMICalc = () => {
    const [P, setP] = useState('');
    const [r, setR] = useState('');
    const [n, setN] = useState('');
    const [result, setResult] = useState(null);

    const calculate = () => {
        const emi = calcEMI(Number(P), Number(r), Number(n));
        const totalPay = emi * Number(n);
        const totalInterest = totalPay - Number(P);
        setResult({ emi, totalPay, totalInterest });
    };

    return (
        <div style={{ maxWidth: '520px' }}>
            <div style={{ background: '#f0f4ff', padding: '0.85rem 1rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.83rem', color: 'var(--primary)', fontWeight: '600' }}>
                📐 EMI = P × r × (1+r)ⁿ / [(1+r)ⁿ − 1]  &nbsp;|&nbsp;  P = Principal, r = monthly rate, n = months
            </div>
            {[
                { label: 'Principal Amount (Rs. )', val: P, set: setP, ph: 'e.g. 500000' },
                { label: 'Annual Interest Rate (%)', val: r, set: setR, ph: 'e.g. 8.5' },
                { label: 'Tenure (Months)', val: n, set: setN, ph: 'e.g. 60' },
            ].map(({ label, val, set, ph }) => (
                <div className="input-group" key={label}>
                    <label>{label}</label>
                    <input type="number" min="0" placeholder={ph} value={val} onChange={e => set(e.target.value)} />
                </div>
            ))}
            <button className="btn-primary" onClick={calculate}>🧮 Calculate EMI</button>
            {result && (
                <div style={{ marginTop: '1.25rem', display: 'grid', gap: '0.75rem' }}>
                    {[
                        { label: '📋 Monthly EMI', val: fmt(result.emi), color: 'var(--warning)' },
                        { label: '💰 Total Payment', val: fmt(result.totalPay), color: 'var(--danger)' },
                        { label: '📈 Total Interest', val: fmt(result.totalInterest), color: '#8b5cf6' },
                        { label: '🏦 Principal Amount', val: fmt(Number(P)), color: 'var(--primary)' },
                    ].map(({ label, val, color }) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.85rem 1rem', background: '#f8f9ff', borderRadius: '10px', border: '1px solid var(--border)' }}>
                            <span style={{ fontSize: '0.87rem', color: 'var(--text-muted)' }}>{label}</span>
                            <span style={{ fontWeight: '800', color, fontSize: '1rem' }}>{val}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

/* ═══════════ INFLATION CALCULATOR ═══════════ */
const InflationCalc = () => {
    const [cost, setCost] = useState('');
    const [rate, setRate] = useState('6');
    const [years, setYears] = useState('5');
    const [result, setResult] = useState(null);

    const calculate = () => {
        const future = [];
        for (let y = 1; y <= Number(years); y++) {
            future.push({ year: y, cost: Math.round(Number(cost) * Math.pow(1 + Number(rate) / 100, y)) });
        }
        setResult(future);
    };

    return (
        <div style={{ maxWidth: '520px' }}>
            <div style={{ background: '#fff7ed', padding: '0.85rem 1rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.83rem', color: '#c2410c', fontWeight: '600' }}>
                📐 Future Cost = Present Cost × (1 + Rate)^Years
            </div>
            {[
                { label: 'Present Cost (Rs. )', val: cost, set: setCost, ph: 'e.g. 10000' },
                { label: 'Annual Inflation Rate (%)', val: rate, set: setRate, ph: 'e.g. 6' },
                { label: 'Number of Years', val: years, set: setYears, ph: 'e.g. 5' },
            ].map(({ label, val, set, ph }) => (
                <div className="input-group" key={label}>
                    <label>{label}</label>
                    <input type="number" min="0" placeholder={ph} value={val} onChange={e => set(e.target.value)} />
                </div>
            ))}
            <button className="btn-primary warning" onClick={calculate}>📈 Project Inflation</button>
            {result && (
                <div style={{ marginTop: '1.25rem' }}>
                    <div className="table-card">
                        <div className="table-card-header">
                            <span className="table-card-title">Future Cost Projection</span>
                            <span className="record-count">@{rate}% inflation</span>
                        </div>
                        <div className="table-container">
                            <table className="data-table">
                                <thead><tr><th>Year</th><th>Future Cost</th><th>Increase</th></tr></thead>
                                <tbody>
                                    {result.map(({ year, cost: fc }) => (
                                        <tr key={year}>
                                            <td className="td-muted">Year {year}</td>
                                            <td className="td-danger">{fmt(fc)}</td>
                                            <td><span className="badge danger">+{fmt(fc - Number(cost))}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

/* ═══════════ INVESTMENT CALCULATOR ═══════════ */
const InvestmentCalc = () => {
    const [mode, setMode] = useState('lumpsum');
    const [principal, setP] = useState('');
    const [monthly, setM] = useState('');
    const [rate, setRate] = useState('12');
    const [years, setYears] = useState('10');
    const [result, setResult] = useState(null);

    const calculate = () => {
        if (mode === 'lumpsum') {
            const fv = calcFV(Number(principal), Number(rate), Number(years));
            const invested = Number(principal);
            setResult({ fv, invested, returns: fv - invested, label: 'Compound Growth' });
        } else {
            const fv = calcSIP(Number(monthly), Number(rate), Number(years));
            const invested = Number(monthly) * 12 * Number(years);
            setResult({ fv, invested, returns: fv - invested, label: 'SIP Growth' });
        }
    };

    return (
        <div style={{ maxWidth: '520px' }}>
            {/* Mode Toggle */}
            <div style={{ display: 'flex', background: '#f3f4f6', borderRadius: '8px', padding: '4px', marginBottom: '1.25rem' }}>
                {[['lumpsum', '💰 Lump Sum'], ['sip', '📅 SIP (Monthly)']].map(([m, l]) => (
                    <button key={m} onClick={() => { setMode(m); setResult(null); }}
                        style={{
                            flex: 1, padding: '0.55rem', borderRadius: '6px', border: 'none', cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: '600', fontSize: '0.875rem',
                            background: mode === m ? 'white' : 'transparent', color: mode === m ? 'var(--primary)' : 'var(--text-muted)',
                            boxShadow: mode === m ? '0 1px 4px rgba(0,0,0,0.1)' : 'none'
                        }}>
                        {l}
                    </button>
                ))}
            </div>
            <div style={{ background: '#f0fff4', padding: '0.85rem 1rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.83rem', color: '#065f46', fontWeight: '600' }}>
                {mode === 'lumpsum' ? '📐 FV = P × (1 + r)ⁿ  — Compound growth' : '📐 FV = PMT × [(1+r)ⁿ − 1] / r × (1+r)  — SIP formula'}
            </div>
            {mode === 'lumpsum' ? (
                <div className="input-group"><label>Investment Amount (Rs. )</label>
                    <input type="number" min="0" placeholder="e.g. 100000" value={principal} onChange={e => setP(e.target.value)} /></div>
            ) : (
                <div className="input-group"><label>Monthly SIP Amount (Rs. )</label>
                    <input type="number" min="0" placeholder="e.g. 5000" value={monthly} onChange={e => setM(e.target.value)} /></div>
            )}
            {[
                { label: 'Expected Annual Returns (%)', val: rate, set: setRate, ph: 'e.g. 12' },
                { label: 'Investment Period (Years)', val: years, set: setYears, ph: 'e.g. 10' },
            ].map(({ label, val, set, ph }) => (
                <div className="input-group" key={label}>
                    <label>{label}</label>
                    <input type="number" min="0" placeholder={ph} value={val} onChange={e => set(e.target.value)} />
                </div>
            ))}
            <button className="btn-primary success" onClick={calculate}>💹 Calculate Returns</button>
            {result && (
                <div style={{ marginTop: '1.25rem', display: 'grid', gap: '0.75rem' }}>
                    {[
                        { label: '💹 Future Value', val: result.fv >= 100000 ? `Rs. ${(result.fv / 100000).toFixed(2)}L` : fmt(result.fv), color: 'var(--success)' },
                        { label: '💰 Amount Invested', val: fmt(result.invested), color: 'var(--primary)' },
                        { label: '📈 Estimated Returns', val: result.returns >= 100000 ? `Rs. ${(result.returns / 100000).toFixed(2)}L` : fmt(result.returns), color: '#8b5cf6' },
                    ].map(({ label, val, color }) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.85rem 1rem', background: '#f0fff4', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                            <span style={{ fontSize: '0.87rem', color: 'var(--text-muted)' }}>{label}</span>
                            <span style={{ fontWeight: '800', color, fontSize: '1rem' }}>{val}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

/* ═══════════ INSURANCE ESTIMATOR ═══════════ */
const InsuranceCalc = () => {
    const [age, setAge] = useState('');
    const [coverage, setCoverage] = useState('');
    const [type, setType] = useState('Health');
    const [result, setResult] = useState(null);

    const calculate = () => {
        const annual = estimatePremium(Number(age), Number(coverage), type);
        const monthly = Math.round(annual / 12);
        setResult({ annual, monthly });
    };

    return (
        <div style={{ maxWidth: '520px' }}>
            <div style={{ background: '#eff6ff', padding: '0.85rem 1rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.83rem', color: '#1e40af', fontWeight: '600' }}>
                ⚠️ This is an estimate only. Actual premiums vary by insurer, health status, and policy terms.
            </div>
            <div className="input-group">
                <label>Insurance Type</label>
                <select value={type} onChange={e => setType(e.target.value)}>
                    {['Health', 'Term', 'Vehicle', 'Property'].map(t => <option key={t} value={t}>{t} Insurance</option>)}
                </select>
            </div>
            {[
                { label: 'Your Age', val: age, set: setAge, ph: 'e.g. 30', max: 70 },
                { label: 'Coverage Amount (Rs. )', val: coverage, set: setCoverage, ph: 'e.g. 1000000' },
            ].map(({ label, val, set, ph, max }) => (
                <div className="input-group" key={label}>
                    <label>{label}</label>
                    <input type="number" min="0" max={max} placeholder={ph} value={val} onChange={e => set(e.target.value)} />
                </div>
            ))}
            <button className="btn-primary info" onClick={calculate}>🛡️ Estimate Premium</button>
            {result && (
                <div style={{ marginTop: '1.25rem', display: 'grid', gap: '0.75rem' }}>
                    {[
                        { label: '📅 Estimated Annual Premium', val: fmt(result.annual), color: 'var(--info)' },
                        { label: '💸 Monthly Equivalent', val: fmt(result.monthly), color: 'var(--primary)' },
                    ].map(({ label, val, color }) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.85rem 1rem', background: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                            <span style={{ fontSize: '0.87rem', color: 'var(--text-muted)' }}>{label}</span>
                            <span style={{ fontWeight: '800', color, fontSize: '1rem' }}>{val}</span>
                        </div>
                    ))}
                    <div style={{ padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        💡 Tip: Higher age = higher premium. Compare 3+ insurers before buying. Consider term insurance for maximum life cover.
                    </div>
                </div>
            )}
        </div>
    );
};

/* ═══════════ MAIN CALCULATORS PAGE ═══════════ */
const Calculators = () => {
    const [activeTab, setActiveTab] = useState('emi');

    const CALC_COMPONENTS = {
        basic: <BasicCalc />,
        emi: <EMICalc />,
        inflation: <InflationCalc />,
        investment: <InvestmentCalc />,
        insurance: <InsuranceCalc />,
    };

    return (
        <div>
            {/* Page Header */}
            <div className="page-header">
                <div className="page-header-left">
                    <h1 className="page-title">🧮 Financial Calculators</h1>
                    <p className="page-subtitle">Powerful tools to plan your financial future</p>
                </div>
            </div>

            {/* Tab Bar */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '1.5rem', background: '#f3f4f6', padding: '6px', borderRadius: '12px' }}>
                {CALC_TABS.map(({ id, label }) => (
                    <button
                        key={id}
                        onClick={() => setActiveTab(id)}
                        style={{
                            flex: '1 1 auto', minWidth: '100px',
                            padding: '0.6rem 1rem', borderRadius: '8px', border: 'none',
                            cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: '600',
                            fontSize: '0.87rem', transition: 'all 0.2s',
                            background: activeTab === id ? 'white' : 'transparent',
                            color: activeTab === id ? 'var(--primary)' : 'var(--text-muted)',
                            boxShadow: activeTab === id ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
                        }}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {/* Calculator Panel */}
            <div className="chart-card">
                <div className="chart-header" style={{ marginBottom: '1.5rem' }}>
                    {CALC_TABS.find(t => t.id === activeTab)?.title}
                </div>
                {CALC_COMPONENTS[activeTab]}
            </div>
        </div>
    );
};

export default Calculators;
