/* ============================================================
   src/pages/receptionist/ReceptionistRooms.jsx
   The room board. Reception may change a room's status but not
   its number, floor or type — the backend's RoomSerializer
   rejects a receptionist PATCH that carries any other field, so
   this page only ever sends { status }.

   GET   /api/rooms/
   PATCH /api/rooms/<id>/   { status }
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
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

const LEGEND = [
  { status: 'available', colour: 'var(--green)' },
  { status: 'reserved', colour: 'var(--blue)' },
  { status: 'occupied', colour: 'var(--red)' },
  { status: 'cleaning', colour: 'var(--orange)' },
  { status: 'maintenance', colour: 'var(--text-muted)' }
];

export default function ReceptionistRooms() {
  const [rooms, setRooms] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [view, setView] = useState('grid');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [editing, setEditing] = useState(null);
  const [nextStatus, setNextStatus] = useState('available');
  const [saving, setSaving] = useState(false);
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
        term
          ? String(room.room_number).toLowerCase().includes(term) ||
            String(room.room_type_name || '').toLowerCase().includes(term)
          : true
      )
      .sort((a, b) => String(a.room_number).localeCompare(String(b.room_number)));
  }, [rooms, statusFilter, search]);

  function openEditor(room) {
    setEditing(room);
    setNextStatus(room.status);
    setModalError('');
  }

  async function saveStatus() {
    setModalError('');
    setSaving(true);

    try {
      /* Only the status field is sent. */
      const updated = await roomsApi.updateStatus(editing.id, nextStatus);

      setRooms((current) =>
        current.map((room) => (room.id === editing.id ? { ...room, ...updated } : room))
      );

      setSuccess(
        'Room ' +
          editing.room_number +
          ' is now marked as ' +
          ROOM_STATUS_LABELS[nextStatus] +
          '.'
      );

      setEditing(null);
    } catch (saveError) {
      setModalError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading label="Loading the room board…" />;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Room board</h1>
          <p className="sub">
            {rooms.length} rooms. Reception can change a room's status; room numbers,
            floors and types are managed by administration.
          </p>
        </div>

        <div className="row">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setView(view === 'grid' ? 'table' : 'grid')}
          >
            {view === 'grid' ? 'Table view' : 'Grid view'}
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

      {/* ---------- Filters ---------- */}
      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="filters">
          <Field
            label="Search"
            name="search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Room number or type"
          />
          <Field
            label="Status"
            name="statusFilter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[{ value: '', label: 'All statuses' }].concat(STATUS_OPTIONS)}
          />
        </div>

        <hr className="divider" />

        <div className="legend">
          {LEGEND.map((item) => (
            <span key={item.status}>
              <i style={{ background: item.colour }} />
              {ROOM_STATUS_LABELS[item.status]}
            </span>
          ))}
        </div>
      </div>

      {/* ---------- Board ---------- */}
      {visible.length === 0 ? (
        <div className="card">
          <EmptyState
            mark="▦"
            title="No rooms match"
            message="Clear the filters to see the whole property."
          />
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cards">
          {visible.map((room) => {
            const type = typeFor(room);

            return (
              <div className={'room-tile s-' + room.status} key={room.id}>
                <div className="row-between">
                  <div>
                    <div className="rt-num">{room.room_number}</div>
                    <div className="rt-type">
                      {room.room_type_name} · Floor {room.floor}
                    </div>
                  </div>
                  <StatusBadge kind="room" value={room.status} />
                </div>

                <div className="small text-muted" style={{ marginBottom: 12 }}>
                  {type ? 'Sleeps ' + type.capacity + ' · ' + money(type.base_rate) : ''}
                </div>

                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-block"
                  onClick={() => openEditor(room)}
                >
                  Change status
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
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
                      <td className="actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openEditor(room)}
                        >
                          Change status
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------- Status dialog ---------- */}
      {editing ? (
        <Modal
          title={'Room ' + editing.room_number + ' — change status'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setEditing(null)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                onClick={saveStatus}
                disabled={saving || nextStatus === editing.status}
              >
                {saving ? <InlineLoading label="Saving…" /> : 'Save status'}
              </button>
            </>
          }
        >
          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <ul className="summary-list" style={{ marginBottom: 16 }}>
            <li>
              <span>Room</span>
              <span>
                {editing.room_number} · {editing.room_type_name}
              </span>
            </li>
            <li>
              <span>Current status</span>
              <span>
                <StatusBadge kind="room" value={editing.status} />
              </span>
            </li>
          </ul>

          <Field
            label="New status"
            name="status"
            value={nextStatus}
            onChange={(event) => setNextStatus(event.target.value)}
            options={STATUS_OPTIONS}
            required
          />

          <div style={{ marginTop: 16 }}>
            <Alert type="info">
              Check-in and check-out move a room's status by themselves. Set a status by
              hand only for an exception, such as putting a room into maintenance.
            </Alert>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
