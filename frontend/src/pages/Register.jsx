/* ============================================================
   src/pages/Register.jsx
   POST /api/accounts/register/
   The backend's RegisterSerializer always creates a guest, so
   this form never asks for a role. Staff accounts are made by an
   admin from the staff screen.
   ============================================================ */

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Field from '../components/Field';
import { InlineLoading } from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import { dashboardPathFor } from '../utils/format';
import {
  collect,
  validEmail,
  validPassword,
  validPasswordConfirm,
  validPhone,
  validUsername
} from '../utils/validators';

const EMPTY = {
  username: '',
  email: '',
  first_name: '',
  last_name: '',
  phone: '',
  password: '',
  confirm: ''
};

export default function Register() {
  const { register, login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      username: validUsername(form.username),
      email: validEmail(form.email),
      phone: validPhone(form.phone),
      password: validPassword(form.password),
      confirm: validPasswordConfirm(form.password, form.confirm)
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSubmitting(true);

    try {
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        password: form.password
      });

      /* Registration succeeded, so log straight in and open the dashboard. */
      const loggedIn = await login(form.username.trim(), form.password);
      navigate(dashboardPathFor(loggedIn.role), { replace: true });
    } catch (error) {
      /* Field errors from the serializer are shown next to the inputs. */
      if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
        setErrors(error.fieldErrors);
      }
      setApiError(error.message);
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
          <h2>Create your guest account</h2>
          <p>
            One account covers everything a stay needs: searching rooms, booking,
            room-service orders and your bill.
          </p>
          <ul>
            <li>Search real availability for your dates</li>
            <li>Keep every booking and its status in one list</li>
            <li>Order from the menu while you are checked in</li>
            <li>See room, dining and extra charges itemised</li>
          </ul>
        </div>

        <div className="small" style={{ color: '#8ea0b6' }}>
          Staff accounts are issued by hotel management.
        </div>
      </aside>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="card card-pad">
            <h1>Register</h1>
            <p className="lead">All fields marked with * are required.</p>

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
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={update}
                error={errors.email}
                required
                autoComplete="email"
              />

              <div className="form-grid">
                <Field
                  label="First name"
                  name="first_name"
                  value={form.first_name}
                  onChange={update}
                  error={errors.first_name}
                  autoComplete="given-name"
                />
                <Field
                  label="Last name"
                  name="last_name"
                  value={form.last_name}
                  onChange={update}
                  error={errors.last_name}
                  autoComplete="family-name"
                />
              </div>

              <Field
                label="Phone number"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={update}
                error={errors.phone}
                required
                placeholder="03001234567"
                autoComplete="tel"
              />

              <div className="form-grid">
                <Field
                  label="Password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={update}
                  error={errors.password}
                  hint="At least 8 characters, not all digits."
                  required
                  autoComplete="new-password"
                />
                <Field
                  label="Confirm password"
                  name="confirm"
                  type="password"
                  value={form.confirm}
                  onChange={update}
                  error={errors.confirm}
                  required
                  autoComplete="new-password"
                />
              </div>

              <button type="submit" className="btn btn-block" disabled={submitting}>
                {submitting ? <InlineLoading label="Creating account…" /> : 'Create account'}
              </button>
            </form>

            <div className="auth-alt">
              Already registered? <Link to="/login">Log in instead</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
