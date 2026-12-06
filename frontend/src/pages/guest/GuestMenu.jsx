/* ============================================================
   src/pages/guest/GuestMenu.jsx
   The hotel menu, split into food and drinks, with ordering.

   GET  /api/food/menu/     — the backend returns available items only
   GET  /api/bookings/      — to find the guest's checked-in booking
   POST /api/food/orders/   — { booking, menu_item, quantity }

   The backend only accepts orders on a booking whose status is
   checked_in, so ordering is disabled until there is one.
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading, { InlineLoading } from '../../components/Loading';
import { bookingsApi, foodApi, roomsApi } from '../../api/api';
import { money } from '../../utils/format';
import { validQuantity } from '../../utils/validators';

const CATEGORIES = [
  { key: 'food', label: 'Food' },
  { key: 'drink', label: 'Drinks' }
];

export default function GuestMenu() {
  const [menu, setMenu] = useState([]);
  const [activeBooking, setActiveBooking] = useState(null);
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [tab, setTab] = useState('food');
  const [quantities, setQuantities] = useState({});
  const [quantityErrors, setQuantityErrors] = useState({});
  const [orderingId, setOrderingId] = useState(null);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [menuData, bookingData, roomData] = await Promise.all([
          foodApi.menu(),
          bookingsApi.list(),
          roomsApi.list()
        ]);

        if (!active) return;

        setMenu(Array.isArray(menuData) ? menuData : []);

        const stay = (Array.isArray(bookingData) ? bookingData : []).find(
          (booking) => booking.status === 'checked_in'
        );

        setActiveBooking(stay || null);

        if (stay) {
          const matched = (Array.isArray(roomData) ? roomData : []).find(
            (item) => item.id === stay.room
          );
          setRoom(matched || null);
        }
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

  function setQuantity(itemId, value) {
    setQuantities((current) => ({ ...current, [itemId]: value }));
    setQuantityErrors((current) => ({ ...current, [itemId]: '' }));
  }

  async function placeOrder(item) {
    setError('');
    setSuccess('');

    const quantity = quantities[item.id] === undefined ? 1 : quantities[item.id];
    const quantityError = validQuantity(quantity);

    if (quantityError) {
      setQuantityErrors((current) => ({ ...current, [item.id]: quantityError }));
      return;
    }

    setOrderingId(item.id);

    try {
      await foodApi.createOrder({
        booking: activeBooking.id,
        menu_item: item.id,
        quantity: Number(quantity)
      });

      setSuccess(
        Number(quantity) +
          ' × ' +
          item.name +
          ' ordered to room ' +
          (room ? room.room_number : activeBooking.room) +
          '. It has been added to your bill.'
      );

      setQuantity(item.id, 1);
    } catch (orderError) {
      setError(orderError.message);
    } finally {
      setOrderingId(null);
    }
  }

  if (loading) return <Loading label="Loading the menu…" />;

  const items = menu.filter((item) => item.category === tab);
  const canOrder = Boolean(activeBooking);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Room service</div>
          <h1>Food &amp; drink menu</h1>
          <p className="sub">
            {canOrder
              ? 'Ordering to room ' + (room ? room.room_number : activeBooking.room) + '.'
              : 'Browse the menu. Ordering opens once you are checked in.'}
          </p>
        </div>

        <Link to="/guest/orders" className="btn btn-outline">
          My orders
        </Link>
      </div>

      {!canOrder ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="warning" title="Ordering is closed">
            Food and drink orders are only accepted during an active stay. Once
            reception checks you in, this page lets you order straight to your room.
          </Alert>
        </div>
      ) : null}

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

      <div className="tabs">
        {CATEGORIES.map((category) => (
          <button
            key={category.key}
            type="button"
            className={tab === category.key ? 'active' : ''}
            onClick={() => setTab(category.key)}
          >
            {category.label} (
            {menu.filter((item) => item.category === category.key).length})
          </button>
        ))}
      </div>

      <div className="card card-pad">
        {items.length === 0 ? (
          <EmptyState
            mark="✦"
            title={'No ' + tab + ' items on the menu'}
            message="The kitchen has not published anything in this category yet."
          />
        ) : (
          items.map((item) => (
            <div className="menu-item" key={item.id}>
              <div className="mi-main">
                <div className="mi-name">{item.name}</div>
                {item.description ? (
                  <div className="mi-desc">{item.description}</div>
                ) : null}
                {quantityErrors[item.id] ? (
                  <div className="field-error">{quantityErrors[item.id]}</div>
                ) : null}
              </div>

              <div className="mi-price">{money(item.price)}</div>

              <div className="mi-order">
                <label className="skip-link" htmlFor={'qty-' + item.id}>
                  Quantity for {item.name}
                </label>
                <input
                  id={'qty-' + item.id}
                  className="qty-input"
                  type="number"
                  min="1"
                  max="99"
                  step="1"
                  value={quantities[item.id] === undefined ? 1 : quantities[item.id]}
                  onChange={(event) => setQuantity(item.id, event.target.value)}
                  disabled={!canOrder}
                />
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={() => placeOrder(item)}
                  disabled={!canOrder || orderingId === item.id}
                >
                  {orderingId === item.id ? (
                    <InlineLoading label="Sending…" />
                  ) : (
                    'Order'
                  )}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <p className="small text-muted" style={{ marginTop: 16 }}>
        Prices are held at the moment you order, so later menu changes never alter a
        bill you have already run up.
      </p>
    </>
  );
}
