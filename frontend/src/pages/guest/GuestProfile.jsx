/* ============================================================
   src/pages/guest/GuestProfile.jsx
   The guest's own account details, plus logout.

   The login response carries id, username, email and role, so the
   profile is built from the stored session. The backend exposes no
   self-service profile-edit route (account editing lives behind the
   admin-only staff endpoint), so these details are read-only here.
   ============================================================ */

import { useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, initials } from '../../utils/format';

export default function GuestProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Account</div>
          <h1>My profile</h1>
          <p className="sub">The details held on your guest account.</p>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-head">
            <h2>Account details</h2>
            <span className="badge badge-navy">{ROLE_LABELS[user.role] || user.role}</span>
          </div>

          <div className="card-body">
            <div className="row" style={{ marginBottom: 18 }}>
              <span
                className="avatar"
                style={{ width: 54, height: 54, fontSize: '1.1rem' }}
                aria-hidden="true"
              >
                {initials(user.username)}
              </span>
              <div>
                <div className="bold" style={{ fontSize: '1.05rem' }}>
                  {user.username}
                </div>
                <div className="text-muted small">{user.email}</div>
              </div>
            </div>

            <ul className="summary-list">
              <li>
                <span>Account ID</span>
                <span>#{user.id}</span>
              </li>
              <li>
                <span>Username</span>
                <span>{user.username}</span>
              </li>
              <li>
                <span>Email</span>
                <span>{user.email || '—'}</span>
              </li>
              <li>
                <span>Role</span>
                <span>{ROLE_LABELS[user.role] || user.role}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h2>Changing your details</h2>
            </div>
            <div className="card-body">
              <Alert type="info">
                Account details are maintained by hotel management. Ask at the front
                desk if your name, email or phone number needs updating.
              </Alert>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Session</h2>
            </div>
            <div className="card-body stack">
              <p className="text-muted mb-0">
                Logging out clears the access token held in this browser. You will need
                your username and password to sign back in.
              </p>
              <button type="button" className="btn btn-red" onClick={handleLogout}>
                Log out
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
