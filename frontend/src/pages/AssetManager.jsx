import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Title, Tooltip, Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const ASSET_TYPES = [
  'Gold', 'Land', 'House', 'Car', 'Bike', 'Mutual Fund',
  'Stocks', 'Crypto', 'Fixed Deposit', 'Savings Account', 'Other'
];
const TYPE_ICONS = {
  Gold: '🏅', Land: '🌾', House: '🏠', Car: '🚗', Bike: '🏍️',
  'Mutual Fund': '📈', Stocks: '📊', Crypto: '₿',
  'Fixed Deposit': '🏦', 'Savings Account': '💰', Other: '💼'
};

const EMPTY = { assetType: 'Gold', customAssetType: '', assetName: '', purchaseValue: '', currentValue: '', purchaseDate: '', ownedBy: 'Self' };
const fmt   = n => `Rs. ${Number(n || 0).toLocaleString()}`;

const AssetManager = () => {
  const [formData, setFormData]   = useState(EMPTY);
  const [assets, setAssets]       = useState([]);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [message, setMessage]     = useState({ text: '', type: '' });
  const [editingId, setEditingId] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const userId = localStorage.getItem('userId');

  const fetchAssets = useCallback(async () => {
    try {
      const [res, famRes] = await Promise.all([
        api.get(`/asset/${userId}`),
        api.get(`/family/${userId}`)
      ]);
      setAssets(res.data);
      setFamilyMembers(famRes.data);
    } catch (err) { console.error(err); }
  }, [userId]);

  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalAssetType = formData.assetType === 'Other' ? formData.customAssetType : formData.assetType;
    const payload = {
      ...formData,
      assetType: finalAssetType,
      purchaseValue: Number(formData.purchaseValue),
      currentValue:  Number(formData.currentValue),
      ownedBy:       formData.ownedBy || 'Self',
    };
    try {
      if (editingId) {
        await api.put(`/asset/${editingId}`, payload);
        showMsg('✅ Asset updated!');
        setEditingId(null);
      } else {
        await api.post('/asset/add', { ...payload, userId });
        showMsg('✅ Asset added!');
      }
      setFormData(EMPTY);
      fetchAssets();
    } catch (err) { showMsg('❌ Failed to save asset', 'error'); }
  };

  const handleEdit = (a) => {
    setEditingId(a._id);
    const isOther = !ASSET_TYPES.includes(a.assetType);
    setFormData({
      assetType:     isOther ? 'Other' : a.assetType,
      customAssetType: isOther ? a.assetType : '',
      assetName:     a.assetName,
      purchaseValue: a.purchaseValue,
      currentValue:  a.currentValue,
      purchaseDate:  a.purchaseDate ? a.purchaseDate.substring(0, 10) : '',
      ownedBy:       a.ownedBy || 'Self'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this asset?')) return;
    try {
      await api.delete(`/asset/${id}`);
      showMsg('🗑️ Asset deleted!');
      fetchAssets();
      if (editingId === id) { setEditingId(null); setFormData(EMPTY); }
    } catch (err) { showMsg('❌ Failed to delete asset', 'error'); }
  };

  const handlePredict = async () => {
    if(!formData.currentValue) return showMsg('❌ Please enter current value first', 'error');
    setPrediction(null);
    setIsPredicting(true);
    try {
      const res = await api.post('/ai/predict-asset', { assetType: formData.assetType, currentValue: Number(formData.currentValue) });
      setPrediction(res.data);
    } catch(err) {
      showMsg('❌ Failed to predict', 'error');
    } finally {
      setIsPredicting(false);
    }
  };

  /* ── Aggregations ── */
  const totalPurchase  = assets.reduce((a, c) => a + c.purchaseValue, 0);
  const totalCurrent   = assets.reduce((a, c) => a + c.currentValue, 0);
  const totalGain      = totalCurrent - totalPurchase;
  const gainPct        = totalPurchase > 0 ? ((totalGain / totalPurchase) * 100).toFixed(1) : 0;

  const bestAsset      = assets.reduce((best, a) => {
    const gain = a.currentValue - a.purchaseValue;
    return (!best || gain > (best.currentValue - best.purchaseValue)) ? a : best;
  }, null);

  /* ── Bar Chart ── */
  const COLORS = ['#4f46e5','#10b981','#f59e0b','#ef4444','#0ea5e9','#8b5cf6','#ec4899','#64748b'];
  const barData = {
    labels: assets.map(a => a.assetName || a.assetType),
    datasets: [
      {
        label: 'Purchase Value',
        data: assets.map(a => a.purchaseValue),
        backgroundColor: 'rgba(79,70,229,0.35)',
        borderColor: '#4f46e5',
        borderWidth: 2,
        borderRadius: 4,
      },
      {
        label: 'Current Value',
        data: assets.map(a => a.currentValue),
        backgroundColor: assets.map((a, i) =>
          a.currentValue >= a.purchaseValue ? 'rgba(16,185,129,0.7)' : 'rgba(239,68,68,0.7)'
        ),
        borderRadius: 4,
      }
    ]
  };
  const barOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top' } },
    scales: { y: { ticks: { callback: v => `Rs. ${(v/1000).toFixed(0)}K` } } }
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">💼 Asset Manager</h1>
          <p className="page-subtitle">Track your portfolio and calculate asset appreciation</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div className="summary-card income-card" style={{ padding: '1rem 1.5rem', margin: 0 }}>
            <div className="card-title">Total Assets</div>
            <div className="card-value income" style={{ fontSize: '1.3rem' }}>{fmt(totalCurrent)}</div>
          </div>
          <div className="summary-card" style={{ padding: '1rem 1.5rem', margin: 0, '--c1': totalGain >= 0 ? '#10b981' : '#ef4444', '--c2': totalGain >= 0 ? '#34d399' : '#f87171' }}>
            <div className="card-title">Total {totalGain >= 0 ? 'Gain' : 'Loss'}</div>
            <div className="card-value" style={{ color: totalGain >= 0 ? 'var(--success)' : 'var(--danger)', fontSize: '1.3rem' }}>
              {totalGain >= 0 ? '+' : ''}{fmt(totalGain)} ({gainPct}%)
            </div>
          </div>
        </div>
      </div>

      <div className="page-layout">
        {/* Form Card */}
        <div className="form-card">
          <div className="form-title">{editingId ? '✏️ Edit Asset' : '➕ Add Asset'}</div>
          {message.text && <div className={`alert ${message.type}`}>{message.text}</div>}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Owned By</label>
              <select value={formData.ownedBy} onChange={e => setFormData({ ...formData, ownedBy: e.target.value })}>
                <option value="Self">Self</option>
                {familyMembers.map(m => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Asset Type</label>
              <select value={!ASSET_TYPES.includes(formData.assetType) && formData.assetType ? 'Other' : formData.assetType} onChange={e => setFormData({ ...formData, assetType: e.target.value })}>
                {ASSET_TYPES.map(t => <option key={t} value={t}>{TYPE_ICONS[t]} {t}</option>)}
              </select>
            </div>
            {(!ASSET_TYPES.includes(formData.assetType) && formData.assetType) || formData.assetType === 'Other' ? (
              <div className="input-group fade-in">
                <label>Custom Asset Type</label>
                <input
                  type="text"
                  required
                  placeholder="Select or type custom option"
                  value={formData.customAssetType}
                  onChange={e => setFormData({ ...formData, customAssetType: e.target.value })}
                />
              </div>
            ) : null}
            <div className="input-group">
              <label>Asset Name</label>
              <input type="text" required placeholder="e.g. SBI Gold Coin, DLF Shares"
                value={formData.assetName}
                onChange={e => setFormData({ ...formData, assetName: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Purchase Value (Rs. )</label>
              <input type="number" required min="0" placeholder="0"
                value={formData.purchaseValue}
                onChange={e => setFormData({ ...formData, purchaseValue: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Current Value (Rs. )</label>
              <input type="number" required min="0" placeholder="0"
                value={formData.currentValue}
                onChange={e => setFormData({ ...formData, currentValue: e.target.value })} />
            </div>
            <div className="input-group">
              <label>Purchase Date</label>
              <input type="date" value={formData.purchaseDate}
                onChange={e => setFormData({ ...formData, purchaseDate: e.target.value })} />
            </div>

            <button type="button" onClick={handlePredict} disabled={isPredicting} style={{ display: 'block', width: '100%', background: '#e0e7ff', color: '#4338ca', padding: '0.8rem', borderRadius: '8px', border: '1px solid #c7d2fe', fontWeight: 'bold', marginBottom: '1rem', cursor: isPredicting ? 'not-allowed' : 'pointer', opacity: isPredicting ? 0.7 : 1 }}>
              {isPredicting ? '⏳ Predicting...' : `🤖 Predict Future Growth for ${formData.assetType}`}
            </button>
            
            {prediction && prediction.predictions && (
               <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.9rem' }}>
                 <strong style={{color: '#166534'}}>AI Prediction for {formData.assetType}:</strong> <br/>
                 {prediction.isFallback && (
                   <div style={{color: '#854d0e', background: '#fefce8', padding: '0.5rem', borderRadius: '4px', margin: '0.5rem 0', border: '1px solid #fef08a'}}>
                     ⚠️ Prediction unavailable, showing estimated growth
                   </div>
                 )}
                 <div style={{marginTop: '0.5rem', marginBottom: '0.5rem'}}>Base Value Check: {fmt(prediction.currentValue)}</div>
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.8rem' }}>
                   <div style={{ background: '#fff', padding: '0.5rem', borderRadius: '4px', border: '1px solid #dcfce7' }}>
                     <span style={{ fontSize: '0.75rem', color: '#166534', display: 'block', fontWeight: 'bold' }}>Risk Level</span>
                     <span style={{ color: '#000', fontWeight: 'bold' }}>{prediction.riskLevel || 'Medium'}</span>
                   </div>
                   <div style={{ background: '#fff', padding: '0.5rem', borderRadius: '4px', border: '1px solid #dcfce7' }}>
                     <span style={{ fontSize: '0.75rem', color: '#166534', display: 'block', fontWeight: 'bold' }}>Suggestion</span>
                     <span style={{ color: '#000', fontWeight: 'bold', textTransform: 'uppercase' }}>{prediction.suggestion || 'Hold'}</span>
                   </div>
                 </div>
                 {prediction.predictions.map(p => (
                   <div key={p.year}>
                     Predicted Value ({p.year} Year{p.year > 1 ? 's': ''}): <strong style={{color: '#15803d'}}>{fmt(p.value)}</strong> <span style={{color: '#16a34a'}}>({p.growth})</span>
                   </div>
                 ))}
               </div>
            )}

            <button type="submit" className="btn-primary success">
              {editingId ? '💾 Update Asset' : '➕ Add Asset'}
            </button>
            {editingId && (
              <button type="button" className="btn-secondary"
                onClick={() => { setEditingId(null); setFormData(EMPTY); }}>
                ✕ Cancel
              </button>
            )}
          </form>
        </div>

        {/* Right Panel */}
        <div>
          {/* Quick stats row */}
          <div className="dashboard-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="summary-card">
              <div className="card-icon indigo">💼</div>
              <div className="card-title">Total Assets</div>
              <div className="card-value" style={{ color: 'var(--primary)', fontSize: '1.4rem' }}>{assets.length}</div>
              <div className="card-meta">in your portfolio</div>
            </div>
            <div className="summary-card income-card">
              <div className="card-icon green">📈</div>
              <div className="card-title">Invested</div>
              <div className="card-value income" style={{ fontSize: '1.4rem' }}>{fmt(totalPurchase)}</div>
              <div className="card-meta">purchase value</div>
            </div>
            <div className="summary-card" style={{ '--c1': totalGain >= 0 ? '#10b981' : '#ef4444', '--c2': '#34d399' }}>
              <div className="card-icon" style={{ background: totalGain >= 0 ? 'var(--success-light)' : 'var(--danger-light)' }}>
                {totalGain >= 0 ? '🏆' : '📉'}
              </div>
              <div className="card-title">Best Asset</div>
              <div className="card-value" style={{ color: '#10b981', fontSize: '1.1rem' }}>
                {bestAsset ? `${TYPE_ICONS[bestAsset.assetType]} ${bestAsset.assetName}` : '—'}
              </div>
              {bestAsset && (
                <div className="card-meta">
                  +{fmt(bestAsset.currentValue - bestAsset.purchaseValue)} gain
                </div>
              )}
            </div>
          </div>

          {/* Bar Chart */}
          {assets.length > 0 && (
            <div className="chart-card" style={{ marginBottom: '1.5rem' }}>
              <div className="chart-header">📊 Asset Value Comparison</div>
              <div style={{ height: '260px' }}>
                <Bar data={barData} options={barOpts} />
              </div>
            </div>
          )}

          {/* Table */}
          <div className="table-card">
            <div className="table-card-header">
              <span className="table-card-title">📋 Asset Portfolio</span>
              <span className="record-count">{assets.length} assets</span>
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th><th>Owned By</th><th>Type</th><th>Name</th>
                    <th>Purchased</th><th>Current Value</th>
                    <th>Gain / Loss</th><th>Return %</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.length === 0 ? (
                    <tr><td colSpan="8">
                      <div className="empty-state">
                        <div className="empty-state-icon">💼</div>
                        <div className="empty-state-text">No assets added yet. Add your first asset!</div>
                      </div>
                    </td></tr>
                  ) : (
                    assets.map((asset, idx) => {
                      const gain    = asset.currentValue - asset.purchaseValue;
                      const retPct  = asset.purchaseValue > 0 ? ((gain / asset.purchaseValue) * 100).toFixed(1) : 0;
                      const isUp    = gain >= 0;
                      return (
                        <tr key={asset._id}>
                          <td className="td-muted">{idx + 1}</td>
                          <td><span className="badge info">{asset.ownedBy || 'Self'}</span></td>
                          <td><span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '1.2rem' }}>{TYPE_ICONS[asset.assetType] || '💼'}</span>
                            <span className="badge info">{asset.assetType}</span>
                          </span></td>
                          <td className="td-bold">{asset.assetName}</td>
                          <td>{fmt(asset.purchaseValue)}</td>
                          <td className="td-primary">{fmt(asset.currentValue)}</td>
                          <td className={isUp ? 'td-success' : 'td-danger'}>
                            {isUp ? '+' : ''}{fmt(gain)}
                          </td>
                          <td>
                            <span className="badge" style={{
                              background: isUp ? 'var(--success-light)' : 'var(--danger-light)',
                              color: isUp ? '#065f46' : '#991b1b'
                            }}>
                              {isUp ? '▲' : '▼'} {Math.abs(retPct)}%
                            </span>
                          </td>
                          <td>
                            <div className="actions" style={{ justifyContent: 'flex-end' }}>
                              <button onClick={() => handleEdit(asset)} className="btn-icon edit">Edit</button>
                              <button onClick={() => handleDelete(asset._id)} className="btn-icon delete">Delete</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {assets.length > 0 && (
                  <tfoot>
                    <tr style={{ background: '#f8fafc', fontWeight: '700' }}>
                      <td colSpan="4" style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>Portfolio Totals</td>
                      <td style={{ padding: '1rem 1.25rem' }}>{fmt(totalPurchase)}</td>
                      <td style={{ padding: '1rem 1.25rem', color: 'var(--primary)', fontWeight: '800' }}>{fmt(totalCurrent)}</td>
                      <td style={{ padding: '1rem 1.25rem', color: totalGain >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: '800' }}>
                        {totalGain >= 0 ? '+' : ''}{fmt(totalGain)}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span className="badge" style={{ background: totalGain >= 0 ? 'var(--success-light)' : 'var(--danger-light)', color: totalGain >= 0 ? '#065f46' : '#991b1b' }}>
                          {totalGain >= 0 ? '▲' : '▼'} {Math.abs(gainPct)}%
                        </span>
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssetManager;
