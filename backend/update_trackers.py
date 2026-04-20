import os

# Update LoanTracker.jsx
loan_path = r'c:\Users\MAILEESHWAR K S\OneDrive\Desktop\FinTech\frontend\src\pages\LoanTracker.jsx'
with open(loan_path, 'r', encoding='utf-8') as f:
    loan_content = f.read()

loan_replacements = [
    (
        "const EMPTY = { loanType: '', loanAmount: '', interestRate: '', tenure: '', emi: '', remaining: '', assetCollateral: '' };",
        "const EMPTY = { loanType: '', loanAmount: '', interestRate: '', tenure: '', emi: '', remaining: '', assetCollateral: '', takenBy: 'Self' };"
    ),
    (
        "const [income, setIncome]       = useState([]);",
        "const [income, setIncome]       = useState([]);\n  const [familyMembers, setFamilyMembers] = useState([]);"
    ),
    (
        """      const [lRes, iRes] = await Promise.all([
        api.get(`/loan/${userId}`),
        api.get(`/income/${userId}`)
      ]);
      setLoans(lRes.data);
      setIncome(iRes.data);""",
        """      const [lRes, iRes, fRes] = await Promise.all([
        api.get(`/loan/${userId}`),
        api.get(`/income/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setLoans(lRes.data);
      setIncome(iRes.data);
      setFamilyMembers(fRes.data);"""
    ),
    (
        """    const payload = {
      loanType:        formData.loanType,
      loanAmount:      Number(formData.loanAmount) || 0,
      interestRate:    Number(formData.interestRate) || 0,
      tenure:          Number(formData.tenure) || 0,
      emi:             Number(formData.emi),
      remaining:       Number(formData.remaining),
      assetCollateral: formData.assetCollateral || '',
    };""",
        """    const payload = {
      loanType:        formData.loanType,
      loanAmount:      Number(formData.loanAmount) || 0,
      interestRate:    Number(formData.interestRate) || 0,
      tenure:          Number(formData.tenure) || 0,
      emi:             Number(formData.emi),
      remaining:       Number(formData.remaining),
      assetCollateral: formData.assetCollateral || '',
      takenBy:         formData.takenBy || 'Self',
    };"""
    ),
    (
        """      loanAmount:      String(loan.loanAmount || ''),
      interestRate:    String(loan.interestRate || ''),
      tenure:          String(loan.tenure || ''),
      emi:             String(loan.emi),
      remaining:       String(loan.remaining),
      assetCollateral: loan.assetCollateral || ''""",
        """      loanAmount:      String(loan.loanAmount || ''),
      interestRate:    String(loan.interestRate || ''),
      tenure:          String(loan.tenure || ''),
      emi:             String(loan.emi),
      remaining:       String(loan.remaining),
      assetCollateral: loan.assetCollateral || '',
      takenBy:         loan.takenBy || 'Self'"""
    ),
    (
        """            <div className="input-group">
              <label>Loan Type</label>""",
        """            <div className="input-group">
              <label>Taken By</label>
              <select value={formData.takenBy} onChange={e => setFormData({ ...formData, takenBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Loan Type</label>"""
    ),
    (
        """                  <th>#</th><th>Loan Type</th><th>Amount</th>""",
        """                  <th>#</th><th>Taken By</th><th>Loan Type</th><th>Amount</th>"""
    ),
    (
        """                      <td className="td-muted">{idx + 1}</td>
                      <td className="td-bold">{loan.loanType}</td>""",
        """                      <td className="td-muted">{idx + 1}</td>
                      <td><span className="badge info">{loan.takenBy || 'Self'}</span></td>
                      <td className="td-bold">{loan.loanType}</td>"""
    ),
    (
        """                    <td colSpan="4" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Totals</td>""",
        """                    <td colSpan="5" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Totals</td>"""
    )
]

for old, new in loan_replacements:
    if old not in loan_content: print("WARNING: chunk not found in LoanTracker")
    loan_content = loan_content.replace(old, new)
with open(loan_path, 'w', encoding='utf-8') as f:
    f.write(loan_content)

# Update InsuranceTracker.jsx
ins_path = r'c:\Users\MAILEESHWAR K S\OneDrive\Desktop\FinTech\frontend\src\pages\InsuranceTracker.jsx'
with open(ins_path, 'r', encoding='utf-8') as f:
    ins_content = f.read()

ins_replacements = [
    (
        "const [formData, setFormData]   = useState({ type: '', premium: '', renewalDate: '' });",
        "const [formData, setFormData]   = useState({ type: '', premium: '', renewalDate: '', ownedBy: 'Self' });\n  const [familyMembers, setFamilyMembers] = useState([]);"
    ),
    (
        """    try {
      const res = await api.get(`/insurance/${userId}`);
      setInsurances(res.data);
    } catch (err) { console.error(err); }""",
        """    try {
      const [insRes, famRes] = await Promise.all([
        api.get(`/insurance/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setInsurances(insRes.data);
      setFamilyMembers(famRes.data);
    } catch (err) { console.error(err); }"""
    ),
    (
        "setFormData({ type: '', premium: '', renewalDate: '' });",
        "setFormData({ type: '', premium: '', renewalDate: '', ownedBy: 'Self' });"
    ),
    (
        "setFormData({ type: ins.type, premium: ins.premium, renewalDate: formattedDate });",
        "setFormData({ type: ins.type, premium: ins.premium, renewalDate: formattedDate, ownedBy: ins.ownedBy || 'Self' });"
    ),
    (
        """            <div className="input-group">
              <label>Insurance Type</label>""",
        """            <div className="input-group">
              <label>Owned By</label>
              <select value={formData.ownedBy} onChange={e => setFormData({ ...formData, ownedBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Insurance Type</label>"""
    ),
    (
        "<th>#</th>\n                  <th>Policy Type</th>",
        "<th>#</th>\n                  <th>Owned By</th>\n                  <th>Policy Type</th>"
    ),
    (
        """                        <td className="td-muted">{idx + 1}</td>
                        <td className="td-bold">{ins.type}</td>""",
        """                        <td className="td-muted">{idx + 1}</td>
                        <td><span className="badge info">{ins.ownedBy || 'Self'}</span></td>
                        <td className="td-bold">{ins.type}</td>"""
    ),
    (
        """<td colSpan="2" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Total
                    </td>""",
        """<td colSpan="3" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Total
                    </td>"""
    )
]

for old, new in ins_replacements:
    if old not in ins_content: print("WARNING: chunk not found in InsuranceTracker")
    ins_content = ins_content.replace(old, new)
with open(ins_path, 'w', encoding='utf-8') as f:
    f.write(ins_content)

print("Trackers updated successfully")
