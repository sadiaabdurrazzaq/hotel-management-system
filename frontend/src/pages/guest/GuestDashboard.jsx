/* ============================================================
   src/pages/guest/GuestDashboard.jsx
   Welcome panel, a summary of the guest's own activity and the
   shortcuts the handover asked for.

   GET /api/bookings/      (guests receive only their own)
   GET /api/food/orders/   (guests receive only their own)
   GET /api/rooms/
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, foodApi, roomsApi } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { formatDate, money, nightsBetween, todayISO } from '../../utils/format';

const SHORTCUTS = [
  { to: '/rooms', label: 'Search rooms', text: 'Check availability for your dates', icon: '⌕' },
  { to: '/guest/bookings', label: 'My bookings', text: 'Current and past stays', icon: '▤' },
  { to: '/guest/menu', label: 'Food menu', text: 'Order to your room', icon: '✦' },
  { to: '/guest/orders', label: 'My orders', text: 'What you have ordered', icon: '☰' }
];

export default function GuestDashboard() {
  const { user } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [bookingData, orderData, roomData] = await Promise.all([
          bookingsApi.list(),
          foodApi.orders(),
          roomsApi.list()
        ]);

        if (!active) return;

        setBookings(Array.isArray(bookingData) ? bookingData : []);
        setOrders(Array.isArray(orderData) ? orderData : []);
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

  const roomNumber = (id) => {
    const room = rooms.find((item) => item.id === id);
    return room ? room.room_number : '#' + id;
  };

  if (loading) return <Loading label="Loading your dashboard…" />;

  const activeStay = bookings.find((booking) => booking.status === 'checked_in');
  const upcoming = bookings.filter(
    (booking) =>
      ['pending', 'reserved'].includes(booking.status) &&
      booking.check_out >= todayISO()
  );
  const past = bookings.filter((booking) => booking.status === 'checked_out');
  const recent = bookings.slice(0, 4);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Guest portal</div>
          <h1>Welcome, {user.first_name || user.username}</h1>
          <p className="sub">
            {activeStay
              ? 'You are checked in to room ' +
                roomNumber(activeStay.room) +
                '. Room service is open.'
              : 'Everything about your stays with us is on this page.'}
          </p>
        </div>

        <Link to="/rooms" className="btn btn-gold">
          Book a room
        </Link>
      </div>

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </div>
      ) : null}

      {/* ---------- Summary ---------- */}
      <div className="grid grid-stats" style={{ marginBottom: 24 }}>
        <StatCard
          label="Total bookings"
          value={bookings.length}
          hint="Across all time"
          tone="navy"
        />
        <StatCard
          label="Upcoming"
          value={upcoming.length}
          hint="Pending or reserved"
          tone="orange"
        />
        <StatCard
          label="Completed stays"
          value={past.length}
          hint="Checked out"
          tone="blue"
        />
        <StatCard
          label="Food orders"
          value={orders.length}
          hint="Placed during your stays"
          tone="gold"
        />
      </div>

      {/* ---------- Active stay ---------- */}
      {activeStay ? (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-head">
            <h2>Your current stay</h2>
            <StatusBadge kind="booking" value={activeStay.status} />
          </div>

          <div className="card-body">
            <div className="grid grid-2">
              <ul className="summary-list">
                <li>
                  <span>Room</span>
                  <span>{roomNumber(activeStay.room)}</span>
                </li>
                <li>
                  <span>Check-in</span>
                  <span>{formatDate(activeStay.check_in)}</span>
                </li>
                <li>
                  <span>Check-out</span>
                  <span>{formatDate(activeStay.check_out)}</span>
                </li>
                <li>
                  <span>Guests</span>
                  <span>{activeStay.num_guests}</span>
                </li>
                <li>
                  <span>Nightly rate</span>
                  <span>{money(activeStay.nightly_rate)}</span>
                </li>
                <li>
                  <span>Room charge so far</span>
                  <span>
                    {money(
                      Number(activeStay.nightly_rate) *
                        nightsBetween(activeStay.check_in, activeStay.check_out)
                    )}
                  </span>
                </li>
              </ul>

              <div className="stack">
                <Link to="/guest/menu" className="btn btn-gold btn-block">
                  Order food and drinks
                </Link>
                <Link
                  to={'/guest/bills/' + activeStay.id}
                  className="btn btn-outline btn-block"
                >
                  View my bill
                </Link>
                <Link
                  to={'/guest/bookings/' + activeStay.id}
                  className="btn btn-outline btn-block"
                >
                  Booking details
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-head">
            <h2>No active stay</h2>
          </div>
          <EmptyState
            mark="✦"
            title="Room service opens after check-in"
            message="Food and drink ordering becomes available once reception has checked you in to your room."
            action={
              <Link to="/rooms" className="btn">
                Search for a room
              </Link>
            }
          />
        </div>
      )}

      {/* ---------- Recent bookings ---------- */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-head">
          <h2>Recent bookings</h2>
          <Link to="/guest/bookings" className="btn btn-ghost btn-sm">
            View all
          </Link>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            mark="▤"
            title="You have not booked yet"
            message="Your bookings will appear here as soon as you make one."
            action={
              <Link to="/rooms" className="btn">
                Find a room
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Room</th>
                  <th>Stay</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recent.map((booking) => (
                  <tr key={booking.id}>
                    <td>#{booking.id}</td>
                    <td>{roomNumber(booking.room)}</td>
                    <td className="nowrap">
                      {formatDate(booking.check_in)} → {formatDate(booking.check_out)}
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---------- Shortcuts ---------- */}
      <div className="grid grid-cards">
        {SHORTCUTS.map((shortcut) => (
          <Link to={shortcut.to} key={shortcut.to} className="linkcard">
            <span className="lc-icon" aria-hidden="true">
              {shortcut.icon}
            </span>
            <span className="lc-body">
              <span className="lc-title">{shortcut.label}</span>
              <span className="lc-text">{shortcut.text}</span>
            </span>
            <span className="lc-go" aria-hidden="true">
              →
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
