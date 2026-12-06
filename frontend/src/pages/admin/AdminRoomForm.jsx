/* ============================================================
   src/pages/admin/AdminRoomForm.jsx
   Add a room, or edit an existing one.
   Serves both /admin/rooms/add and /admin/rooms/:id/edit.

   GET   /api/rooms/<id>/
   POST  /api/rooms/
   PATCH /api/rooms/<id>/
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import { roomsApi } from '../../api/api';
import { ROOM_STATUS_LABELS, money } from '../../utils/format';
import {
  collect,
  required,
  validNonNegativeInt
} from '../../utils/validators';

const STATUS_OPTIONS = Object.keys(ROOM_STATUS_LABELS).map((key) => ({
  value: key,
  label: ROOM_STATUS_LABELS[key]
}));

export default function AdminRoomForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    room_number: '',
    floor: '',
    room_type: '',
    status: 'available'
  });

  const [types, setTypes] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setApiError('');

      try {
        const typeData = await roomsApi.types.list();
        if (!active) return;

        const typeList = Array.isArray(typeData) ? typeData : [];
        setTypes(typeList);

        if (isEdit) {
          const room = await roomsApi.retrieve(id);
          if (!active) return;

          setForm({
            room_number: room.room_number,
            floor: String(room.floor),
            room_type: String(room.room_type),
            status: room.status
          });
        } else if (typeList.length > 0) {
          setForm((current) => ({ ...current, room_type: String(typeList[0].id) }));
        }
      } catch (loadError) {
        if (active) setApiError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError('');
    setSuccess('');

    const check = collect({
      room_number: required(form.room_number, 'Room number'),
      floor: validNonNegativeInt(form.floor, 'Floor'),
      room_type: required(form.room_type, 'Room type')
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSubmitting(true);

    const payload = {
      room_number: form.room_number.trim(),
      floor: Number(form.floor),
      room_type: Number(form.room_type),
      status: form.status
    };

    try {
      if (isEdit) {
        await roomsApi.update(id, payload);
        setSuccess('Room ' + payload.room_number + ' was updated.');
      } else {
        await roomsApi.create(payload);
        setSuccess('Room ' + payload.room_number + ' was created.');
      }

      /* Give the message a moment to be read, then return to the list. */
      setTimeout(() => navigate('/admin/rooms'), 900);
    } catch (submitError) {
      if (submitError.fieldErrors && Object.keys(submitError.fieldErrors).length > 0) {
        setErrors(submitError.fieldErrors);
      }
      setApiError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading label={isEdit ? 'Loading room…' : 'Preparing form…'} />;

  const selectedType = types.find((type) => String(type.id) === String(form.room_type));

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Management</div>
          <h1>{isEdit ? 'Edit room' : 'Add a room'}</h1>
          <p className="sub">
            {isEdit
              ? 'Room numbers must stay unique across the hotel.'
              : 'Give the room a number, a floor and a room type.'}
          </p>
        </div>

        <Link to="/admin/rooms" className="btn btn-outline">
          Back to rooms
        </Link>
      </div>

      {success ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="success">{success}</Alert>
        </div>
      ) : null}

      {apiError ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setApiError('')}>
            {apiError}
          </Alert>
        </div>
      ) : null}

      {types.length === 0 ? (
        <Alert type="warning" title="No room types available">
          Every room needs a type.{' '}
          <Link to="/admin/room-types">Create a room type first</Link>.
        </Alert>
      ) : (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-head">
              <h2>Room details</h2>
            </div>

            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate className="stack">
                <Field
                  label="Room number"
                  name="room_number"
                  value={form.room_number}
                  onChange={update}
                  error={errors.room_number}
                  hint="Must be unique, for example 101 or 2A."
                  maxLength={10}
                  required
                />

                <Field
                  label="Floor"
                  name="floor"
                  type="number"
                  min="0"
                  step="1"
                  value={form.floor}
                  onChange={update}
                  error={errors.floor}
                  required
                />

                <Field
                  label="Room type"
                  name="room_type"
                  value={form.room_type}
                  onChange={update}
                  error={errors.room_type}
                  options={types.map((type) => ({
                    value: type.id,
                    label:
                      type.name +
                      ' — ' +
                      money(type.base_rate) +
                      ' / night, sleeps ' +
                      type.capacity
                  }))}
                  required
                />

                <Field
                  label="Status"
                  name="status"
                  value={form.status}
                  onChange={update}
                  error={errors.status}
                  options={STATUS_OPTIONS}
                  hint="New rooms are normally available."
                  required
                />

                <div className="row">
                  <button type="submit" className="btn" disabled={submitting}>
                    {submitting ? (
                      <InlineLoading label="Saving…" />
                    ) : isEdit ? (
                      'Save changes'
                    ) : (
                      'Create room'
                    )}
                  </button>
                  <Link to="/admin/rooms" className="btn btn-outline">
                    Cancel
                  </Link>
                </div>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Preview</h2>
            </div>

            <div className="card-body">
              <div className="room-tile s-available">
                <div className="rt-num">{form.room_number || '—'}</div>
                <div className="rt-type">
                  {selectedType ? selectedType.name : 'No type'} · Floor{' '}
                  {form.floor === '' ? '—' : form.floor}
                </div>
                <div className="small text-muted">
                  {selectedType
                    ? 'Sleeps ' +
                      selectedType.capacity +
                      ' · ' +
                      money(selectedType.base_rate) +
                      ' per night'
                    : ''}
                </div>
              </div>

              {selectedType && selectedType.description ? (
                <p className="small text-muted" style={{ marginTop: 14 }}>
                  {selectedType.description}
                </p>
              ) : null}

              <hr className="divider" />

              <Alert type="info">
                The nightly rate comes from the room type, and a booking stores that
                rate at the time it is made. Changing a type's base rate later never
                alters an existing bill.
              </Alert>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
