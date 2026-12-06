/* ============================================================
   src/pages/Login.jsx
   POST /api/accounts/login/  ->  { access, refresh, user }
   On success the user is sent to the dashboard for their role.
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Field from '../components/Field';
import { InlineLoading } from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import { dashboardPathFor } from '../utils/format';
import { collect, required } from '../utils/validators';

export default function Login() {
  const { login, isAuthenticated, user, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  /* The notice about an expired session is cleared when leaving this page. */
  useEffect(() => () => clearSessionNotice(), [clearSessionNotice]);

  if (isAuthenticated) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError('');

    const check = collect({
      username: required(form.username, 'Username'),
      password: required(form.password, 'Password')
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSubmitting(true);

    try {
      const loggedIn = await login(form.username.trim(), form.password);
      const wanted = location.state && location.state.from;

      /* Only return to the page they wanted if their role may open it. */
      const allowed =
        wanted &&
        (wanted === '/rooms' || wanted.startsWith('/' + loggedIn.role));

      const target = allowed ? wanted : dashboardPathFor(loggedIn.role);

      navigate(target, { replace: true });
    } catch (error) {
      /* SimpleJWT answers 401 with a generic message for a bad login. */
      setApiError(
        error.status === 401
          ? 'That username and password combination was not recognised.'
          : error.message
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrap">
      <aside className="auth-aside">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            GM
          </span>
          <span className="brand-text">
            <span className="bt-name">Grand Meridian</span>
            <span className="bt-sub">Hotel Management</span>
          </span>
        </Link>

        <div>
          <h2>Welcome back</h2>
          <p>
            One sign-in for the whole property. The system opens the dashboard that
            matches your role.
          </p>
          <ul>
            <li>Guests — bookings, dining and bills</li>
            <li>Reception — room board, check-in, check-out, payments</li>
            <li>Housekeeping — the cleaning queue</li>
            <li>Management — rooms, staff and the menu</li>
          </ul>
        </div>

        <div className="small" style={{ color: '#8ea0b6' }}>
          React frontend · Django REST Framework backend
        </div>
      </aside>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="card card-pad">
            <h1>Log in</h1>
            <p className="lead">Enter the username and password for your account.</p>

            {sessionNotice ? (
              <div style={{ marginBottom: 16 }}>
                <Alert type="warning">{sessionNotice}</Alert>
              </div>
            ) : null}

            {apiError ? (
              <div style={{ marginBottom: 16 }}>
                <Alert type="error" onClose={() => setApiError('')}>
                  {apiError}
                </Alert>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="stack">
              <Field
                label="Username"
                name="username"
                value={form.username}
                onChange={update}
                error={errors.username}
                required
                autoComplete="username"
                autoFocus
              />

              <Field
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={update}
                error={errors.password}
                required
                autoComplete="current-password"
              />

              <button type="submit" className="btn btn-block" disabled={submitting}>
                {submitting ? <InlineLoading label="Signing in…" /> : 'Log in'}
              </button>
            </form>

            <div className="auth-alt">
              No account yet? <Link to="/register">Register as a guest</Link>
            </div>
          </div>

          <div className="demo-box">
            <strong>Test accounts in the handed-over database</strong>
            <table>
              <tbody>
                <tr>
                  <td>Guest</td>
                  <td className="text-right">testguest</td>
                </tr>
                <tr>
                  <td>Receptionist</td>
                  <td className="text-right">testreceptionist</td>
                </tr>
                <tr>
                  <td>Housekeeping</td>
                  <td className="text-right">testhousekeeping</td>
                </tr>
                <tr>
                  <td>Admin</td>
                  <td className="text-right">demoadmin</td>
                </tr>
              </tbody>
            </table>
            <div style={{ marginTop: 6 }}>
              Test password for all demo accounts: HotelTest123!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
