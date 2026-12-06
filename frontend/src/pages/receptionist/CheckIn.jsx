/* ============================================================
   src/pages/receptionist/CheckIn.jsx
   Check a guest into their room.

   GET  /api/bookings/
   POST /api/bookings/<id>/check-in/

   The backend accepts check-in only when the booking is pending
   or reserved AND today is the booking's check-in date, so this
   page marks which bookings are actually eligible right now.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading, { InlineLoading } from '../../components/Loading';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, roomsApi } from '../../api/api';
import { formatDate, money, nightsBetween, todayISO } from '../../utils/format';
import { guestLabel, loadDirectory } from '../../utils/directory';

export default function CheckIn() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [directory, setDirectory] = useState({ map: {}, users: [], available: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [confirming, setConfirming] = useState(null);
  const [working, setWorking] = useState(false);
  const [modalError, setModalError] = useState('');

  async function load() {
    setLoading(true);
    setError('');

    try {
      const [bookingData, roomData, directoryData] = await Promise.all([
        bookingsApi.list(),
        roomsApi.list(),
        loadDirectory()
      ]);

      setBookings(Array.isArray(bookingData) ? bookingData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
      setDirectory(directoryData);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const today = todayISO();
  const roomFor = (id) => rooms.find((room) => room.id === id) || null;

  /* Everything still awaiting arrival, today's bookings first. */
  const pending = useMemo(
    () =>
      bookings
        .filter((booking) => ['pending', 'reserved'].includes(booking.status))
        .sort((a, b) => a.check_in.localeCompare(b.check_in)),
    [bookings]
  );

  const dueToday = pending.filter((booking) => booking.check_in === today);
  const later = pending.filter((booking) => booking.check_in > today);
  const overdue = pending.filter((booking) => booking.check_in < today);

  async function doCheckIn() {
    setModalError('');
    setWorking(true);

    try {
      const result = await bookingsApi.checkIn(confirming.id);

      setSuccess(
        result.message +
          ' Room ' +
          result.room_number +
          ' is now ' +
          result.room_status +
          '.'
      );

      setConfirming(null);
      await load();
    } catch (checkInError) {
      setModalError(checkInError.message);
    } finally {
      setWorking(false);
    }
  }

  function renderTable(rows, { eligible }) {
    return (
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Booking</th>
              <th>Guest</th>
              <th>Room</th>
              <th>Check-in</th>
              <th>Check-out</th>
              <th className="num">Guests</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((booking) => {
              const room = roomFor(booking.room);
              const roomReady = room
                ? ['available', 'reserved'].includes(room.status)
                : true;

              return (
                <tr key={booking.id}>
                  <td className="bold">#{booking.id}</td>
                  <td>{guestLabel(directory, booking.guest)}</td>
                  <td>
                    {room ? room.room_number : '#' + booking.room}
                    {room ? (
                      <div className="small text-muted">
                        {room.room_type_name} · {room.status}
                      </div>
                    ) : null}
                  </td>
                  <td className="nowrap">{formatDate(booking.check_in)}</td>
                  <td className="nowrap">{formatDate(booking.check_out)}</td>
                  <td className="num">{booking.num_guests}</td>
                  <td>
                    <StatusBadge kind="booking" value={booking.status} />
                  </td>
                  <td className="actions">
                    {eligible ? (
                      <button
                        type="button"
                        className="btn btn-green btn-sm"
                        onClick={() => {
                          setConfirming(booking);
                          setModalError('');
                        }}
                        disabled={!roomReady}
                        title={
                          roomReady
                            ? 'Check this guest in'
                            : 'The room is not ready for check-in'
                        }
                      >
                        Check in
                      </button>
                    ) : (
                      <span className="small text-muted">Not due today</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  if (loading) return <Loading label="Loading arrivals…" />;

  const confirmRoom = confirming ? roomFor(confirming.room) : null;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Check-in</h1>
          <p className="sub">
            {dueToday.length} booking{dueToday.length === 1 ? '' : 's'} due to arrive
            today, {formatDate(today)}.
          </p>
        </div>

        <button type="button" className="btn btn-outline" onClick={load}>
          Refresh
        </button>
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

      {/* ---------- Due today ---------- */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-head">
          <h2>Arriving today</h2>
          <span className="badge badge-green">{dueToday.length}</span>
        </div>

        {dueToday.length === 0 ? (
          <EmptyState
            mark="→"
            title="Nobody is due to arrive today"
            message="The backend permits check-in only on the booking's own check-in date."
          />
        ) : (
          renderTable(dueToday, { eligible: true })
        )}
      </div>

      {/* ---------- Overdue ---------- */}
      {overdue.length > 0 ? (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-head">
            <h2>Missed arrivals</h2>
            <span className="badge badge-red">{overdue.length}</span>
          </div>

          <div className="card-body" style={{ paddingBottom: 0 }}>
            <Alert type="warning">
              These bookings have a check-in date that has already passed, so the
              backend will refuse a check-in. They need a fresh booking for the new
              dates.
            </Alert>
          </div>

          {renderTable(overdue, { eligible: false })}
        </div>
      ) : null}

      {/* ---------- Later ---------- */}
      <div className="card">
        <div className="card-head">
          <h2>Later arrivals</h2>
          <span className="badge badge-blue">{later.length}</span>
        </div>

        {later.length === 0 ? (
          <EmptyState
            mark="▤"
            title="No future arrivals booked"
            message="Future bookings will be listed here as guests reserve rooms."
          />
        ) : (
          renderTable(later, { eligible: false })
        )}
      </div>

      {/* ---------- Confirmation ---------- */}
      {confirming ? (
        <Modal
          title={'Check in booking #' + confirming.id}
          onClose={() => setConfirming(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirming(null)}
                disabled={working}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-green"
                onClick={doCheckIn}
                disabled={working}
              >
                {working ? <InlineLoading label="Checking in…" /> : 'Confirm check-in'}
              </button>
            </>
          }
        >
          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <ul className="summary-list">
            <li>
              <span>Guest</span>
              <span>{guestLabel(directory, confirming.guest)}</span>
            </li>
            <li>
              <span>Room</span>
              <span>
                {confirmRoom
                  ? confirmRoom.room_number + ' · ' + confirmRoom.room_type_name
                  : '#' + confirming.room}
              </span>
            </li>
            <li>
              <span>Stay</span>
              <span>
                {formatDate(confirming.check_in)} → {formatDate(confirming.check_out)}
              </span>
            </li>
            <li>
              <span>Nights</span>
              <span>{nightsBetween(confirming.check_in, confirming.check_out)}</span>
            </li>
            <li>
              <span>Guests</span>
              <span>{confirming.num_guests}</span>
            </li>
            <li>
              <span>Nightly rate</span>
              <span>{money(confirming.nightly_rate)}</span>
            </li>
          </ul>

          <div style={{ marginTop: 16 }}>
            <Alert type="info">
              The booking becomes <strong>checked in</strong>, the room becomes{' '}
              <strong>occupied</strong>, and the guest can order room service.
            </Alert>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
