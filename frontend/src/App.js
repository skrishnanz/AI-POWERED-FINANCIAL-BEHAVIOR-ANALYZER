import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import './App.css';

// Pages
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import AddIncome from './pages/AddIncome';
import AddExpense from './pages/AddExpense';
import HouseholdSetup from './pages/HouseholdSetup';
import AddFamilyMember from './pages/AddFamilyMember';
import LoanTracker from './pages/LoanTracker';
import InsuranceTracker from './pages/InsuranceTracker';
import ChildAnalytics from './pages/ChildAnalytics';
import FinanceAnalytics from './pages/FinanceAnalytics';
import AIAdvisor from './pages/AIAdvisor';
import GoalPlanner from './pages/GoalPlanner';
import AssetManager from './pages/AssetManager';
import LoanCalculator from './pages/LoanCalculator';
import Profile from './pages/Profile';
import Calculators from './pages/Calculators';
import InvestmentTracker from './pages/InvestmentTracker';
import MonthlyBudget from './pages/MonthlyBudget';

// Components
import AICopilot from './components/AICopilot';

const NAV_ITEMS = [
  { to: '/dashboard', label: '🏠 Dashboard' },
  { to: '/income', label: '💰 Income' },
  { to: '/expense', label: '💸 Expense' },
  { to: '/goals', label: '🎯 Goals' },
  { to: '/assets', label: '💼 Assets' },
  { to: '/analytics', label: '📊 Analytics' },
  { to: '/advisor', label: '🤖 AI Advisor' },
  { to: '/loan', label: '🏦 Loans' },
  { to: '/insurance', label: '🛡️ Insurance' },
  { to: '/investments', label: '📈 Investments' },
  { to: '/budget', label: '📊 Budget Planner' },
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userId = localStorage.getItem('userId');
  const userName = localStorage.getItem('userName') || 'User';
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/auth');
  };

  useEffect(() => { setMenuOpen(false); setProfileOpen(false); }, [location.pathname]);

  if (!userId) return null;

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <div className="nav-brand-icon">💵</div>
        FinTech
      </div>
      <button
        className="nav-hamburger"
        onClick={() => setMenuOpen(v => !v)}
        aria-label="Toggle navigation"
      >
        <span /><span /><span />
      </button>
      <div className={`nav-links${menuOpen ? ' open' : ''}`}>
        {NAV_ITEMS.map(item => (
          <Link
            key={item.to}
            to={item.to}
            className={`nav-link${location.pathname === item.to ? ' active' : ''}`}
          >
            {item.label}
          </Link>
        ))}

        {/* Profile Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            className="nav-profile-btn"
            onClick={() => setProfileOpen(v => !v)}
            title="Profile"
          >
            <div className="nav-profile-avatar">
              {(userName)[0].toUpperCase()}
            </div>
          </button>
          {profileOpen && (
            <div className="nav-profile-dropdown">
              <div className="npd-user">
                <div className="npd-avatar">{(userName)[0].toUpperCase()}</div>
                <div>
                  <div className="npd-name">{userName}</div>
                  <div className="npd-role">Account Holder</div>
                </div>
              </div>
              <div className="npd-divider" />
              <button className="npd-item" onClick={() => navigate('/profile')}>👤 My Profile</button>
              <button className="npd-item" onClick={() => navigate('/household')}>🏡 Household</button>
              <button className="npd-item" onClick={() => navigate('/family')}>👨‍👩‍👧 Family</button>
              <button className="npd-item" onClick={() => navigate('/calculators')}>🧮 Calculators</button>
              <div className="npd-divider" />
              <button className="npd-item npd-logout" onClick={handleLogout}>🚪 Logout</button>
            </div>
          )}
        </div>
      </div>

      {/* Logout on mobile (outside dropdown) */}
      <button onClick={handleLogout} className="nav-btn-logout" style={{ display: menuOpen ? 'block' : 'none' }}>
        🚪 Logout
      </button>
    </nav>
  );
};

const ProtectedRoute = ({ children }) => {
  const userId = localStorage.getItem('userId');
  return userId ? children : <Navigate to="/auth" />;
};

function App() {
  const userId = localStorage.getItem('userId');

  return (
    <Router>
      <div className="app-container">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/login" element={<Navigate to="/auth" />} />
            <Route path="/signup" element={<Navigate to="/auth" />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/income" element={<ProtectedRoute><AddIncome /></ProtectedRoute>} />
            <Route path="/expense" element={<ProtectedRoute><AddExpense /></ProtectedRoute>} />
            <Route path="/household" element={<ProtectedRoute><HouseholdSetup /></ProtectedRoute>} />
            <Route path="/family" element={<ProtectedRoute><AddFamilyMember /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><FinanceAnalytics /></ProtectedRoute>} />
            <Route path="/child-analytics" element={<ProtectedRoute><ChildAnalytics /></ProtectedRoute>} />
            <Route path="/advisor" element={<ProtectedRoute><AIAdvisor /></ProtectedRoute>} />
            <Route path="/goals" element={<ProtectedRoute><GoalPlanner /></ProtectedRoute>} />
            <Route path="/assets" element={<ProtectedRoute><AssetManager /></ProtectedRoute>} />
            <Route path="/loan" element={<ProtectedRoute><LoanTracker /></ProtectedRoute>} />
            <Route path="/loan/calculator" element={<ProtectedRoute><LoanCalculator /></ProtectedRoute>} />
            <Route path="/insurance" element={<ProtectedRoute><InsuranceTracker /></ProtectedRoute>} />
            <Route path="/investments" element={<ProtectedRoute><InvestmentTracker /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/calculators" element={<ProtectedRoute><Calculators /></ProtectedRoute>} />
            <Route path="/budget" element={<ProtectedRoute><MonthlyBudget /></ProtectedRoute>} />
            <Route path="/" element={<Navigate to="/dashboard" />} />
          </Routes>
        </main>
        {userId && <AICopilot />}
      </div>
    </Router>
  );
}

export default App;