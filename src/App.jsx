import { useEffect, useState } from 'react';
import Dashboard from './components/Dashboard.jsx';
import JobsPage from './components/JobsPage.jsx';
import EventsPage from './components/EventsPage.jsx';
import TargetsPage from './components/TargetsPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';
import { fetchJobs, fetchTargets } from './api.js';

const DEFAULT_USER = 'Demo User';

function getInitialUser() {
  if (typeof window === 'undefined') return DEFAULT_USER;
  if (localStorage.getItem('nexthop_logged_out') === '1') return null;
  return localStorage.getItem('nexthop_user') || DEFAULT_USER;
}

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [user, setUser] = useState(getInitialUser);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [targets, setTargets] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  useEffect(() => {
    const onDocClick = (e) => {
      if (!e.target.closest('.user-menu-wrap')) setUserMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const loadDashboard = async () => {
    setDashboardLoading(true);
    setDashboardError('');
    try {
      const [jobsData, targetsData] = await Promise.all([
        fetchJobs(),
        fetchTargets(),
      ]);
      setJobs(jobsData.jobs || []);
      setTargets(targetsData.targets || []);
    } catch (e) {
      setDashboardError(e.message);
    } finally {
      setDashboardLoading(false);
    }
  };

  useEffect(() => {
    if (page === 'dashboard') loadDashboard();
  }, [page]);

  const logout = () => {
    localStorage.setItem('nexthop_logged_out', '1');
    setUser(null);
    setUserMenuOpen(false);
  };

  const login = () => {
    localStorage.removeItem('nexthop_logged_out');
    const name = localStorage.getItem('nexthop_user') || DEFAULT_USER;
    localStorage.setItem('nexthop_user', name);
    setUser(name);
  };

  const navItems = [
    { key: 'jobs', label: 'Jobs' },
    { key: 'events', label: 'Events' },
    { key: 'targets', label: 'Targets' },
    { key: 'settings', label: 'Settings' },
  ];

  return (
    <div className="app-shell">
      <nav className="navbar">
        <div className="navbar-left">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-link ${page === item.key ? 'active' : ''}`}
              onClick={() => setPage(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="navbar-brand"
          onClick={() => setPage('dashboard')}
          title="Dashboard"
        >
          NextHop
        </button>

        <div className="navbar-right">
          <div className="user-menu-wrap">
            <button
              type="button"
              className="user-btn"
              onClick={() => setUserMenuOpen((v) => !v)}
            >
              <span className="user-avatar">
                {(user || '?').charAt(0).toUpperCase()}
              </span>
              <span className="user-name">{user || 'Signed out'}</span>
              <span className="user-caret">▾</span>
            </button>

            {userMenuOpen && (
              <div className="user-dropdown">
                <div className="user-dropdown-name">
                  {user || 'Not signed in'}
                </div>
                {user ? (
                  <button
                    type="button"
                    className="dropdown-item danger"
                    onClick={logout}
                  >
                    Logout
                  </button>
                ) : (
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={login}
                  >
                    Sign in
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="main-area">
        {page === 'dashboard' && (
          <Dashboard
            jobs={jobs}
            targets={targets}
            loading={dashboardLoading}
            error={dashboardError}
            onRefresh={loadDashboard}
          />
        )}
        {page === 'jobs' && <JobsPage />}
        {page === 'events' && <EventsPage />}
        {page === 'targets' && <TargetsPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}
