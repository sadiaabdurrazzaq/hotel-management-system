/* ============================================================
   src/pages/admin/AdminRoomTypes.jsx
   Room-type management: add, edit, delete.

   GET    /api/rooms/types/
   POST   /api/rooms/types/
   PATCH  /api/rooms/types/<id>/
   DELETE /api/rooms/types/<id>/
   ============================================================ */

import { useEffect, useState } from 'react';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import Modal from '../../components/Modal';
import RoomImage from '../../components/RoomImage';
import { roomsApi } from '../../api/api';
import { money } from '../../utils/format';
import {
  collect,
  required,
  validAmount,
  validPositiveInt
} from '../../utils/validators';

const EMPTY = { name: '', description: '', base_rate: '', capacity: '' };

export default function AdminRoomTypes() {
  const [types, setTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editor, setEditor] = useState(null); // { mode, type }
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  async function load() {
    setLoading(true);
    setError('');

    try {
      const [typeData, roomData] = await Promise.all([
        roomsApi.types.list(),
        roomsApi.list()
      ]);

      setTypes(Array.isArray(typeData) ? typeData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const roomCount = (typeId) =>
    rooms.filter((room) => room.room_type === typeId).length;

  function openCreate() {
    setEditor({ mode: 'create', type: null });
    setForm(EMPTY);
    setErrors({});
    setModalError('');
  }

  function openEdit(type) {
    setEditor({ mode: 'edit', type });
    setForm({
      name: type.name,
      description: type.description || '',
      base_rate: String(type.base_rate),
      capacity: String(type.capacity)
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

    const check = collect({
      name: required(form.name, 'Name'),
      base_rate: validAmount(form.base_rate, 'Base rate'),
      capacity: validPositiveInt(form.capacity, 'Capacity')
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      base_rate: Number(form.base_rate),
      capacity: Number(form.capacity)
    };

    try {
      if (editor.mode === 'edit') {
        await roomsApi.types.update(editor.type.id, payload);
        setSuccess('Room type "' + payload.name + '" was updated.');
      } else {
        await roomsApi.types.create(payload);
        setSuccess('Room type "' + payload.name + '" was created.');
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

  async function confirmDelete() {
    setModalError('');
    setDeletingBusy(true);

    try {
      await roomsApi.types.remove(deleting.id);
      setSuccess('Room type "' + deleting.name + '" was deleted.');
      setDeleting(null);
      await load();
    } catch (deleteError) {
      setModalError(deleteError.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  if (loading) return <Loading label="Loading room types…" />;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Management</div>
          <h1>Room types</h1>
          <p className="sub">
            A type holds the description, the base nightly rate and the maximum number
            of guests.
          </p>
        </div>

        <div className="row">
          <button type="button" className="btn btn-gold" onClick={openCreate}>
            Add a room type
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

      {types.length === 0 ? (
        <div className="card">
          <EmptyState
            mark="◈"
            title="No room types yet"
            message="Standard, Deluxe and Suite are the usual starting point. Rooms cannot be created until at least one type exists."
            action={
              <button type="button" className="btn" onClick={openCreate}>
                Create the first type
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cards">
          {types.map((type) => (
            <div className="card" key={type.id}>
              <RoomImage typeName={type.name} className="room-media media-top" />

              <div className="card-head">
                <h3>{type.name}</h3>
                <span className="badge badge-navy">
                  {roomCount(type.id)} room{roomCount(type.id) === 1 ? '' : 's'}
                </span>
              </div>

              <div className="card-body">
                <div
                  style={{
                    fontSize: '1.5rem',
                    fontWeight: 700,
                    color: 'var(--navy)'
                  }}
                >
                  {money(type.base_rate)}
                </div>
                <div className="small text-muted">per night · sleeps {type.capacity}</div>

                <p className="small" style={{ marginTop: 12, marginBottom: 0 }}>
                  {type.description || (
                    <span className="text-muted">No description set.</span>
                  )}
                </p>
              </div>

              <div className="card-foot row">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => openEdit(type)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-red btn-sm"
                  onClick={() => {
                    setDeleting(type);
                    setModalError('');
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ---------- Create / edit ---------- */}
      {editor ? (
        <Modal
          title={editor.mode === 'edit' ? 'Edit room type' : 'Add a room type'}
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
                {saving ? <InlineLoading label="Saving…" /> : 'Save room type'}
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
              label="Name"
              name="name"
              value={form.name}
              onChange={update}
              error={errors.name}
              placeholder="Deluxe"
              maxLength={50}
              required
            />

            <Field
              label="Description"
              name="description"
              type="textarea"
              value={form.description}
              onChange={update}
              error={errors.description}
              placeholder="Spacious room with a city view."
            />

            <div className="form-grid">
              <Field
                label="Base rate per night"
                name="base_rate"
                type="number"
                min="0.01"
                step="0.01"
                value={form.base_rate}
                onChange={update}
                error={errors.base_rate}
                required
              />
              <Field
                label="Maximum guests"
                name="capacity"
                type="number"
                min="1"
                step="1"
                value={form.capacity}
                onChange={update}
                error={errors.capacity}
                required
              />
            </div>

            <Alert type="info">
              Changing a base rate affects new bookings only. Existing bookings keep the
              rate they were made at.
            </Alert>
          </div>
        </Modal>
      ) : null}

      {/* ---------- Delete ---------- */}
      {deleting ? (
        <Modal
          title={'Delete "' + deleting.name + '"?'}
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
                {deletingBusy ? <InlineLoading label="Deleting…" /> : 'Delete type'}
              </button>
            </>
          }
        >
          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          {roomCount(deleting.id) > 0 ? (
            <Alert type="warning" title="This type is in use">
              {roomCount(deleting.id)} room
              {roomCount(deleting.id) === 1 ? '' : 's'} currently use this type.
              Deleting it will delete those rooms and everything attached to them,
              because the database cascades the delete.
            </Alert>
          ) : (
            <Alert type="info">No rooms use this type, so it is safe to remove.</Alert>
          )}
        </Modal>
      ) : null}
    </>
  );
}
