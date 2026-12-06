/* ============================================================
   src/pages/receptionist/CheckOut.jsx
   Check a guest out, showing the bill first.

   GET  /api/bookings/
   GET  /api/payments/bill/<booking_id>/
   POST /api/bookings/<id>/check-out/

   Checkout marks the booking checked out, sets the room to
   cleaning and raises a housekeeping task — all on the backend.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Loading, { InlineLoading } from '../../components/Loading';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, paymentsApi, roomsApi } from '../../api/api';
import { formatDate, money, todayISO } from '../../utils/format';
import { guestLabel, loadDirectory } from '../../utils/directory';

export default function CheckOut() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [directory, setDirectory] = useState({ map: {}, users: [], available: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selected, setSelected] = useState(null);
  const [bill, setBill] = useState(null);
  const [billLoading, setBillLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [working, setWorking] = useState(false);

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

  const inHouse = useMemo(
    () =>
      bookings
        .filter((booking) => booking.status === 'checked_in')
        .sort((a, b) => a.check_out.localeCompare(b.check_out)),
    [bookings]
  );

  async function openCheckout(booking) {
    setSelected(booking);
    setBill(null);
    setModalError('');
    setBillLoading(true);

    try {
      const data = await paymentsApi.bill(booking.id);
      setBill(data);
    } catch (billError) {
      setModalError('The bill could not be loaded: ' + billError.message);
    } finally {
      setBillLoading(false);
    }
  }

  async function doCheckOut() {
    setModalError('');
    setWorking(true);

    try {
      const result = await bookingsApi.checkOut(selected.id);

      setSuccess(
        result.message +
          ' Room ' +
          result.room_number +
          ' is now marked ' +
          result.room_status +
          ' and is waiting for housekeeping.'
      );

      setSelected(null);
      setBill(null);
      await load();
    } catch (checkOutError) {
      setModalError(checkOutError.message);
    } finally {
      setWorking(false);
    }
  }

  if (loading) return <Loading label="Loading occupied rooms…" />;

  const today = todayISO();
  const selectedRoom = selected ? roomFor(selected.room) : null;
  const outstanding = bill ? Number(bill.balance) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Check-out</h1>
          <p className="sub">
            {inHouse.length} room{inHouse.length === 1 ? '' : 's'} occupied. Review the
            bill, then complete the checkout.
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

      <div className="card">
        <div className="card-head">
          <h2>Occupied rooms</h2>
          <span className="badge badge-red">{inHouse.length} in house</span>
        </div>

        {inHouse.length === 0 ? (
          <EmptyState
            mark="←"
            title="No guests are checked in"
            message="Only a checked-in booking can be checked out."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Arrived</th>
                  <th>Due out</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {inHouse.map((booking) => {
                  const room = roomFor(booking.room);
                  const dueOut = booking.check_out <= today;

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
                      <td className="nowrap">
                        {formatDate(booking.check_out)}
                        {dueOut ? (
                          <div className="small" style={{ color: 'var(--orange)' }}>
                            Due now
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <StatusBadge kind="booking" value={booking.status} />
                      </td>
                      <td className="actions">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openCheckout(booking)}
                        >
                          Review &amp; check out
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---------- Bill + confirmation ---------- */}
      {selected ? (
        <Modal
          wide
          title={'Check out booking #' + selected.id}
          onClose={() => {
            setSelected(null);
            setBill(null);
          }}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSelected(null);
                  setBill(null);
                }}
                disabled={working}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-red"
                onClick={doCheckOut}
                disabled={working || billLoading}
              >
                {working ? (
                  <InlineLoading label="Checking out…" />
                ) : (
                  'Complete check-out'
                )}
              </button>
            </>
          }
        >
          {modalError ? (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{modalError}</Alert>
            </div>
          ) : null}

          <ul className="summary-list" style={{ marginBottom: 18 }}>
            <li>
              <span>Guest</span>
              <span>{guestLabel(directory, selected.guest)}</span>
            </li>
            <li>
              <span>Room</span>
              <span>
                {selectedRoom
                  ? selectedRoom.room_number + ' · ' + selectedRoom.room_type_name
                  : '#' + selected.room}
              </span>
            </li>
            <li>
              <span>Stay</span>
              <span>
                {formatDate(selected.check_in)} → {formatDate(selected.check_out)}
              </span>
            </li>
          </ul>

          <h3>Final bill</h3>

          {billLoading ? (
            <Loading label="Calculating the bill…" />
          ) : bill ? (
            <>
              <ul className="summary-list">
                <li>
                  <span>
                    Room charges ({bill.number_of_nights} ×{' '}
                    {money(bill.nightly_rate)})
                  </span>
                  <span>{money(bill.room_total)}</span>
                </li>
                <li>
                  <span>Food and drink</span>
                  <span>{money(bill.food_total)}</span>
                </li>
                <li>
                  <span>Additional charges</span>
                  <span>{money(bill.additional_total)}</span>
                </li>
                <li>
                  <span className="bold">Total</span>
                  <span>{money(bill.total_amount)}</span>
                </li>
                <li>
                  <span>Payments received</span>
                  <span>− {money(bill.paid_amount)}</span>
                </li>
                <li>
                  <span className="bold">Balance</span>
                  <span>{money(bill.balance)}</span>
                </li>
              </ul>

              {outstanding > 0 ? (
                <div style={{ marginTop: 16 }}>
                  <Alert type="warning" title="Balance still outstanding">
                    {money(outstanding)} has not been paid. Take the payment on the{' '}
                    <Link to="/receptionist/payments">payments screen</Link> first if the
                    guest is settling now — a payment can still be recorded after
                    checkout, but not after the booking leaves the system.
                  </Alert>
                </div>
              ) : (
                <div style={{ marginTop: 16 }}>
                  <Alert type="success">
                    The bill is fully settled. Safe to complete the checkout.
                  </Alert>
                </div>
              )}
            </>
          ) : (
            <p className="text-muted">The bill is unavailable.</p>
          )}

          <div style={{ marginTop: 16 }}>
            <Alert type="info">
              Completing checkout marks the booking <strong>checked out</strong>, sets
              the room to <strong>needs cleaning</strong> and creates a housekeeping
              task automatically.
            </Alert>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
