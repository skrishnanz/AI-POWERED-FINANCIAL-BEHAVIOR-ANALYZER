import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('Dashboard.jsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Lines to replace (1-indexed): 423-435
# Replace the 13-line block from line 423 to line 435 inclusive

new_block = [
    "      <SectionHeader icon=\"\U0001f4b8\" title=\"Expense Breakdown\" subtitle={`Total spend \u2014 ${DATE_PRESETS.find(p => p.key === activePreset)?.label}`} />\n",
    "      <div className=\"db-grid-4\">\n",
    "        <MetricCard accent=\"red\" icon=\"\U0001f9fe\" label=\"Total Expense (Period)\" value={fmt(totalExpense)}\n",
    "          sub={`Base: ${fmt(baseExpense)}`}\n",
    "          badge={burnRate > 100 ? { text: 'Overspend', color: 'red' } : null}\n",
    "        />\n",
    "        <MetricCard accent=\"red\" icon=\"\U0001f4c5\" label=\"EMI (Monthly)\" value={fmt(totalEMI)} sub={`${data.loans.length} active loan(s)`} />\n",
    "        <MetricCard accent=\"red\" icon=\"\U0001f5d3\" label=\"Insurance (Monthly)\" value={fmt(Math.round(totalInsMonthly))}\n",
    "          sub={`${data.insurances.length} polic${data.insurances.length === 1 ? 'y' : 'ies'}`}\n",
    "        />\n",
    "        <MetricCard accent=\"red\" icon=\"\U0001f4c6\" label=\"Net Savings\" value={fmt(netSavings)}\n",
    "          sub={`Savings Rate: ${pct(savingsRatio)}`}\n",
    "          badge={netSavings >= 0 ? { text: 'Positive', color: 'green' } : { text: 'Deficit', color: 'red' }}\n",
    "        />\n",
    "      </div>\n",
]

# Replace lines 423-435 (index 422-434)
new_lines = lines[:422] + new_block + lines[435:]

with open('Dashboard.jsx', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print(f'Done. New file has {len(new_lines)} lines (was {len(lines)})')
