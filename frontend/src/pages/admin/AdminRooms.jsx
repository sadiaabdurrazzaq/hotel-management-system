/* ============================================================
   src/pages/admin/AdminRooms.jsx
   Full room management: list, edit status, delete.
   Creating and editing a room happens on AdminRoomForm.

   GET    /api/rooms/
   DELETE /api/rooms/<id>/
   PATCH  /api/rooms/<id>/
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { roomsApi } from '../../api/api';
import { ROOM_STATUS_LABELS, money } from '../../utils/format';

const STATUS_OPTIONS = Object.keys(ROOM_STATUS_LABELS).map((key) => ({
  value: key,
  label: ROOM_STATUS_LABELS[key]
}));

export default function AdminRooms() {
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [deleting, setDeleting] = useState(null);
  const [working, setWorking] = useState(false);
  const [modalError, setModalError] = useState('');

  async function load() {
    setLoading(true);
    setError('');

    try {
      const [roomData, typeData] = await Promise.all([
        roomsApi.list(),
        roomsApi.types.list()
      ]);

      setRooms(Array.isArray(roomData) ? roomData : []);
      setTypes(Array.isArray(typeData) ? typeData : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const typeFor = (room) => types.find((type) => type.id === room.room_type) || null;

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return rooms
      .filter((room) => (statusFilter ? room.status === statusFilter : true))
      .filter((room) =>
        typeFilter ? String(room.room_type) === String(typeFilter) : true
      )
      .filter((room) =>
        term ? String(room.room_number).toLowerCase().includes(term) : true
      )
      .sort((a, b) => String(a.room_number).localeCompare(String(b.room_number)));
  }, [rooms, search, statusFilter, typeFilter]);

  async function changeStatus(room, status) {
    setError('');
    setSuccess('');

    try {
      const updated = await roomsApi.update(room.id, { status });
      setRooms((current) =>
        current.map((item) => (item.id === room.id ? { ...item, ...updated } : item))
      );
      setSuccess(
        'Room ' + room.room_number + ' set to ' + ROOM_STATUS_LABELS[status] + '.'
      );
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function confirmDelete() {
    setModalError('');
    setWorking(true);

    try {
      await roomsApi.remove(deleting.id);
      setRooms((current) => current.filter((room) => room.id !== deleting.id));
      setSuccess('Room ' + deleting.room_number + ' was deleted.');
      setDeleting(null);
    } catch (deleteError) {
      setModalError(deleteError.message);
    } finally {
      setWorking(false);
    }
  }

  if (loading) return <Loading label="Loading rooms…" />;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Management</div>
          <h1>Rooms</h1>
          <p className="sub">
            {rooms.length} room{rooms.length === 1 ? '' : 's'} across{' '}
            {types.length} room type{types.length === 1 ? '' : 's'}.
          </p>
        </div>

        <div className="row">
          <Link to="/admin/rooms/add" className="btn btn-gold">
            Add a room
          </Link>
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
        <div style={{ marginBottom: 20 }}>
          <Alert type="warning" title="No room types yet">
            A room must be given a type, so{' '}
            <Link to="/admin/room-types">create a room type</Link> before adding rooms.
          </Alert>
        </div>
      ) : null}

      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="filters">
          <Field
            label="Search"
            name="search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Room number"
          />
          <Field
            label="Status"
            name="statusFilter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[{ value: '', label: 'All statuses' }].concat(STATUS_OPTIONS)}
          />
          <Field
            label="Room type"
            name="typeFilter"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            options={[{ value: '', label: 'All types' }].concat(
              types.map((type) => ({ value: type.id, label: type.name }))
            )}
          />
        </div>
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <EmptyState
            mark="▦"
            title={rooms.length === 0 ? 'No rooms yet' : 'Nothing matches'}
            message={
              rooms.length === 0
                ? 'Add the hotel’s rooms to get started.'
                : 'Clear the filters to see every room.'
            }
            action={
              rooms.length === 0 && types.length > 0 ? (
                <Link to="/admin/rooms/add" className="btn">
                  Add the first room
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Type</th>
                  <th className="num">Floor</th>
                  <th className="num">Capacity</th>
                  <th className="num">Rate</th>
                  <th>Status</th>
                  <th>Set status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((room) => {
                  const type = typeFor(room);

                  return (
                    <tr key={room.id}>
                      <td className="bold">{room.room_number}</td>
                      <td>{room.room_type_name}</td>
                      <td className="num">{room.floor}</td>
                      <td className="num">{type ? type.capacity : '—'}</td>
                      <td className="num">{type ? money(type.base_rate) : '—'}</td>
                      <td>
                        <StatusBadge kind="room" value={room.status} />
                      </td>
                      <td>
                        <label className="skip-link" htmlFor={'st-' + room.id}>
                          Status for room {room.room_number}
                        </label>
                        <select
                          id={'st-' + room.id}
                          value={room.status}
                          onChange={(event) => changeStatus(room, event.target.value)}
                          style={{ minWidth: 150 }}
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => navigate('/admin/rooms/' + room.id + '/edit')}
                        >
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          className="btn btn-red btn-sm"
                          onClick={() => {
                            setDeleting(room);
                            setModalError('');
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---------- Delete confirmation ---------- */}
      {deleting ? (
        <Modal
          title={'Delete room ' + deleting.room_number + '?'}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDeleting(null)}
                disabled={working}
              >
                Keep the room
              </button>
              <button
                type="button"
                className="btn btn-red"
                onClick={confirmDelete}
                disabled={working}
              >
                {working ? <InlineLoading label="Deleting…" /> : 'Delete room'}
              </button>
            </>
          }
        >
          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <Alert type="warning" title="This cannot be undone">
            Deleting room {deleting.room_number} also removes every booking, food order
            and payment attached to it, because the database cascades the delete. Put
            the room into <strong>maintenance</strong> instead if you only want it out
            of service for a while.
          </Alert>
        </Modal>
      ) : null}
    </>
  );
}
