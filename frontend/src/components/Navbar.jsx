/* ============================================================
   src/components/Navbar.jsx
   Top navigation bar used on the public pages. Collapses into a
   dropdown panel on small screens.
   ============================================================ */

import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardPathFor } from '../utils/format';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const close = () => setOpen(false);

  function handleLogout() {
    close();
    logout();
    navigate('/login');
  }

  return (
    <header className="topbar">
      <Link to="/" className="brand" onClick={close}>
        <span className="brand-mark" aria-hidden="true">
          GM
        </span>
        <span className="brand-text">
          <span className="bt-name">Grand Meridian</span>
          <span className="bt-sub">Hotel Management</span>
        </span>
      </Link>

      <button
        type="button"
        className="nav-toggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Toggle navigation menu"
      >
        ☰
      </button>

      <nav className={open ? 'topnav open' : 'topnav'}>
        <NavLink to="/" onClick={close} end>
          Home
        </NavLink>
        <NavLink to="/rooms" onClick={close}>
          Rooms
        </NavLink>

        {isAuthenticated ? (
          <>
            <NavLink to={dashboardPathFor(user.role)} onClick={close}>
              My Dashboard
            </NavLink>
            <button type="button" className="btn btn-gold btn-sm" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" onClick={close}>
              Login
            </NavLink>
            <Link to="/register" className="btn btn-gold btn-sm" onClick={close}>
              Create account
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
