/* ============================================================
   src/pages/guest/GuestBill.jsx
   The full bill for one booking.

   GET /api/payments/bill/<booking_id>/
       -> room_total, food_total, additional_total, total_amount,
          paid_amount, balance, plus itemised food and charges
   GET /api/payments/     -> the individual payments on record
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import Loading from '../../components/Loading';
import { paymentsApi } from '../../api/api';
import {
  PAYMENT_METHOD_LABELS,
  formatDate,
  formatDateTime,
  money
} from '../../utils/format';

export default function GuestBill() {
  const { id } = useParams();

  const [bill, setBill] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const billData = await paymentsApi.bill(id);
        if (!active) return;
        setBill(billData);

        /* Payment rows are a nice extra; a failure here is not fatal. */
        try {
          const paymentData = await paymentsApi.list();
          if (!active) return;
          setPayments(
            (Array.isArray(paymentData) ? paymentData : []).filter(
              (payment) => String(payment.booking) === String(id)
            )
          );
        } catch {
          setPayments([]);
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
  }, [id]);

  if (loading) return <Loading label="Preparing your bill…" />;

  if (error || !bill) {
    return (
      <>
        <div className="page-head">
          <h1>Bill for booking #{id}</h1>
        </div>
        <Alert type="error">
          {error || 'This bill could not be loaded. You can only view your own bills.'}
        </Alert>
        <div style={{ marginTop: 16 }}>
          <Link to="/guest/bookings" className="btn btn-outline">
            Back to my bookings
          </Link>
        </div>
      </>
    );
  }

  const foodOrders = Array.isArray(bill.food_orders) ? bill.food_orders : [];
  const charges = Array.isArray(bill.additional_charges) ? bill.additional_charges : [];
  const settled = Number(bill.balance) <= 0;

  return (
    <>
      <div className="page-head no-print">
        <div>
          <div className="eyebrow">Invoice</div>
          <h1>Bill for booking #{bill.booking_id}</h1>
          <p className="sub">
            Room {bill.room_number} · {formatDate(bill.check_in)} →{' '}
            {formatDate(bill.check_out)}
          </p>
        </div>

        <div className="row">
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>
            Print
          </button>
          <Link to={'/guest/bookings/' + bill.booking_id} className="btn btn-outline">
            Booking details
          </Link>
        </div>
      </div>

      <div className="card bill">
        <div className="bill-head">
          <div>
            <div className="bh-title">Grand Meridian Hotel</div>
            <div className="small" style={{ color: '#c9d6e6' }}>
              Statement of account
            </div>
          </div>
          <div className="text-right small" style={{ color: '#c9d6e6' }}>
            <div>Booking #{bill.booking_id}</div>
            <div>Room {bill.room_number}</div>
            <div>
              {bill.number_of_nights} night{bill.number_of_nights === 1 ? '' : 's'}
            </div>
          </div>
        </div>

        <table className="bill-lines">
          <thead>
            <tr>
              <th>Description</th>
              <th className="num">Qty</th>
              <th className="num">Unit</th>
              <th className="num">Amount</th>
            </tr>
          </thead>

          <tbody>
            {/* ---- Accommodation ---- */}
            <tr className="group-row">
              <td colSpan="4">Accommodation</td>
            </tr>
            <tr>
              <td>
                Room {bill.room_number}
                <div className="small text-muted">
                  Rate held from the time of booking
                </div>
              </td>
              <td className="num">{bill.number_of_nights}</td>
              <td className="num">{money(bill.nightly_rate)}</td>
              <td className="num">{money(bill.room_total)}</td>
            </tr>

            {/* ---- Food and drink ---- */}
            <tr className="group-row">
              <td colSpan="4">Food &amp; drink</td>
            </tr>
            {foodOrders.length === 0 ? (
              <tr>
                <td colSpan="3" className="text-muted">
                  No room-service orders
                </td>
                <td className="num">{money(0)}</td>
              </tr>
            ) : (
              <>
                {foodOrders.map((order, index) => (
                  <tr key={'food-' + index}>
                    <td>{order.item}</td>
                    <td className="num">{order.quantity}</td>
                    <td className="num">{money(order.unit_price)}</td>
                    <td className="num">{money(order.subtotal)}</td>
                  </tr>
                ))}
                <tr className="sub-row">
                  <td colSpan="3">Food subtotal</td>
                  <td className="num">{money(bill.food_total)}</td>
                </tr>
              </>
            )}

            {/* ---- Extra charges ---- */}
            <tr className="group-row">
              <td colSpan="4">Additional charges</td>
            </tr>
            {charges.length === 0 ? (
              <tr>
                <td colSpan="3" className="text-muted">
                  No additional charges
                </td>
                <td className="num">{money(0)}</td>
              </tr>
            ) : (
              <>
                {charges.map((charge, index) => (
                  <tr key={'charge-' + index}>
                    <td>{charge.description}</td>
                    <td className="num">1</td>
                    <td className="num">{money(charge.amount)}</td>
                    <td className="num">{money(charge.amount)}</td>
                  </tr>
                ))}
                <tr className="sub-row">
                  <td colSpan="3">Charges subtotal</td>
                  <td className="num">{money(bill.additional_total)}</td>
                </tr>
              </>
            )}
          </tbody>
        </table>

        <div className="bill-total">
          <span>Total amount</span>
          <span className="mono">{money(bill.total_amount)}</span>
        </div>

        <div className="bill-total">
          <span>Payments received</span>
          <span className="mono">− {money(bill.paid_amount)}</span>
        </div>

        <div className="bill-balance">
          <div>
            <div className="bold">{settled ? 'Fully settled' : 'Balance due'}</div>
            <div className="small text-muted">
              {settled
                ? 'Nothing further is owed on this booking.'
                : 'Payable at the front desk by cash, card or bank transfer.'}
            </div>
          </div>
          <div className="bb-value">{money(bill.balance)}</div>
        </div>
      </div>

      {/* ---- Payments on record ---- */}
      <div className="card" style={{ marginTop: 20, maxWidth: 720 }}>
        <div className="card-head">
          <h2>Payments on record</h2>
          <span className="badge badge-navy">{payments.length}</span>
        </div>

        {payments.length === 0 ? (
          <div className="card-body text-muted">
            No payments have been recorded against this booking yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 420 }}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th className="num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="nowrap">{formatDateTime(payment.paid_at)}</td>
                    <td>{PAYMENT_METHOD_LABELS[payment.method] || payment.method}</td>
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="no-print" style={{ marginTop: 20 }}>
        <Link to="/guest/bookings" className="btn btn-outline">
          Back to my bookings
        </Link>
      </div>
    </>
  );
}
