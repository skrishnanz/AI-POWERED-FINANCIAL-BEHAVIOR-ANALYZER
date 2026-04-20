import os

asset_path = r'c:\Users\MAILEESHWAR K S\OneDrive\Desktop\FinTech\frontend\src\pages\AssetManager.jsx'
with open(asset_path, 'r', encoding='utf-8') as f:
    content = f.read()

replacements = [
    (
        "const EMPTY = { assetType: 'Gold', assetName: '', purchaseValue: '', currentValue: '', purchaseDate: '' };",
        "const EMPTY = { assetType: 'Gold', assetName: '', purchaseValue: '', currentValue: '', purchaseDate: '', ownedBy: 'Self' };"
    ),
    (
        "const [assets, setAssets]       = useState([]);",
        "const [assets, setAssets]       = useState([]);\n  const [familyMembers, setFamilyMembers] = useState([]);"
    ),
    (
        """    try {
      const res = await api.get(`/asset/${userId}`);
      setAssets(res.data);
    } catch (err) { console.error(err); }""",
        """    try {
      const [res, famRes] = await Promise.all([
        api.get(`/asset/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setAssets(res.data);
      setFamilyMembers(famRes.data);
    } catch (err) { console.error(err); }"""
    ),
    (
        """    const payload = {
      ...formData,
      purchaseValue: Number(formData.purchaseValue),
      currentValue:  Number(formData.currentValue),
    };""",
        """    const payload = {
      ...formData,
      purchaseValue: Number(formData.purchaseValue),
      currentValue:  Number(formData.currentValue),
      ownedBy:       formData.ownedBy || 'Self',
    };"""
    ),
    (
        """      currentValue:  a.currentValue,
      purchaseDate:  a.purchaseDate ? a.purchaseDate.substring(0, 10) : ''
    });""",
        """      currentValue:  a.currentValue,
      purchaseDate:  a.purchaseDate ? a.purchaseDate.substring(0, 10) : '',
      ownedBy:       a.ownedBy || 'Self'
    });"""
    ),
    (
        """            <div className="input-group">
              <label>Asset Type</label>""",
        """            <div className="input-group">
              <label>Owned By</label>
              <select value={formData.ownedBy} onChange={e => setFormData({ ...formData, ownedBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Asset Type</label>"""
    ),
    (
        """                  <tr>
                    <th>#</th><th>Type</th><th>Name</th>""",
        """                  <tr>
                    <th>#</th><th>Owned By</th><th>Type</th><th>Name</th>"""
    ),
    (
        """                          <td className="td-muted">{idx + 1}</td>
                          <td><span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>""",
        """                          <td className="td-muted">{idx + 1}</td>
                          <td><span className="badge info">{asset.ownedBy || 'Self'}</span></td>
                          <td><span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>"""
    ),
    (
        """                      <td colSpan="3" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Portfolio Totals</td>""",
        """                      <td colSpan="4" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Portfolio Totals</td>"""
    )
]

for old, new in replacements:
    if old not in content: print(f"WARNING: chunk not found:\\n{old}\\n")
    content = content.replace(old, new)

with open(asset_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("AssetManager updated")
