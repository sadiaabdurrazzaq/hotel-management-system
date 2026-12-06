/* ============================================================
   src/pages/receptionist/ReceptionistBookings.jsx
   Every booking in the hotel, with filters.

   GET /api/bookings/   — receptionists receive all bookings
   GET /api/rooms/
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, roomsApi } from '../../api/api';
import {
  BOOKING_STATUS_LABELS,
  formatDate,
  formatDateTime,
  money,
  nightsBetween
} from '../../utils/format';
import { guestLabel, loadDirectory } from '../../utils/directory';

const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }].concat(
  Object.keys(BOOKING_STATUS_LABELS).map((key) => ({
    value: key,
    label: BOOKING_STATUS_LABELS[key]
  }))
);

export default function ReceptionistBookings() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [directory, setDirectory] = useState({ map: {}, users: [], available: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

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

  const roomFor = (id) => rooms.find((room) => room.id === id) || null;

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return bookings
      .filter((booking) => (statusFilter ? booking.status === statusFilter : true))
      .filter((booking) => {
        if (!term) return true;
        const room = roomFor(booking.room);
        return (
          String(booking.id) === term ||
          guestLabel(directory, booking.guest).toLowerCase().includes(term) ||
          (room ? String(room.room_number).toLowerCase().includes(term) : false)
        );
      });
  }, [bookings, rooms, directory, statusFilter, search]);

  if (loading) return <Loading label="Loading bookings…" />;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Bookings</h1>
          <p className="sub">
            {bookings.length} booking{bookings.length === 1 ? '' : 's'} on record,
            newest first.
          </p>
        </div>

        <div className="row">
          <Link to="/receptionist/walk-in" className="btn btn-gold">
            New walk-in
          </Link>
          <button type="button" className="btn btn-outline" onClick={load}>
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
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
            placeholder="Booking id, guest or room"
          />
          <Field
            label="Status"
            name="statusFilter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <EmptyState
            mark="▤"
            title={bookings.length === 0 ? 'No bookings yet' : 'Nothing matches'}
            message={
              bookings.length === 0
                ? 'Bookings made by guests online and at the desk will appear here.'
                : 'Try clearing the search or the status filter.'
            }
            action={
              bookings.length === 0 ? (
                <Link to="/receptionist/walk-in" className="btn">
                  Create a walk-in booking
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th className="num">Nights</th>
                  <th className="num">Room charge</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((booking) => {
                  const room = roomFor(booking.room);
                  const nights = nightsBetween(booking.check_in, booking.check_out);

                  return (
                    <tr key={booking.id}>
                      <td className="bold">#{booking.id}</td>
                      <td>{guestLabel(directory, booking.guest)}</td>
                      <td>
                        {room ? room.room_number : '#' + booking.room}
                        {room ? (
                          <div className="small text-muted">{room.room_type_name}</div>
                        ) : null}
                      </td>
                      <td className="nowrap">{formatDate(booking.check_in)}</td>
                      <td className="nowrap">{formatDate(booking.check_out)}</td>
                      <td className="num">{nights}</td>
                      <td className="num">
                        {money(Number(booking.nightly_rate) * nights)}
                      </td>
                      <td>
                        <StatusBadge kind="booking" value={booking.status} />
                      </td>
                      <td className="small text-muted nowrap">
                        {formatDateTime(booking.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!directory.available ? (
        <p className="small text-muted" style={{ marginTop: 16 }}>
          Guest names show as account numbers: the account directory endpoint is
          restricted to administrators.
        </p>
      ) : null}
    </>
  );
}
