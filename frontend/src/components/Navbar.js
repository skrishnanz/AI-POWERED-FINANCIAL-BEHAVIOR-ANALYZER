import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const Navbar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const navLinks = [
        { path: '/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/income', label: 'Income', icon: '💰' },
        { path: '/expense', label: 'Expense', icon: '💸' },
        { path: '/goals', label: 'Goals', icon: '🎯' },
        { path: '/assets', label: 'Assets', icon: '💼' },
        { path: '/analytics', label: 'Analytics', icon: '📈' },
        { path: '/advisor', label: 'AI Advisor', icon: '🤖' }
    ];

    const handleLogout = () => {
        localStorage.clear();
        navigate('/');
    };

    if (location.pathname === '/' || location.pathname === '/signup') return null; // Hide on auth pages

    return (
        <nav style={{
            background: '#ffffff',
            borderBottom: '1px solid #e5e7eb',
            position: 'sticky',
            top: 0,
            zIndex: 1000,
            padding: '0 1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
        }}>
            <div style={{
                maxWidth: '1200px',
                margin: '0 auto',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                height: '64px'
            }}>
                {/* Logo */}
                <Link to="/dashboard" style={{
                    textDecoration: 'none',
                    fontSize: '1.4rem',
                    fontWeight: '800',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    letterSpacing: '-0.5px'
                }}>
                    <span style={{ fontSize: '1.6rem' }}>🏦</span> FinTech AI
                </Link>

                {/* Desktop Nav Links */}
                <div className="desktop-nav" style={{
                    display: 'flex',
                    gap: '1rem',
                    alignItems: 'center'
                }}>
                    {navLinks.map(link => (
                        <Link 
                            key={link.path} 
                            to={link.path} 
                            style={{
                                textDecoration: 'none',
                                color: location.pathname.startsWith(link.path) ? 'var(--primary)' : 'var(--text-muted)',
                                fontWeight: location.pathname.startsWith(link.path) ? '700' : '600',
                                fontSize: '0.9rem',
                                padding: '0.5rem 0.75rem',
                                borderRadius: '8px',
                                background: location.pathname.startsWith(link.path) ? 'var(--primary-light)' : 'transparent',
                                transition: 'all 0.2s',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <span style={{ fontSize: '1.1rem' }}>{link.icon}</span>
                            {link.label}
                        </Link>
                    ))}
                </div>

                {/* Right Profile & Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Link to="/profile" style={{
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '0.4rem 0.8rem',
                        borderRadius: '50px',
                        background: '#f3f4f6',
                        border: '1px solid #e5e7eb',
                        color: 'var(--text-main)',
                        fontWeight: '600',
                        fontSize: '0.85rem',
                        transition: 'all 0.2s'
                    }}>
                        <div style={{
                            width: '24px', height: '24px', borderRadius: '50%',
                            background: 'var(--primary)', color: 'white',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '0.75rem', fontWeight: '800'
                        }}>
                            {(localStorage.getItem('userName') || 'U')[0].toUpperCase()}
                        </div>
                        <span className="hide-mobile">Profile</span>
                    </Link>

                    <button 
                        onClick={handleLogout}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--danger)',
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                        }}
                    >
                        <span style={{ fontSize: '1.1rem' }}>🚪</span> <span className="hide-mobile">Logout</span>
                    </button>
                    
                    {/* Mobile Menu Toggle */}
                    <button 
                        className="mobile-menu-btn"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: '1.5rem',
                            cursor: 'pointer',
                            display: 'none',
                            color: 'var(--text-main)'
                        }}
                    >
                        ☰
                    </button>
                </div>
            </div>

            {/* Mobile Nav Overlay */}
            {isMenuOpen && (
                <div style={{
                    position: 'absolute', top: '64px', left: 0, right: 0,
                    background: 'white', padding: '1rem',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex', flexDirection: 'column', gap: '0.5rem',
                    zIndex: 999
                }}>
                    {navLinks.map(link => (
                        <Link 
                            key={link.path} 
                            to={link.path}
                            onClick={() => setIsMenuOpen(false)}
                            style={{
                                textDecoration: 'none',
                                color: location.pathname.startsWith(link.path) ? 'var(--primary)' : 'var(--text-main)',
                                fontWeight: location.pathname.startsWith(link.path) ? '700' : '600',
                                padding: '0.75rem 1rem',
                                borderRadius: '8px',
                                background: location.pathname.startsWith(link.path) ? 'var(--primary-light)' : 'transparent',
                                display: 'flex', alignItems: 'center', gap: '8px'
                            }}
                        >
                            <span>{link.icon}</span> {link.label}
                        </Link>
                    ))}
                </div>
            )}
        </nav>
    );
};

export default Navbar;