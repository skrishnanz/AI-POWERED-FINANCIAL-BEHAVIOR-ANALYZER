import os

goal_path = r'c:\Users\MAILEESHWAR K S\OneDrive\Desktop\FinTech\frontend\src\pages\GoalPlanner.jsx'
with open(goal_path, 'r', encoding='utf-8') as f:
    content = f.read()

replacements = [
    (
        "const EMPTY = { goalName: '', category: 'Other', targetAmount: '', currentSavings: '', deadline: '12', priority: 'Medium' };",
        "const EMPTY = { goalName: '', category: 'Other', targetAmount: '', currentSavings: '', deadline: '12', priority: 'Medium', paidBy: 'Self' };"
    ),
    (
        "const [income, setIncome]     = useState([]);",
        "const [income, setIncome]     = useState([]);\n  const [familyMembers, setFamilyMembers] = useState([]);"
    ),
    (
        """      const [gRes, iRes] = await Promise.all([
        api.get(`/goal/${userId}`),
        api.get(`/income/${userId}`)
      ]);
      setGoals(gRes.data);
      setIncome(iRes.data);""",
        """      const [gRes, iRes, fRes] = await Promise.all([
        api.get(`/goal/${userId}`),
        api.get(`/income/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setGoals(gRes.data);
      setIncome(iRes.data);
      setFamilyMembers(fRes.data);"""
    ),
    (
        """    const payload = {
      ...formData,
      targetAmount:   Number(formData.targetAmount),
      currentSavings: Number(formData.currentSavings),
      deadline:       Number(formData.deadline),
    };""",
        """    const payload = {
      ...formData,
      targetAmount:   Number(formData.targetAmount),
      currentSavings: Number(formData.currentSavings),
      deadline:       Number(formData.deadline),
      paidBy:         formData.paidBy || 'Self',
    };"""
    ),
    (
        """      currentSavings: g.currentSavings,
      deadline:       g.deadline,
      priority:       g.priority
    });""",
        """      currentSavings: g.currentSavings,
      deadline:       g.deadline,
      priority:       g.priority,
      paidBy:         g.paidBy || 'Self'
    });"""
    ),
    (
        """            <div className="input-group">
              <label>Category</label>""",
        """            <div className="input-group">
              <label>Funded By</label>
              <select value={formData.paidBy} onChange={e => setFormData({ ...formData, paidBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Category</label>"""
    ),
    (
        """<span style={{ fontSize: '1.4rem' }}>{CATEGORY_ICONS[goal.category] || '🎯'}</span>
                          <span style={{ fontWeight: '800', fontSize: '1rem', color: 'var(--text-main)' }}>{goal.goalName}</span>""",
        """<span style={{ fontSize: '1.4rem' }}>{CATEGORY_ICONS[goal.category] || '🎯'}</span>
                          <span style={{ fontWeight: '800', fontSize: '1rem', color: 'var(--text-main)' }}>{goal.goalName}</span> <span className="badge info" style={{marginLeft: '6px'}}>{goal.paidBy || 'Self'}</span>"""
    ),
    (
        "<th>#</th><th>Goal</th><th>Category</th>",
        "<th>#</th><th>Goal</th><th>Funded By</th><th>Category</th>"
    ),
    (
        """<td className="td-bold">{CATEGORY_ICONS[goal.category]} {goal.goalName}</td>
                          <td><span className="badge info">{goal.category}</span></td>""",
        """<td className="td-bold">{CATEGORY_ICONS[goal.category]} {goal.goalName}</td>
                          <td>{goal.paidBy || 'Self'}</td>
                          <td><span className="badge info">{goal.category}</span></td>"""
    )
]

for old, new in replacements:
    if old not in content: print("WARNING: chunk not found in GoalPlanner")
    content = content.replace(old, new)
with open(goal_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("GoalPlanner updated")
