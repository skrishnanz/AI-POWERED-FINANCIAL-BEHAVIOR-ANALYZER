import os

file_path = r'c:\Users\MAILEESHWAR K S\OneDrive\Desktop\FinTech\frontend\src\pages\AddExpense.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

replacements = [
    (
        "const [formData, setFormData] = useState({ category: '', amount: '', date: today, member: '', memberId: '' });",
        "const [formData, setFormData] = useState({ category: '', amount: '', date: today, member: '', memberId: '', type: 'PERSONAL', paidBy: 'Self', note: '' });"
    ),
    (
        """    const payload = {
      category: formData.category,
      amount: Number(formData.amount),
      member: formData.member || undefined,
      memberId: formData.memberId || undefined,
    };""",
        """    const payload = {
      category: formData.category,
      amount: Number(formData.amount),
      date: formData.date,
      member: formData.type === 'FAMILY' ? undefined : (formData.member || undefined),
      memberId: formData.type === 'FAMILY' ? undefined : (formData.memberId || undefined),
      type: formData.type,
      paidBy: formData.paidBy,
      note: formData.note
    };"""
    ),
    (
        "setFormData({ category: '', amount: '', date: today, member: '', memberId: '' });",
        "setFormData({ category: '', amount: '', date: today, member: '', memberId: '', type: 'PERSONAL', paidBy: 'Self', note: '' });"
    ),
    (
        """    setFormData({
      category: exp.category,
      amount: exp.amount,
      date: exp.date ? new Date(exp.date).toISOString().split('T')[0] : today,
      member: exp.member || '',
      memberId: exp.memberId || ''
    });""",
        """    setFormData({
      category: exp.category,
      amount: exp.amount,
      date: exp.date ? new Date(exp.date).toISOString().split('T')[0] : today,
      member: exp.member || '',
      memberId: exp.memberId || '',
      type: exp.type || 'PERSONAL',
      paidBy: exp.paidBy || 'Self',
      note: exp.note || ''
    });"""
    ),
    (
        """          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Category</label>""",
        """          <form onSubmit={handleSubmit}>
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
              <label>Category</label>"""
    ),
    (
        """            {!isEduCategory && (
              <div className="input-group">
                <label>Family Member (Optional)</label>
                <select
                  value={formData.member}
                  onChange={e => setFormData({ ...formData, member: e.target.value, memberId: '' })}
                >
                  <option value="">None (Personal)</option>""",
        """            {!isEduCategory && formData.type === 'PERSONAL' && (
              <div className="input-group">
                <label>Family Member (Optional)</label>
                <select
                  value={formData.member}
                  onChange={e => setFormData({ ...formData, member: e.target.value, memberId: '' })}
                >
                  <option value="">None (Self)</option>"""
    ),
    (
        """            <button type="submit" className="btn-primary danger">""",
        """            <div className="input-group">
              <label>Note / Description (Optional)</label>
              <input type="text" placeholder="What was this for?" value={formData.note} onChange={e => setFormData({...formData, note: e.target.value})} />
            </div>

            <button type="submit" className="btn-primary danger">"""
    ),
    (
        """                onClick={() => { setEditingId(null); setFormData({ category: '', amount: '', member: '', memberId: '' }); }}""",
        """                onClick={() => { setEditingId(null); setFormData({ category: '', amount: '', date: today, member: '', memberId: '', type: 'PERSONAL', paidBy: 'Self', note: '' }); }}"""
    ),
    (
        """                      <td>
                        {exp.member
                          ? <span className="badge info">{exp.member}</span>
                          : <span className="td-muted">Personal</span>}
                      </td>""",
        """                      <td>
                        {exp.type === 'FAMILY' ? <span className="badge warning">Family</span> :
                        (exp.member ? <span className="badge info">{exp.member}</span> : <span className="badge" style={{background: '#f1f5f9', color: '#64748b'}}>Self</span>)}
                      </td>"""
    )
]

for old, new in replacements:
    if old not in content:
        print(f"WARNING: chunk not found:\\n{old}\\n")
    content = content.replace(old, new)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("AddExpense.jsx updated successfully")
