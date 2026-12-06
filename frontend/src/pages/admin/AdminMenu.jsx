/* ============================================================
   src/pages/admin/AdminMenu.jsx
   Menu management.

   GET /api/food/menu/   — MenuListView

   IMPORTANT, and worth raising with whoever owns the backend:
   food_orders/views.py exposes MenuListView as a read-only
   ListAPIView, and food_orders/urls.py registers no detail route.
   There is therefore no API for creating, editing or deleting a
   menu item, and the list filters to is_available=True so
   unavailable items are not returned at all.

   The handover says not to touch the backend, so this screen:
     · shows the live menu read from the database,
     · offers the full add / edit / availability / delete forms,
     · sends the request to the endpoint the route would use, and
     · reports exactly what the API answers when it refuses.

   Until a write route exists, menu items are maintained through
   the Django admin at http://127.0.0.1:8000/admin/.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import Modal from '../../components/Modal';
import { API_BASE_URL, foodApi } from '../../api/api';
import { money } from '../../utils/format';
import { collect, required, validAmount } from '../../utils/validators';

const CATEGORY_OPTIONS = [
  { value: 'food', label: 'Food' },
  { value: 'drink', label: 'Drink' }
];

const TABS = [
  { key: 'all', label: 'Everything' },
  { key: 'food', label: 'Food' },
  { key: 'drink', label: 'Drinks' }
];

const EMPTY = {
  name: '',
  description: '',
  price: '',
  category: 'food',
  is_available: true
};

/* 404 or 405 here means the route simply is not implemented. */
function isUnsupported(error) {
  return error && (error.status === 404 || error.status === 405);
}

const UNSUPPORTED_NOTE =
  'The backend has no write route for menu items yet — /api/food/menu/ is a read-only list view. ' +
  'Add or change items in the Django admin at ' +
  API_BASE_URL +
  '/admin/food_orders/menuitem/, then press Refresh here.';

export default function AdminMenu() {
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tab, setTab] = useState('all');

  const [editor, setEditor] = useState(null); // { mode, item }
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalNote, setModalNote] = useState('');

  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  async function load() {
    setLoading(true);
    setError('');

    try {
      const data = await foodApi.menu();
      setMenu(Array.isArray(data) ? data : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(
    () => (tab === 'all' ? menu : menu.filter((item) => item.category === tab)),
    [menu, tab]
  );

  function openCreate() {
    setEditor({ mode: 'create', item: null });
    setForm(EMPTY);
    setErrors({});
    setModalError('');
    setModalNote('');
  }

  function openEdit(item) {
    setEditor({ mode: 'edit', item });
    setForm({
      name: item.name,
      description: item.description || '',
      price: String(item.price),
      category: item.category,
      is_available: Boolean(item.is_available)
    });
    setErrors({});
    setModalError('');
    setModalNote('');
  }

  function update(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  async function save() {
    setModalError('');
    setModalNote('');

    const check = collect({
      name: required(form.name, 'Name'),
      price: validAmount(form.price, 'Price'),
      category: required(form.category, 'Category')
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category,
      is_available: form.is_available
    };

    try {
      if (editor.mode === 'edit') {
        await foodApi.updateMenuItem(editor.item.id, payload);
        setSuccess('"' + payload.name + '" was updated.');
      } else {
        await foodApi.createMenuItem(payload);
        setSuccess('"' + payload.name + '" was added to the menu.');
      }

      setEditor(null);
      await load();
    } catch (saveError) {
      if (isUnsupported(saveError)) {
        setModalNote(UNSUPPORTED_NOTE);
      } else {
        if (saveError.fieldErrors && Object.keys(saveError.fieldErrors).length > 0) {
          setErrors(saveError.fieldErrors);
        }
        setModalError(saveError.message);
      }
    } finally {
      setSaving(false);
    }
  }

  /* Availability toggle straight from the table row. */
  async function toggleAvailability(item) {
    setError('');
    setSuccess('');

    try {
      await foodApi.updateMenuItem(item.id, { is_available: !item.is_available });
      setSuccess(
        '"' + item.name + '" is now ' + (item.is_available ? 'unavailable' : 'available') + '.'
      );
      await load();
    } catch (toggleError) {
      setError(
        isUnsupported(toggleError) ? UNSUPPORTED_NOTE : toggleError.message
      );
    }
  }

  async function confirmDelete() {
    setModalError('');
    setModalNote('');
    setDeletingBusy(true);

    try {
      await foodApi.removeMenuItem(deleting.id);
      setSuccess('"' + deleting.name + '" was removed from the menu.');
      setDeleting(null);
      await load();
    } catch (deleteError) {
      if (isUnsupported(deleteError)) {
        setModalNote(UNSUPPORTED_NOTE);
      } else {
        setModalError(deleteError.message);
      }
    } finally {
      setDeletingBusy(false);
    }
  }

  if (loading) return <Loading label="Loading the menu…" />;

  const foodCount = menu.filter((item) => item.category === 'food').length;
  const drinkCount = menu.filter((item) => item.category === 'drink').length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Management</div>
          <h1>Menu</h1>
          <p className="sub">
            {foodCount} food item{foodCount === 1 ? '' : 's'} and {drinkCount} drink
            {drinkCount === 1 ? '' : 's'} currently on the menu.
          </p>
        </div>

        <div className="row">
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            Add an item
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

      <div style={{ marginBottom: 20 }}>
        <Alert type="warning" title="Backend limitation">
          <code>/api/food/menu/</code> is a read-only list view, and it returns only
          items marked available, so unavailable items are hidden from this screen
          too. Adding, editing and deleting will work here as soon as the backend
          exposes those routes — until then use the{' '}
          <a href={API_BASE_URL + '/admin/food_orders/menuitem/'} target="_blank" rel="noreferrer">
            Django admin
          </a>
          . Nothing on the backend has been changed.
        </Alert>
      </div>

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

      <div className="card">
        {visible.length === 0 ? (
          <EmptyState
            mark="✦"
            title="Nothing on the menu"
            message="Items added in the Django admin appear here once they are marked available."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th className="num">Price</th>
                  <th>Availability</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="bold">{item.name}</span>
                      {item.description ? (
                        <div className="small text-muted">{item.description}</div>
                      ) : null}
                    </td>
                    <td>
                      <span
                        className={
                          item.category === 'food'
                            ? 'badge badge-navy'
                            : 'badge badge-blue'
                        }
                      >
                        {item.category === 'food' ? 'Food' : 'Drink'}
                      </span>
                    </td>
                    <td className="num bold">{money(item.price)}</td>
                    <td>
                      <span
                        className={
                          item.is_available ? 'badge badge-green' : 'badge badge-grey'
                        }
                      >
                        {item.is_available ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td className="actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEdit(item)}
                      >
                        Edit
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => toggleAvailability(item)}
                      >
                        {item.is_available ? 'Mark unavailable' : 'Mark available'}
                      </button>{' '}
                      <button
                        type="button"
                        className="btn btn-red btn-sm"
                        onClick={() => {
                          setDeleting(item);
                          setModalError('');
                          setModalNote('');
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---------- Create / edit ---------- */}
      {editor ? (
        <Modal
          title={editor.mode === 'edit' ? 'Edit menu item' : 'Add a menu item'}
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
                {saving ? <InlineLoading label="Saving…" /> : 'Save item'}
              </button>
            </>
          }
        >
          {modalNote ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="warning" title="The API refused this">
                {modalNote}
              </Alert>
            </div>
          ) : null}

          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <div className="stack">
            <Field
              label="Name"
              name="name"
              value={form.name}
              onChange={update}
              error={errors.name}
              placeholder="Club sandwich"
              maxLength={100}
              required
            />

            <Field
              label="Description"
              name="description"
              type="textarea"
              value={form.description}
              onChange={update}
              error={errors.description}
              placeholder="Triple-decker with chicken, egg and salad."
            />

            <div className="form-grid">
              <Field
                label="Price"
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={update}
                error={errors.price}
                required
              />
              <Field
                label="Category"
                name="category"
                value={form.category}
                onChange={update}
                error={errors.category}
                options={CATEGORY_OPTIONS}
                required
              />
            </div>

            <label className="checkline">
              <input
                type="checkbox"
                name="is_available"
                checked={form.is_available}
                onChange={update}
              />
              Available to order
            </label>

            <Alert type="info">
              Prices are stored on each order at the moment it is placed, so changing a
              price here never alters a bill that has already been run up.
            </Alert>
          </div>
        </Modal>
      ) : null}

      {/* ---------- Delete ---------- */}
      {deleting ? (
        <Modal
          title={'Remove "' + deleting.name + '" from the menu?'}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDeleting(null)}
                disabled={deletingBusy}
              >
                Keep it
              </button>
              <button
                type="button"
                className="btn btn-red"
                onClick={confirmDelete}
                disabled={deletingBusy}
              >
                {deletingBusy ? <InlineLoading label="Deleting…" /> : 'Delete item'}
              </button>
            </>
          }
        >
          {modalNote ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="warning" title="The API refused this">
                {modalNote}
              </Alert>
            </div>
          ) : null}

          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <Alert type="warning" title="Deleting removes order history">
            Past food orders reference this item, and the database cascades the delete,
            so those order rows would go with it. Marking the item{' '}
            <strong>unavailable</strong> takes it off the menu without touching history.
          </Alert>
        </Modal>
      ) : null}
    </>
  );
}
