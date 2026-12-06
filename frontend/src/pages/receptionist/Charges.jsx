/* ============================================================
   src/pages/receptionist/Charges.jsx
   Add an extra charge to a booking.

   GET  /api/bookings/
   GET  /api/payments/bill/<booking_id>/
   POST /api/payments/charges/   { booking, description, amount }

   The backend only accepts charges on a checked-in or checked-out
   booking, so only those appear in the picker.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { bookingsApi, paymentsApi, roomsApi } from '../../api/api';
import { formatDate, money } from '../../utils/format';
import { guestLabel, loadDirectory } from '../../utils/directory';
import { collect, required, validAmount } from '../../utils/validators';

const QUICK = [
  { description: 'Laundry service', amount: '800' },
  { description: 'Minibar', amount: '1200' },
  { description: 'Airport transfer', amount: '2500' },
  { description: 'Late check-out', amount: '1500' },
  { description: 'Room damage', amount: '' }
];

export default function Charges() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [directory, setDirectory] = useState({ map: {}, users: [], available: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({ booking: '', description: '', amount: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [bill, setBill] = useState(null);
  const [billLoading, setBillLoading] = useState(false);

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

  /* Only bookings the backend will accept a charge for. */
  const chargeable = useMemo(
    () =>
      bookings.filter((booking) =>
        ['checked_in', 'checked_out'].includes(booking.status)
      ),
    [bookings]
  );

  const selectedBooking = chargeable.find(
    (booking) => String(booking.id) === String(form.booking)
  );

  /* Reload the bill whenever the chosen booking changes. */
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
  }, [form.booking, success]);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const check = collect({
      booking: required(form.booking, 'Booking'),
      description: required(form.description, 'Description'),
      amount: validAmount(form.amount, 'Charge amount')
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSubmitting(true);

    try {
      await paymentsApi.addCharge({
        booking: Number(form.booking),
        description: form.description.trim(),
        amount: Number(form.amount)
      });

      setSuccess(
        money(Number(form.amount)) +
          ' charged to booking #' +
          form.booking +
          ' for "' +
          form.description.trim() +
          '". It now appears on the guest’s bill.'
      );

      setForm((current) => ({ ...current, description: '', amount: '' }));
    } catch (submitError) {
      if (submitError.fieldErrors && Object.keys(submitError.fieldErrors).length > 0) {
        setErrors(submitError.fieldErrors);
      }
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading label="Loading bookings…" />;

  const bookingOptions = [{ value: '', label: 'Select a booking…' }].concat(
    chargeable.map((booking) => {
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

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Additional charges</h1>
          <p className="sub">
            Charges post straight onto the booking's bill. Only checked-in and
            checked-out bookings can be charged.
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

      {chargeable.length === 0 ? (
        <div className="card">
          <EmptyState
            mark="≡"
            title="No chargeable bookings"
            message="A charge can only be added once a guest has checked in. Check someone in first."
          />
        </div>
      ) : (
        <div className="grid grid-2">
          {/* ---------- Form ---------- */}
          <div className="card">
            <div className="card-head">
              <h2>Add a charge</h2>
            </div>

            <div className="card-body">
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
                  label="Description"
                  name="description"
                  value={form.description}
                  onChange={update}
                  error={errors.description}
                  placeholder="Laundry service"
                  maxLength={200}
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
                  hint="Must be greater than zero."
                  placeholder="0.00"
                  required
                />

                <div>
                  <span className="field-label">Common charges</span>
                  <div className="row">
                    {QUICK.map((item) => (
                      <button
                        type="button"
                        key={item.description}
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setForm((current) => ({
                            ...current,
                            description: item.description,
                            amount: item.amount || current.amount
                          }));
                          setErrors({});
                        }}
                      >
                        {item.description}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn-block" disabled={submitting}>
                  {submitting ? <InlineLoading label="Posting…" /> : 'Add charge'}
                </button>
              </form>
            </div>
          </div>

          {/* ---------- Live bill ---------- */}
          <div className="card">
            <div className="card-head">
              <h2>Bill preview</h2>
              {selectedBooking ? (
                <StatusBadge kind="booking" value={selectedBooking.status} />
              ) : null}
            </div>

            <div className="card-body">
              {!form.booking ? (
                <EmptyState
                  mark="≡"
                  title="Pick a booking"
                  message="The running bill for the selected booking shows here, so you can see the charge land."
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
                      <span>Room charges</span>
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
                    <li>
                      <span className="bold">Balance</span>
                      <span>{money(bill.balance)}</span>
                    </li>
                  </ul>

                  {Array.isArray(bill.additional_charges) &&
                  bill.additional_charges.length > 0 ? (
                    <>
                      <hr className="divider" />
                      <h3 style={{ fontSize: '0.92rem' }}>Charges already posted</h3>
                      <ul className="summary-list">
                        {bill.additional_charges.map((charge, index) => (
                          <li key={index}>
                            <span>{charge.description}</span>
                            <span>{money(charge.amount)}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
