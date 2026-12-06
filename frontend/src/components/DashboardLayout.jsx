/* ============================================================
   src/components/DashboardLayout.jsx
   Shared shell for every staff and guest dashboard page:
   sidebar + top bar + content area.
   ============================================================ */

import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, initials } from '../utils/format';

export default function DashboardLayout() {
  const { user, role, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    setOpen(false);
    logout();
    navigate('/login');
  }

  return (
    <div className="shell">
      <Sidebar
        role={role}
        user={user}
        open={open}
        onNavigate={() => setOpen(false)}
        onLogout={handleLogout}
      />

      <div
        className={open ? 'sidebar-scrim show' : 'sidebar-scrim'}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div className="main">
        <div className="main-bar">
          <button
            type="button"
            className="nav-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>

          <span className="mb-title">{ROLE_LABELS[role] || ''} Portal</span>

          <div className="mb-right">
            <span className="chip-user">
              <span className="avatar" aria-hidden="true">
                {initials(user ? user.username : '')}
              </span>
              <span className="cu-text">
                <strong>{user ? user.username : ''}</strong>
              </span>
            </span>
          </div>
        </div>

        <main className="main-content" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
