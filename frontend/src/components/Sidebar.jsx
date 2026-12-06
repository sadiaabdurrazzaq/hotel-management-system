/* ============================================================
   src/components/Sidebar.jsx
   Sidebar navigation for the four role dashboards. The link list
   is chosen from the logged-in user's role, so one role never
   sees another role's menu.
   ============================================================ */

import { Link, NavLink } from 'react-router-dom';
import { ROLE_LABELS } from '../utils/format';

const MENUS = {
  guest: [
    { to: '/guest/dashboard', label: 'Dashboard', icon: '▣' },
    { to: '/rooms', label: 'Search Rooms', icon: '⌕' },
    { to: '/guest/bookings', label: 'My Bookings', icon: '▤' },
    { to: '/guest/menu', label: 'Food Menu', icon: '✦' },
    { to: '/guest/orders', label: 'My Orders', icon: '☰' },
    { to: '/guest/profile', label: 'Profile', icon: '◉' }
  ],
  receptionist: [
    { to: '/receptionist/dashboard', label: 'Dashboard', icon: '▣' },
    { to: '/receptionist/rooms', label: 'Room Board', icon: '▦' },
    { to: '/receptionist/bookings', label: 'Bookings', icon: '▤' },
    { to: '/receptionist/walk-in', label: 'Walk-in Booking', icon: '＋' },
    { to: '/receptionist/check-in', label: 'Check-in', icon: '→' },
    { to: '/receptionist/check-out', label: 'Check-out', icon: '←' },
    { to: '/receptionist/charges', label: 'Extra Charges', icon: '≡' },
    { to: '/receptionist/payments', label: 'Payments', icon: '▤' }
  ],
  housekeeping: [
    { to: '/housekeeping/dashboard', label: 'Dashboard', icon: '▣' },
    { to: '/housekeeping/tasks', label: 'Cleaning Tasks', icon: '✓' }
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: '▣' },
    { to: '/admin/rooms', label: 'Rooms', icon: '▦' },
    { to: '/admin/room-types', label: 'Room Types', icon: '◈' },
    { to: '/admin/staff', label: 'Staff', icon: '◉' },
    { to: '/admin/menu', label: 'Menu', icon: '✦' }
  ]
};

export default function Sidebar({ role, user, open, onNavigate, onLogout }) {
  const links = MENUS[role] || [];

  return (
    <aside className={open ? 'sidebar open' : 'sidebar'}>
      <div className="sidebar-brand">
        <Link to="/" className="brand" onClick={onNavigate}>
          <span className="brand-mark" aria-hidden="true">
            GM
          </span>
          <span className="brand-text">
            <span className="bt-name">Grand Meridian</span>
            <span className="bt-sub">Hotel Management</span>
          </span>
        </Link>
      </div>

      <div className="sidebar-role">{ROLE_LABELS[role] || role}</div>

      <nav className="sidenav">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} onClick={onNavigate}>
            <span className="ic" aria-hidden="true">
              {link.icon}
            </span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="su-name">{user ? user.username : ''}</div>
        <div style={{ color: '#8b9bb0', marginBottom: 10 }}>
          {user ? user.email : ''}
        </div>
        <button type="button" className="btn btn-outline btn-sm btn-block" onClick={onLogout}>
          Log out
        </button>
      </div>
    </aside>
  );
}
