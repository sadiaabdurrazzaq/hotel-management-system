/* ============================================================
   src/pages/guest/GuestOrders.jsx
   Everything the guest has ordered.

   GET /api/food/orders/   — the backend returns only this guest's orders
   GET /api/food/menu/     — item names
   GET /api/rooms/ + /api/bookings/  — to label each order with its room
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import { bookingsApi, foodApi, roomsApi } from '../../api/api';
import { formatDateTime, money } from '../../utils/format';

export default function GuestOrders() {
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [orderData, menuData, bookingData, roomData] = await Promise.all([
          foodApi.orders(),
          foodApi.menu(),
          bookingsApi.list(),
          roomsApi.list()
        ]);

        if (!active) return;

        setOrders(Array.isArray(orderData) ? orderData : []);
        setMenu(Array.isArray(menuData) ? menuData : []);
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

  if (loading) return <Loading label="Loading your orders…" />;

  const itemName = (id) => {
    const item = menu.find((entry) => entry.id === id);
    return item ? item.name : 'Menu item #' + id;
  };

  const roomLabel = (bookingId) => {
    const booking = bookings.find((entry) => entry.id === bookingId);
    if (!booking) return 'Booking #' + bookingId;
    const room = rooms.find((entry) => entry.id === booking.room);
    return room ? 'Room ' + room.room_number : 'Booking #' + bookingId;
  };

  const grandTotal = orders.reduce(
    (sum, order) => sum + Number(order.price_snapshot) * order.quantity,
    0
  );

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Room service</div>
          <h1>My orders</h1>
          <p className="sub">Every food and drink order placed on your account.</p>
        </div>

        <Link to="/guest/menu" className="btn btn-gold">
          Order something
        </Link>
      </div>

      {error ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setError('')}>
            {error}
          </Alert>
        </div>
      ) : null}

      <div className="card">
        {orders.length === 0 ? (
          <EmptyState
            mark="✦"
            title="No orders yet"
            message="Anything you order during a stay is listed here and added to that booking's bill."
            action={
              <Link to="/guest/menu" className="btn">
                Browse the menu
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Charged to</th>
                    <th>Ordered</th>
                    <th className="num">Qty</th>
                    <th className="num">Unit price</th>
                    <th className="num">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="bold">{itemName(order.menu_item)}</td>
                      <td>
                        <Link to={'/guest/bills/' + order.booking}>
                          {roomLabel(order.booking)}
                        </Link>
                      </td>
                      <td className="nowrap">{formatDateTime(order.ordered_at)}</td>
                      <td className="num">{order.quantity}</td>
                      <td className="num">{money(order.price_snapshot)}</td>
                      <td className="num bold">
                        {money(Number(order.price_snapshot) * order.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card-foot row-between">
              <span className="bold">Total ordered across all stays</span>
              <span className="bold mono">{money(grandTotal)}</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}
