/* ============================================================
   src/pages/guest/GuestBookings.jsx
   The guest's own booking history.

   GET /api/bookings/   — the backend filters this to the logged-in guest
   GET /api/rooms/      — to turn room ids into room numbers
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, roomsApi } from '../../api/api';
import {
  BOOKING_STATUS_LABELS,
  formatDate,
  money,
  nightsBetween
} from '../../utils/format';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'current', label: 'Current' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' }
];

export default function GuestBookings() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [bookingData, roomData] = await Promise.all([
          bookingsApi.list(),
          roomsApi.list()
        ]);

        if (!active) return;

        setBookings(Array.isArray(bookingData) ? bookingData : []);
        setRooms(Array.isArray(roomData) ? roomData : []);
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  const roomFor = (id) => rooms.find((room) => room.id === id) || null;

  const visible = useMemo(() => {
    if (filter === 'current') {
      return bookings.filter((booking) => booking.status === 'checked_in');
    }
    if (filter === 'upcoming') {
      return bookings.filter((booking) =>
        ['pending', 'reserved'].includes(booking.status)
      );
    }
    if (filter === 'past') {
      return bookings.filter((booking) =>
        ['checked_out', 'cancelled'].includes(booking.status)
      );
    }
    return bookings;
  }, [bookings, filter]);

  if (loading) return <Loading label="Loading your bookings…" />;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Guest portal</div>
          <h1>My bookings</h1>
          <p className="sub">Every reservation on your account, newest first.</p>
        </div>

        <Link to="/rooms" className="btn btn-gold">
          New booking
        </Link>
      </div>

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </div>
      ) : null}

      <div className="tabs">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={filter === item.key ? 'active' : ''}
            onClick={() => setFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <EmptyState
            mark="▤"
            title={
              bookings.length === 0
                ? 'No bookings yet'
                : 'Nothing matches this filter'
            }
            message={
              bookings.length === 0
                ? 'Search for a room and your first booking will show up here.'
                : 'Try another tab to see your other bookings.'
            }
            action={
              bookings.length === 0 ? (
                <Link to="/rooms" className="btn">
                  Search rooms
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
                  <th>Room</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th className="num">Nights</th>
                  <th className="num">Guests</th>
                  <th className="num">Room charge</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((booking) => {
                  const room = roomFor(booking.room);
                  const nights = nightsBetween(booking.check_in, booking.check_out);

                  return (
                    <tr key={booking.id}>
                      <td className="bold">#{booking.id}</td>
                      <td>
                        {room ? room.room_number : '#' + booking.room}
                        {room ? (
                          <div className="small text-muted">{room.room_type_name}</div>
                        ) : null}
                      </td>
                      <td className="nowrap">{formatDate(booking.check_in)}</td>
                      <td className="nowrap">{formatDate(booking.check_out)}</td>
                      <td className="num">{nights}</td>
                      <td className="num">{booking.num_guests}</td>
                      <td className="num">
                        {money(Number(booking.nightly_rate) * nights)}
                      </td>
                      <td>
                        <StatusBadge kind="booking" value={booking.status} />
                      </td>
                      <td className="actions">
                        <Link
                          to={'/guest/bookings/' + booking.id}
                          className="btn btn-outline btn-sm"
                        >
                          Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="small text-muted" style={{ marginTop: 16 }}>
        Statuses follow the hotel's booking cycle:{' '}
        {Object.values(BOOKING_STATUS_LABELS).join(' → ')}.
      </p>
    </>
  );
}
