/* ============================================================
   src/pages/receptionist/Payments.jsx
   Record a payment against a booking and review what has been
   taken already. Payments are simulated — no gateway involved.

   GET  /api/bookings/
   GET  /api/payments/
   GET  /api/payments/bill/<booking_id>/
   POST /api/payments/   { booking, amount, method }

   The backend refuses a payment unless the booking is checked in
   or checked out, the amount is positive, and it does not exceed
   the outstanding balance.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, paymentsApi, roomsApi } from '../../api/api';
import {
  PAYMENT_METHOD_LABELS,
  formatDate,
  formatDateTime,
  money
} from '../../utils/format';
import { guestLabel, loadDirectory } from '../../utils/directory';
import { collect, required, validAmount } from '../../utils/validators';

const METHOD_OPTIONS = Object.keys(PAYMENT_METHOD_LABELS).map((key) => ({
  value: key,
  label: PAYMENT_METHOD_LABELS[key]
}));

export default function Payments() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [payments, setPayments] = useState([]);
  const [directory, setDirectory] = useState({ map: {}, users: [], available: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({ booking: '', amount: '', method: 'cash' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [bill, setBill] = useState(null);
  const [billLoading, setBillLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  async function load() {
    setLoading(true);
    setError('');

    try {
      const [bookingData, roomData, paymentData, directoryData] = await Promise.all([
        bookingsApi.list(),
        roomsApi.list(),
        paymentsApi.list(),
        loadDirectory()
      ]);

      setBookings(Array.isArray(bookingData) ? bookingData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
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

  const payable = useMemo(
    () =>
      bookings.filter((booking) =>
        ['checked_in', 'checked_out'].includes(booking.status)
      ),
    [bookings]
  );

  const selectedBooking = payable.find(
    (booking) => String(booking.id) === String(form.booking)
  );

  /* Keep the bill in step with the chosen booking. */
  useEffect(() => {
    if (!form.booking) {
      setBill(null);
      return undefined;
    }

    let active = true;
    setBillLoading(true);

    paymentsApi
      .bill(form.booking)
      .then((data) => {
        if (active) setBill(data);
      })
      .catch(() => {
        if (active) setBill(null);
      })
      .finally(() => {
        if (active) setBillLoading(false);
      });

    return () => {
      active = false;
    };
  }, [form.booking, reloadKey]);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const balance = bill ? Number(bill.balance) : undefined;

    const check = collect({
      booking: required(form.booking, 'Booking'),
      amount: validAmount(form.amount, 'Payment amount', balance),
      method: required(form.method, 'Payment method')
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSubmitting(true);

    try {
      await paymentsApi.create({
        booking: Number(form.booking),
        amount: Number(form.amount),
        method: form.method
      });

      setSuccess(
        money(Number(form.amount)) +
          ' recorded as a ' +
          PAYMENT_METHOD_LABELS[form.method].toLowerCase() +
          ' payment on booking #' +
          form.booking +
          '.'
      );

      setForm((current) => ({ ...current, amount: '' }));

      /* Refresh the bill and the payment ledger. */
      setReloadKey((value) => value + 1);
      const paymentData = await paymentsApi.list().catch(() => null);
      if (Array.isArray(paymentData)) setPayments(paymentData);
    } catch (submitError) {
      if (submitError.fieldErrors && Object.keys(submitError.fieldErrors).length > 0) {
        setErrors(submitError.fieldErrors);
      }
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading label="Loading payments…" />;

  const bookingOptions = [{ value: '', label: 'Select a booking…' }].concat(
    payable.map((booking) => {
      const room = roomFor(booking.room);
      return {
        value: booking.id,
        label:
          '#' +
          booking.id +
          ' · Room ' +
          (room ? room.room_number : booking.room) +
          ' · ' +
          guestLabel(directory, booking.guest)
      };
    })
  );

  const balance = bill ? Number(bill.balance) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Payments</h1>
          <p className="sub">
            Record cash, card and bank-transfer payments. Payments are simulated; no
            real payment gateway is involved.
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

      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {/* ---------- Take a payment ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>Record a payment</h2>
          </div>

          <div className="card-body">
            {payable.length === 0 ? (
              <EmptyState
                mark="▤"
                title="No bookings can take a payment"
                message="Payments are only accepted on checked-in or checked-out bookings."
              />
            ) : (
              <form onSubmit={handleSubmit} noValidate className="stack">
                <Field
                  label="Booking"
                  name="booking"
                  value={form.booking}
                  onChange={update}
                  error={errors.booking}
                  options={bookingOptions}
                  required
                />

                <Field
                  label="Amount"
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={update}
                  error={errors.amount}
                  hint={
                    bill
                      ? 'Outstanding balance: ' + money(bill.balance)
                      : 'Choose a booking to see its balance.'
                  }
                  placeholder="0.00"
                  required
                />

                <Field
                  label="Payment method"
                  name="method"
                  value={form.method}
                  onChange={update}
                  error={errors.method}
                  options={METHOD_OPTIONS}
                  required
                />

                {bill && balance > 0 ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setForm((current) => ({
                        ...current,
                        amount: String(bill.balance)
                      }));
                      setErrors((current) => ({ ...current, amount: '' }));
                    }}
                  >
                    Pay the full balance ({money(bill.balance)})
                  </button>
                ) : null}

                <button
                  type="submit"
                  className="btn btn-block"
                  disabled={submitting || !form.booking || balance <= 0}
                >
                  {submitting ? (
                    <InlineLoading label="Recording…" />
                  ) : (
                    'Record payment'
                  )}
                </button>

                {bill && balance <= 0 ? (
                  <Alert type="success">
                    This booking is fully settled, so no further payment can be taken.
                  </Alert>
                ) : null}
              </form>
            )}
          </div>
        </div>

        {/* ---------- Bill for the chosen booking ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>Bill</h2>
            {selectedBooking ? (
              <StatusBadge kind="booking" value={selectedBooking.status} />
            ) : null}
          </div>

          <div className="card-body">
            {!form.booking ? (
              <EmptyState
                mark="≡"
                title="No booking selected"
                message="Pick a booking to see its charges, what has been paid and what is still owed."
              />
            ) : billLoading ? (
              <Loading label="Loading bill…" />
            ) : !bill ? (
              <Alert type="error">That bill could not be loaded.</Alert>
            ) : (
              <>
                <ul className="summary-list">
                  <li>
                    <span>Room {bill.room_number}</span>
                    <span>
                      {formatDate(bill.check_in)} → {formatDate(bill.check_out)}
                    </span>
                  </li>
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
                    <span>Paid</span>
                    <span>{money(bill.paid_amount)}</span>
                  </li>
                </ul>

                <div className="bill-balance" style={{ marginTop: 14, borderRadius: 10 }}>
                  <div>
                    <div className="bold">
                      {balance > 0 ? 'Balance due' : 'Fully settled'}
                    </div>
                    <div className="small text-muted">
                      Payment cannot exceed this amount.
                    </div>
                  </div>
                  <div className="bb-value">{money(bill.balance)}</div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ---------- Ledger ---------- */}
      <div className="card">
        <div className="card-head">
          <h2>Payment history</h2>
          <span className="badge badge-navy">{payments.length}</span>
        </div>

        {payments.length === 0 ? (
          <EmptyState
            mark="▤"
            title="No payments recorded yet"
            message="Every payment taken at the desk is listed here, newest first."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Booking</th>
                  <th>Room</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th className="num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const booking = bookings.find((item) => item.id === payment.booking);
                  const room = booking ? roomFor(booking.room) : null;

                  return (
                    <tr key={payment.id}>
                      <td className="nowrap">{formatDateTime(payment.paid_at)}</td>
                      <td>#{payment.booking}</td>
                      <td>{room ? room.room_number : '—'}</td>
                      <td>
                        {PAYMENT_METHOD_LABELS[payment.method] || payment.method}
                      </td>
                      <td>
                        <span
                          className={
                            payment.status === 'completed'
                              ? 'badge badge-green'
                              : 'badge badge-orange'
                          }
                        >
                          {payment.status}
                        </span>
                      </td>
                      <td className="num bold">{money(payment.amount)}</td>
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
