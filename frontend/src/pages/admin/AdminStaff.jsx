/* ============================================================
   src/pages/admin/AdminStaff.jsx
   Staff management.

   GET   /api/accounts/staff/        — every non-admin account
   POST  /api/accounts/staff/        — create receptionist / housekeeping
   PATCH /api/accounts/staff/<id>/   — edit an account

   The backend's StaffUserSerializer refuses role="admin", so this
   screen never offers it. Admin accounts are made with
   `python manage.py createsuperuser` plus a role of admin.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import Modal from '../../components/Modal';
import { staffApi } from '../../api/api';
import { ROLE_LABELS, initials } from '../../utils/format';
import {
  collect,
  required,
  validEmail,
  validPassword,
  validUsername
} from '../../utils/validators';

/* Admin is deliberately absent: the API rejects it. */
const ROLE_OPTIONS = [
  { value: 'receptionist', label: 'Receptionist' },
  { value: 'housekeeping', label: 'Housekeeping' }
];

const TABS = [
  { key: 'staff', label: 'Staff' },
  { key: 'receptionist', label: 'Receptionists' },
  { key: 'housekeeping', label: 'Housekeeping' },
  { key: 'guest', label: 'Guests' },
  { key: 'all', label: 'All accounts' }
];

const EMPTY = {
  username: '',
  email: '',
  first_name: '',
  last_name: '',
  phone: '',
  role: 'receptionist',
  password: ''
};

export default function AdminStaff() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tab, setTab] = useState('staff');
  const [search, setSearch] = useState('');

  const [editor, setEditor] = useState(null); // { mode, account }
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  async function load() {
    setLoading(true);
    setError('');

    try {
      const data = await staffApi.list();
      setAccounts(Array.isArray(data) ? data : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return accounts
      .filter((account) => {
        if (tab === 'all') return true;
        if (tab === 'staff') {
          return ['receptionist', 'housekeeping'].includes(account.role);
        }
        return account.role === tab;
      })
      .filter((account) =>
        term
          ? account.username.toLowerCase().includes(term) ||
            String(account.email || '').toLowerCase().includes(term) ||
            [account.first_name, account.last_name]
              .filter(Boolean)
              .join(' ')
              .toLowerCase()
              .includes(term)
          : true
      );
  }, [accounts, tab, search]);

  function openCreate() {
    setEditor({ mode: 'create', account: null });
    setForm(EMPTY);
    setErrors({});
    setModalError('');
  }

  function openEdit(account) {
    setEditor({ mode: 'edit', account });
    setForm({
      username: account.username,
      email: account.email || '',
      first_name: account.first_name || '',
      last_name: account.last_name || '',
      phone: account.phone || '',
      role: account.role,
      password: ''
    });
    setErrors({});
    setModalError('');
  }

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  async function save() {
    setModalError('');

    const isCreate = editor.mode === 'create';

    const check = collect({
      username: validUsername(form.username),
      email: validEmail(form.email),
      role: required(form.role, 'Role'),
      /* On edit the password is optional: blank means "leave it alone". */
      password: isCreate
        ? validPassword(form.password)
        : form.password
        ? validPassword(form.password)
        : ''
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSaving(true);

    const payload = {
      username: form.username.trim(),
      email: form.email.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      phone: form.phone.trim(),
      role: form.role
    };

    if (form.password) payload.password = form.password;

    try {
      if (isCreate) {
        await staffApi.create(payload);
        setSuccess(
          'Account "' +
            payload.username +
            '" created as ' +
            (ROLE_LABELS[payload.role] || payload.role) +
            '.'
        );
      } else {
        await staffApi.update(editor.account.id, payload);
        setSuccess('Account "' + payload.username + '" was updated.');
      }

      setEditor(null);
      await load();
    } catch (saveError) {
      if (saveError.fieldErrors && Object.keys(saveError.fieldErrors).length > 0) {
        setErrors(saveError.fieldErrors);
      }
      setModalError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading label="Loading accounts…" />;

  const staffCount = accounts.filter((account) =>
    ['receptionist', 'housekeeping'].includes(account.role)
  ).length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Management</div>
          <h1>Staff &amp; accounts</h1>
          <p className="sub">
            {staffCount} staff account{staffCount === 1 ? '' : 's'} and{' '}
            {accounts.length - staffCount} guest account
            {accounts.length - staffCount === 1 ? '' : 's'}.
          </p>
        </div>

        <div className="row">
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            Create a staff account
          </button>
          <button type="button" className="btn btn-outline" onClick={load}>
            Refresh
          </button>
        </div>
      </div>

      {success ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="success" onClose={() => setSuccess('')}>
            {success}
          </Alert>
        </div>
      ) : null}

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </div>
      ) : null}

      <div className="tabs">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={tab === item.key ? 'active' : ''}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="filters">
          <Field
            label="Search"
            name="search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Username, name or email"
          />
        </div>
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <EmptyState
            mark="◉"
            title="No accounts to show"
            message="Try another tab, or create a staff account."
            action={
              <button type="button" className="btn" onClick={openCreate}>
                Create a staff account
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th className="num">ID</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((account) => (
                  <tr key={account.id}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <span className="avatar" aria-hidden="true">
                          {initials(account.username)}
                        </span>
                        <span>
                          <span className="bold">{account.username}</span>
                          {[account.first_name, account.last_name].filter(Boolean)
                            .length > 0 ? (
                            <div className="small text-muted">
                              {[account.first_name, account.last_name]
                                .filter(Boolean)
                                .join(' ')}
                            </div>
                          ) : null}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={
                          account.role === 'receptionist'
                            ? 'badge badge-blue'
                            : account.role === 'housekeeping'
                            ? 'badge badge-orange'
                            : 'badge badge-grey'
                        }
                      >
                        {ROLE_LABELS[account.role] || account.role}
                      </span>
                    </td>
                    <td className="small">{account.email || '—'}</td>
                    <td className="small">{account.phone || '—'}</td>
                    <td className="num">{account.id}</td>
                    <td className="actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEdit(account)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="small text-muted" style={{ marginTop: 16 }}>
        Administrator accounts are not listed and cannot be created here — the backend
        blocks it on purpose. Create one from the Django shell with{' '}
        <code>python manage.py createsuperuser</code> and then set its role to admin.
      </p>

      {/* ---------- Create / edit ---------- */}
      {editor ? (
        <Modal
          title={
            editor.mode === 'edit'
              ? 'Edit ' + editor.account.username
              : 'Create a staff account'
          }
          onClose={() => setEditor(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setEditor(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button type="button" className="btn" onClick={save} disabled={saving}>
                {saving ? <InlineLoading label="Saving…" /> : 'Save account'}
              </button>
            </>
          }
        >
          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <div className="stack">
            <Field
              label="Username"
              name="username"
              value={form.username}
              onChange={update}
              error={errors.username}
              required
              autoComplete="off"
            />

            <Field
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={update}
              error={errors.email}
              required
              autoComplete="off"
            />

            <div className="form-grid">
              <Field
                label="First name"
                name="first_name"
                value={form.first_name}
                onChange={update}
                error={errors.first_name}
              />
              <Field
                label="Last name"
                name="last_name"
                value={form.last_name}
                onChange={update}
                error={errors.last_name}
              />
            </div>

            <div className="form-grid">
              <Field
                label="Phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={update}
                error={errors.phone}
              />
              <Field
                label="Role"
                name="role"
                value={form.role}
                onChange={update}
                error={errors.role}
                options={
                  editor.mode === 'edit' && form.role === 'guest'
                    ? [{ value: 'guest', label: 'Guest' }].concat(ROLE_OPTIONS)
                    : ROLE_OPTIONS
                }
                required
              />
            </div>

            <Field
              label={editor.mode === 'edit' ? 'New password' : 'Password'}
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              error={errors.password}
              hint={
                editor.mode === 'edit'
                  ? 'Leave blank to keep the current password.'
                  : 'At least 8 characters, not all digits.'
              }
              required={editor.mode === 'create'}
              autoComplete="new-password"
            />

            <Alert type="info">
              Administrator cannot be chosen: the API rejects it to stop admin accounts
              being created through staff management.
            </Alert>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
