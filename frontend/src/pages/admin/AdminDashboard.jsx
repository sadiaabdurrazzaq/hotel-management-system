/* ============================================================
   src/pages/admin/AdminDashboard.jsx
   Hotel-wide overview for management.

   GET /api/rooms/
   GET /api/rooms/types/
   GET /api/bookings/
   GET /api/accounts/staff/   — every non-admin account
   GET /api/food/menu/
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, foodApi, roomsApi, staffApi } from '../../api/api';
import {
  ROLE_LABELS,
  ROOM_STATUS_LABELS,
  formatDate,
  money,
  nightsBetween,
  todayISO
} from '../../utils/format';

export default function AdminDashboard() {
  const [rooms, setRooms] = useState([]);
  const [types, setTypes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [roomData, typeData, bookingData, accountData, menuData] =
          await Promise.all([
            roomsApi.list(),
            roomsApi.types.list(),
            bookingsApi.list(),
            staffApi.list(),
            foodApi.menu()
          ]);

        if (!active) return;

        setRooms(Array.isArray(roomData) ? roomData : []);
        setTypes(Array.isArray(typeData) ? typeData : []);
        setBookings(Array.isArray(bookingData) ? bookingData : []);
        setAccounts(Array.isArray(accountData) ? accountData : []);
        setMenu(Array.isArray(menuData) ? menuData : []);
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

  if (loading) return <Loading label="Loading hotel overview…" />;

  const count = (status) => rooms.filter((room) => room.status === status).length;
  const roomNumber = (id) => {
    const room = rooms.find((item) => item.id === id);
    return room ? room.room_number : '#' + id;
  };

  const receptionists = accounts.filter((user) => user.role === 'receptionist');
  const housekeepers = accounts.filter((user) => user.role === 'housekeeping');
  const guests = accounts.filter((user) => user.role === 'guest');

  const today = todayISO();
  const inHouse = bookings.filter((booking) => booking.status === 'checked_in');
  const arrivalsToday = bookings.filter(
    (booking) =>
      booking.check_in === today && ['pending', 'reserved'].includes(booking.status)
  );

  /* Nightly value of the rooms currently sold. */
  const occupiedValue = inHouse.reduce(
    (sum, booking) => sum + Number(booking.nightly_rate),
    0
  );

  const occupancy =
    rooms.length > 0 ? Math.round((count('occupied') / rooms.length) * 100) : 0;

  const recent = bookings.slice(0, 6);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Management</div>
          <h1>Hotel overview</h1>
          <p className="sub">
            {formatDate(today)} · {occupancy}% of rooms occupied
          </p>
        </div>

        <div className="row">
          <Link to="/admin/rooms/add" className="btn btn-gold">
            Add a room
          </Link>
          <Link to="/admin/staff" className="btn btn-outline">
            Manage staff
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

      {/* ---------- Rooms ---------- */}
      <h2 style={{ marginBottom: 12 }}>Rooms</h2>
      <div className="grid grid-stats" style={{ marginBottom: 26 }}>
        <StatCard
          label="Total rooms"
          value={rooms.length}
          hint={types.length + ' room types'}
          tone="navy"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.available}
          value={count('available')}
          tone="green"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.occupied}
          value={count('occupied')}
          hint={money(occupiedValue) + ' / night'}
          tone="red"
        />
        <StatCard
          label={ROOM_STATUS_LABELS.cleaning}
          value={count('cleaning')}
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

      {/* ---------- Business ---------- */}
      <h2 style={{ marginBottom: 12 }}>Bookings &amp; people</h2>
      <div className="grid grid-stats" style={{ marginBottom: 26 }}>
        <StatCard label="Total bookings" value={bookings.length} tone="navy" />
        <StatCard
          label="Guests in house"
          value={inHouse.length}
          hint="Checked in now"
          tone="green"
        />
        <StatCard
          label="Arriving today"
          value={arrivalsToday.length}
          tone="orange"
        />
        <StatCard
          label="Guest accounts"
          value={guests.length}
          tone="blue"
        />
        <StatCard
          label="Staff accounts"
          value={receptionists.length + housekeepers.length}
          hint={
            receptionists.length +
            ' reception · ' +
            housekeepers.length +
            ' housekeeping'
          }
          tone="gold"
        />
        <StatCard
          label="Menu items"
          value={menu.length}
          hint="Currently available"
          tone="gold"
        />
      </div>

      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {/* ---------- Room types ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>Room types</h2>
            <Link to="/admin/room-types" className="btn btn-ghost btn-sm">
              Manage
            </Link>
          </div>

          {types.length === 0 ? (
            <EmptyState
              mark="◈"
              title="No room types defined"
              message="A room needs a type before it can be created."
            />
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 420 }}>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th className="num">Capacity</th>
                    <th className="num">Base rate</th>
                    <th className="num">Rooms</th>
                  </tr>
                </thead>
                <tbody>
                  {types.map((type) => (
                    <tr key={type.id}>
                      <td className="bold">{type.name}</td>
                      <td className="num">{type.capacity}</td>
                      <td className="num">{money(type.base_rate)}</td>
                      <td className="num">
                        {rooms.filter((room) => room.room_type === type.id).length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ---------- Staff ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>Staff overview</h2>
            <Link to="/admin/staff" className="btn btn-ghost btn-sm">
              Manage
            </Link>
          </div>

          {receptionists.length + housekeepers.length === 0 ? (
            <EmptyState
              mark="◉"
              title="No staff accounts yet"
              message="Create reception and housekeeping accounts from the staff screen."
            />
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 420 }}>
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {receptionists.concat(housekeepers).map((member) => (
                    <tr key={member.id}>
                      <td className="bold">{member.username}</td>
                      <td>
                        <span
                          className={
                            member.role === 'receptionist'
                              ? 'badge badge-blue'
                              : 'badge badge-orange'
                          }
                        >
                          {ROLE_LABELS[member.role] || member.role}
                        </span>
                      </td>
                      <td className="small">{member.email || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ---------- Recent bookings ---------- */}
      <div className="card">
        <div className="card-head">
          <h2>Latest bookings</h2>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            mark="▤"
            title="No bookings yet"
            message="Bookings taken online or at the desk will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Stay</th>
                  <th className="num">Room charge</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((booking) => {
                  const account = accounts.find((item) => item.id === booking.guest);
                  const nights = nightsBetween(booking.check_in, booking.check_out);

                  return (
                    <tr key={booking.id}>
                      <td className="bold">#{booking.id}</td>
                      <td>{account ? account.username : 'Guest #' + booking.guest}</td>
                      <td>{roomNumber(booking.room)}</td>
                      <td className="nowrap">
                        {formatDate(booking.check_in)} → {formatDate(booking.check_out)}
                      </td>
                      <td className="num">
                        {money(Number(booking.nightly_rate) * nights)}
                      </td>
                      <td>
                        <StatusBadge kind="booking" value={booking.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
