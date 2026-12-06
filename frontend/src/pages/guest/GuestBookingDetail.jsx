/* ============================================================
   src/pages/guest/GuestBookingDetail.jsx
   One booking in full.

   The backend's booking-detail route is restricted to staff
   (BookingDetailView returns an empty queryset for guests), so
   this page reads the guest's own list endpoint and picks the
   booking out of it. No backend change is needed.
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, foodApi, roomsApi } from '../../api/api';
import {
  formatDate,
  formatDateTime,
  money,
  nightsBetween
} from '../../utils/format';

/* The room-status lifecycle, shown as a small progress list. */
const STEPS = [
  { key: 'pending', label: 'Booking created', note: 'Awaiting arrival' },
  { key: 'reserved', label: 'Reserved', note: 'Confirmed by reception' },
  { key: 'checked_in', label: 'Checked in', note: 'Room occupied, room service open' },
  { key: 'checked_out', label: 'Checked out', note: 'Room sent for cleaning' }
];

export default function GuestBookingDetail() {
  const { id } = useParams();

  const [booking, setBooking] = useState(null);
  const [room, setRoom] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [bookingList, roomList, orderList, menuList] = await Promise.all([
          bookingsApi.list(),
          roomsApi.list(),
          foodApi.orders(),
          foodApi.menu()
        ]);

        if (!active) return;

        const found = (Array.isArray(bookingList) ? bookingList : []).find(
          (item) => String(item.id) === String(id)
        );

        setBooking(found || null);

        if (found) {
          const matchedRoom = (Array.isArray(roomList) ? roomList : []).find(
            (item) => item.id === found.room
          );
          setRoom(matchedRoom || null);

          setOrders(
            (Array.isArray(orderList) ? orderList : []).filter(
              (order) => order.booking === found.id
            )
          );
        }

        setMenu(Array.isArray(menuList) ? menuList : []);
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
  }, [id]);

  if (loading) return <Loading label="Loading booking…" />;

  if (error) {
    return (
      <>
        <div className="page-head">
          <h1>Booking #{id}</h1>
        </div>
        <Alert type="error">{error}</Alert>
      </>
    );
  }

  if (!booking) {
    return (
      <>
        <div className="page-head">
          <h1>Booking #{id}</h1>
        </div>
        <div className="card">
          <EmptyState
            mark="?"
            title="Booking not found"
            message="This booking is not on your account. You can only view your own bookings."
            action={
              <Link to="/guest/bookings" className="btn">
                Back to my bookings
              </Link>
            }
          />
        </div>
      </>
    );
  }

  const nights = nightsBetween(booking.check_in, booking.check_out);
  const roomTotal = Number(booking.nightly_rate) * nights;

  const itemName = (menuItemId) => {
    const item = menu.find((entry) => entry.id === menuItemId);
    return item ? item.name : 'Menu item #' + menuItemId;
  };

  const foodTotal = orders.reduce(
    (sum, order) => sum + Number(order.price_snapshot) * order.quantity,
    0
  );

  const reachedIndex = STEPS.findIndex((step) => step.key === booking.status);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Booking #{booking.id}</div>
          <h1>Room {room ? room.room_number : booking.room}</h1>
          <p className="sub">
            {formatDate(booking.check_in)} → {formatDate(booking.check_out)} ·{' '}
            {nights} night{nights === 1 ? '' : 's'}
          </p>
        </div>

        <div className="row">
          <StatusBadge kind="booking" value={booking.status} />
          <Link to={'/guest/bills/' + booking.id} className="btn">
            View bill
          </Link>
        </div>
      </div>

      <div className="grid grid-2">
        {/* ---------- Booking facts ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>Booking details</h2>
          </div>
          <div className="card-body">
            <ul className="summary-list">
              <li>
                <span>Room number</span>
                <span>{room ? room.room_number : '#' + booking.room}</span>
              </li>
              <li>
                <span>Room type</span>
                <span>{room ? room.room_type_name : '—'}</span>
              </li>
              <li>
                <span>Floor</span>
                <span>{room ? room.floor : '—'}</span>
              </li>
              <li>
                <span>Check-in</span>
                <span>{formatDate(booking.check_in)}</span>
              </li>
              <li>
                <span>Check-out</span>
                <span>{formatDate(booking.check_out)}</span>
              </li>
              <li>
                <span>Nights</span>
                <span>{nights}</span>
              </li>
              <li>
                <span>Guests</span>
                <span>{booking.num_guests}</span>
              </li>
              <li>
                <span>Rate held at booking</span>
                <span>{money(booking.nightly_rate)} / night</span>
              </li>
              <li>
                <span>Room charge</span>
                <span>{money(roomTotal)}</span>
              </li>
              <li>
                <span>Booked on</span>
                <span>{formatDateTime(booking.created_at)}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* ---------- Progress + orders ---------- */}
        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h2>Where this booking stands</h2>
            </div>
            <div className="card-body">
              {booking.status === 'cancelled' ? (
                <Alert type="warning">This booking was cancelled.</Alert>
              ) : (
                <ul className="timeline">
                  {STEPS.map((step, index) => (
                    <li
                      key={step.key}
                      className={
                        index < reachedIndex
                          ? 'done'
                          : index === reachedIndex
                          ? 'current'
                          : ''
                      }
                    >
                      <strong>{step.label}</strong>
                      <div className="text-muted small">{step.note}</div>
                    </li>
                  ))}
                </ul>
              )}

              {booking.status === 'pending' ? (
                <Alert type="info">
                  Reception checks you in at the desk on {formatDate(booking.check_in)}.
                </Alert>
              ) : null}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Food orders on this booking</h2>
              <span className="badge badge-navy">{orders.length}</span>
            </div>

            {orders.length === 0 ? (
              <EmptyState
                mark="✦"
                title="No orders on this booking"
                message={
                  booking.status === 'checked_in'
                    ? 'Room service is open — order from the menu whenever you like.'
                    : 'Ordering is available while you are checked in.'
                }
                action={
                  booking.status === 'checked_in' ? (
                    <Link to="/guest/menu" className="btn">
                      Open the menu
                    </Link>
                  ) : null
                }
              />
            ) : (
              <>
                <div className="table-wrap">
                  <table className="table" style={{ minWidth: 420 }}>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th className="num">Qty</th>
                        <th className="num">Price</th>
                        <th className="num">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            {itemName(order.menu_item)}
                            <div className="small text-muted">
                              {formatDateTime(order.ordered_at)}
                            </div>
                          </td>
                          <td className="num">{order.quantity}</td>
                          <td className="num">{money(order.price_snapshot)}</td>
                          <td className="num">
                            {money(Number(order.price_snapshot) * order.quantity)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="card-foot row-between">
                  <span className="bold">Food total</span>
                  <span className="bold mono">{money(foodTotal)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <Link to="/guest/bookings" className="btn btn-outline">
          Back to my bookings
        </Link>
      </div>
    </>
  );
}
