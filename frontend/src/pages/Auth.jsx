import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      if (isLogin) {
        const res = await api.post('/auth/login', { email: formData.email, password: formData.password });
        if (res.data.userId) {
          localStorage.setItem('userId', res.data.userId);
          if (res.data.name) localStorage.setItem('userName', res.data.name);
          if (res.data.email) localStorage.setItem('userEmail', res.data.email);

          navigate('/dashboard');
        } else {
          setError(res.data.message || 'Login failed');
        }
      } else {
        await api.post('/auth/signup', formData);
        setSuccess('Account created! Please sign in.');
        setIsLogin(true);
        setFormData({ ...formData, password: '' });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please try again.');
    }
  };

  const switchMode = (mode) => {
    setIsLogin(mode === 'login');
    setError(''); setSuccess('');
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Logo */}
        <div className="auth-logo">💵 FinTech</div>
        <p className="auth-tagline">Your Personal Finance Dashboard</p>

        {/* Tab Switch */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab${isLogin ? ' active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab${!isLogin ? ' active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Create Account
          </button>
        </div>

        {/* Messages */}
        {error && <div className="alert error" style={{ marginBottom: '1rem' }}>⚠️ {error}</div>}
        {success && <div className="alert success" style={{ marginBottom: '1rem' }}>✅ {success}</div>}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="input-group">
              <label>Full Name</label>
              <input
                type="text"
                required
                placeholder="Krish Mehta"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
          )}
          <div className="input-group">
            <label>Email Address</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
            />
          </div>
          <button type="submit" className="btn-primary">
            {isLogin ? '🚀 Sign In' : '🎉 Create Account'}
          </button>
        </form>

        <p style={{ marginTop: '1.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <span
            onClick={() => switchMode(isLogin ? 'signup' : 'login')}
            style={{ color: 'var(--primary)', fontWeight: '600', cursor: 'pointer' }}
          >
            {isLogin ? 'Sign up free' : 'Sign in instead'}
          </span>
        </p>
      </div>
    </div>
  );
};

export default Auth;
