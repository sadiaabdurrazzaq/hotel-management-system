/* ============================================================
   src/pages/receptionist/ReceptionistDashboard.jsx
   Front-desk overview: room availability, today's movements and
   shortcuts into the desk operations.

   GET /api/rooms/
   GET /api/bookings/   — receptionists receive every booking
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, roomsApi } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { ROOM_STATUS_LABELS, formatDate, todayISO } from '../../utils/format';
import { guestLabel, loadDirectory } from '../../utils/directory';

export default function ReceptionistDashboard() {
  const { user } = useAuth();

  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [directory, setDirectory] = useState({ map: {}, users: [], available: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [roomData, bookingData, directoryData] = await Promise.all([
          roomsApi.list(),
          bookingsApi.list(),
          loadDirectory()
        ]);

        if (!active) return;

        setRooms(Array.isArray(roomData) ? roomData : []);
        setBookings(Array.isArray(bookingData) ? bookingData : []);
        setDirectory(directoryData);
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

  if (loading) return <Loading label="Loading the front desk…" />;

  const today = todayISO();
  const count = (status) => rooms.filter((room) => room.status === status).length;

  const roomNumber = (id) => {
    const room = rooms.find((item) => item.id === id);
    return room ? room.room_number : '#' + id;
  };

  const arrivalsToday = bookings.filter(
    (booking) =>
      booking.check_in === today && ['pending', 'reserved'].includes(booking.status)
  );

  const departuresToday = bookings.filter(
    (booking) => booking.check_out === today && booking.status === 'checked_in'
  );

  const inHouse = bookings.filter((booking) => booking.status === 'checked_in');

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Good day, {user.username}</h1>
          <p className="sub">
            {formatDate(today)} · {arrivalsToday.length} arrival
            {arrivalsToday.length === 1 ? '' : 's'} and {departuresToday.length}{' '}
            departure{departuresToday.length === 1 ? '' : 's'} expected
          </p>
        </div>

        <div className="row">
          <Link to="/receptionist/walk-in" className="btn btn-gold">
            Walk-in booking
          </Link>
        </div>
      </div>

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </div>
      ) : null}

      {/* ---------- Room status summary ---------- */}
      <div className="grid grid-stats" style={{ marginBottom: 24 }}>
        <StatCard label="Total rooms" value={rooms.length} tone="navy" />
        <StatCard
          label={ROOM_STATUS_LABELS.available}
          value={count('available')}
          hint="Ready to sell"
          tone="green"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.occupied}
          value={count('occupied')}
          hint="Guests in house"
          tone="red"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.cleaning}
          value={count('cleaning')}
          hint="With housekeeping"
          tone="orange"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.reserved}
          value={count('reserved')}
          tone="blue"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.maintenance}
          value={count('maintenance')}
          tone="navy"
        />
      </div>

      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {/* ---------- Arrivals ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>Arriving today</h2>
            <Link to="/receptionist/check-in" className="btn btn-ghost btn-sm">
              Check-in desk
            </Link>
          </div>

          {arrivalsToday.length === 0 ? (
            <EmptyState
              mark="→"
              title="No arrivals booked for today"
              message="Bookings become checkable on their own check-in date."
            />
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 460 }}>
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {arrivalsToday.map((booking) => (
                    <tr key={booking.id}>
                      <td>#{booking.id}</td>
                      <td>{guestLabel(directory, booking.guest)}</td>
                      <td>{roomNumber(booking.room)}</td>
                      <td>
                        <StatusBadge kind="booking" value={booking.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ---------- Departures ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>Departing today</h2>
            <Link to="/receptionist/check-out" className="btn btn-ghost btn-sm">
              Check-out desk
            </Link>
          </div>

          {departuresToday.length === 0 ? (
            <EmptyState
              mark="←"
              title="No departures booked for today"
              message="Checked-in bookings whose last night is tonight appear here."
            />
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 460 }}>
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {departuresToday.map((booking) => (
                    <tr key={booking.id}>
                      <td>#{booking.id}</td>
                      <td>{guestLabel(directory, booking.guest)}</td>
                      <td>{roomNumber(booking.room)}</td>
                      <td>
                        <StatusBadge kind="booking" value={booking.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ---------- In house ---------- */}
      <div className="card">
        <div className="card-head">
          <h2>Currently in house</h2>
          <span className="badge badge-green">{inHouse.length} checked in</span>
        </div>

        {inHouse.length === 0 ? (
          <EmptyState
            mark="▦"
            title="The hotel is empty"
            message="Nobody is checked in at the moment."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Checked in</th>
                  <th>Departing</th>
                  <th className="num">Guests</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {inHouse.map((booking) => (
                  <tr key={booking.id}>
                    <td className="bold">#{booking.id}</td>
                    <td>{guestLabel(directory, booking.guest)}</td>
                    <td>{roomNumber(booking.room)}</td>
                    <td className="nowrap">{formatDate(booking.check_in)}</td>
                    <td className="nowrap">{formatDate(booking.check_out)}</td>
                    <td className="num">{booking.num_guests}</td>
                    <td className="actions">
                      <Link
                        to="/receptionist/payments"
                        className="btn btn-outline btn-sm"
                      >
                        Bill
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!directory.available ? (
        <p className="small text-muted" style={{ marginTop: 16 }}>
          Guest names are shown as account numbers because the account directory is
          restricted to administrators on the backend.
        </p>
      ) : null}
    </>
  );
}
