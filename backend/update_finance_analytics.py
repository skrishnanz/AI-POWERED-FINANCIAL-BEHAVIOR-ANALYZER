import os

fpath = r'c:\Users\MAILEESHWAR K S\OneDrive\Desktop\FinTech\frontend\src\pages\FinanceAnalytics.jsx'
with open(fpath, 'r', encoding='utf-8') as f:
    content = f.read()

replacements = [
    (
        """        assets, totalAssetValue, totalAssetPurchase, totalAssetGain,
        goalsSummary, completedGoals, totalGoals
    } = data;""",
        """        assets, totalAssetValue, totalAssetPurchase, totalAssetGain,
        goalsSummary, completedGoals, totalGoals,
        spenderMap = {}, typeSplit = { PERSONAL: 0, FAMILY: 0 }
    } = data;"""
    ),
    (
        """            {/* ── Income by Earner ── */}
            {Object.keys(earnerMap).length > 0 && (
                <div className="chart-card" style={{ marginBottom: '1.5rem' }}>
                    <div className="chart-header">👨‍👩‍👧 Income by Earner</div>
                    <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.5rem' }}>
                        {Object.entries(earnerMap).map(([name, amount], i) => (
                            <div key={name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: '14px', height: '14px', borderRadius: '3px', background: COLORS[i % COLORS.length] }} />
                                <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{name}</span>
                                <span style={{ color: '#10b981', fontWeight: '800' }}>{fmt(amount)}</span>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({totalIncome > 0 ? (amount / totalIncome * 100).toFixed(1) : 0}%)</span>
                            </div>
                        ))}
                    </div>
                    <div style={{ height: '220px', marginTop: '1rem' }}>
                        <Bar
                            data={{
                                labels: Object.keys(earnerMap),
                                datasets: [{ label: 'Income (₹)', data: Object.values(earnerMap), backgroundColor: COLORS, borderRadius: 8, borderWidth: 0 }]
                            }}
                            options={{ ...barOpts, plugins: { legend: { display: false } } }}
                        />
                    </div>
                </div>
            )}""",
        """            {/* ── Income & Spender Breakdown ── */}
            <div className="charts-grid" style={{ marginBottom: '1.5rem' }}>
                {Object.keys(earnerMap).length > 0 && (
                    <div className="chart-card">
                        <div className="chart-header">👨‍👩‍👧 Income by Earner</div>
                        <div style={{ height: '220px', marginTop: '1.5rem' }}>
                            <Bar
                                data={{ labels: Object.keys(earnerMap), datasets: [{ label: 'Income (₹)', data: Object.values(earnerMap), backgroundColor: COLORS, borderRadius: 8 }] }}
                                options={{ ...barOpts, plugins: { legend: { display: false } } }}
                            />
                        </div>
                    </div>
                )}
                {Object.keys(spenderMap).length > 0 && (
                    <div className="chart-card">
                        <div className="chart-header">💸 Top Spenders</div>
                        <div style={{ height: '220px', marginTop: '1.5rem' }}>
                            <Bar
                                data={{ labels: Object.keys(spenderMap), datasets: [{ label: 'Expense (₹)', data: Object.values(spenderMap), backgroundColor: '#ef4444', borderRadius: 8 }] }}
                                options={{ ...barOpts, plugins: { legend: { display: false } } }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* ── Personal vs Family Split ── */}
            {(typeSplit.PERSONAL > 0 || typeSplit.FAMILY > 0) && (
                <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
                    <div className="summary-card" style={{ borderLeft: '4px solid #10b981' }}>
                        <div className="card-title">Personal Expenses</div>
                        <div className="card-value" style={{ color: '#10b981', fontSize: '1.4rem' }}>{fmt(typeSplit.PERSONAL)}</div>
                    </div>
                    <div className="summary-card" style={{ borderLeft: '4px solid #4f46e5' }}>
                        <div className="card-title">Family / Shared</div>
                        <div className="card-value" style={{ color: '#4f46e5', fontSize: '1.4rem' }}>{fmt(typeSplit.FAMILY)}</div>
                    </div>
                </div>
            )}"""
    )
]

for old, new in replacements:
    if old not in content: print("WARNING: chunk not found in FinanceAnalytics")
    content = content.replace(old, new)
with open(fpath, 'w', encoding='utf-8') as f:
    f.write(content)

print("FinanceAnalytics updated")
