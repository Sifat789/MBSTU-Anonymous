import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, TrendingUp, Hash, Search, Shield, LogOut, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Layout = ({ children }) => {
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { icon: <Home size={20} />, label: 'Home', path: '/' },
    { icon: <TrendingUp size={20} />, label: 'Trending', path: '/trending' },
    { icon: <Hash size={20} />, label: 'Boards', path: '/boards' },
    { icon: <Search size={20} />, label: 'Search', path: '/search' },
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar glass">
        <div style={{ marginBottom: '40px' }}>
          <h1 style={{ fontSize: '1.5rem', background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            MBSTU Anon
          </h1>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: isActive ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                fontWeight: isActive ? '600' : '500'
              })}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '12px',
                marginTop: '20px',
                background: isActive ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                color: isActive ? 'var(--error)' : 'var(--text-secondary)',
              })}
            >
              <Shield size={20} />
              Admin
            </NavLink>
          )}
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
          <button 
            onClick={handleLogout}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '12px', 
              width: '100%', 
              background: 'none', 
              color: 'var(--text-muted)',
              padding: '12px 16px'
            }}
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;
