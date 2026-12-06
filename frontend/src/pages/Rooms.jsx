/* ============================================================
   src/pages/Rooms.jsx
   Public room search and booking.

   GET  /api/rooms/availability/?check_in=&check_out=&num_guests=
   GET  /api/rooms/types/
   POST /api/bookings/            (guests only)
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import Field from '../components/Field';
import Loading, { InlineLoading } from '../components/Loading';
import Modal from '../components/Modal';
import RoomCard from '../components/RoomCard';
import { bookingsApi, roomsApi } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { addDaysISO, money, nightsBetween, todayISO } from '../utils/format';
import {
  collect,
  validCheckIn,
  validCheckOut,
  validGuestCount
} from '../utils/validators';

export default function Rooms() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState({
    check_in: todayISO(),
    check_out: addDaysISO(todayISO(), 1),
    num_guests: '1'
  });

  const [errors, setErrors] = useState({});
  const [roomTypes, setRoomTypes] = useState([]);
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selected, setSelected] = useState(null);
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  /* Room types give us capacity, description and the nightly rate. */
  useEffect(() => {
    let active = true;

    roomsApi.types
      .list()
      .then((data) => {
        if (active) setRoomTypes(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        /* Not fatal: the cards simply show less detail. */
      });

    return () => {
      active = false;
    };
  }, []);

  const typeFor = (room) =>
    roomTypes.find((type) => type.id === room.room_type) || null;

  const nights = nightsBetween(search.check_in, search.check_out);

  function update(event) {
    const { name, value } = event.target;
    setSearch((current) => {
      const next = { ...current, [name]: value };

      /* Keep check-out after check-in automatically. */
      if (name === 'check_in' && next.check_out <= value) {
        next.check_out = addDaysISO(value, 1);
      }

      return next;
    });
    setErrors((current) => ({ ...current, [name]: '' }));
  }

  async function handleSearch(event) {
    event.preventDefault();
    setSearchError('');
    setConfirmed(null);

    const check = collect({
      check_in: validCheckIn(search.check_in),
      check_out: validCheckOut(search.check_in, search.check_out),
      num_guests: validGuestCount(search.num_guests)
    });

    setErrors(check.errors);
    if (!check.isValid) return;

    setSearching(true);
    setResults(null);

    try {
      const data = await roomsApi.availability({
        check_in: search.check_in,
        check_out: search.check_out,
        num_guests: Number(search.num_guests)
      });

      setResults(Array.isArray(data) ? data : []);
    } catch (error) {
      setSearchError(error.message);
    } finally {
      setSearching(false);
    }
  }

  function pickRoom(room) {
    setBookError('');

    /* Visitors must sign in before a booking can be created. */
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/rooms' } });
      return;
    }

    if (user.role !== 'guest') {
      setBookError(
        'Staff accounts cannot book for themselves. Use the walk-in booking screen to book on behalf of a guest.'
      );
      return;
    }

    setSelected(room);
  }

  async function confirmBooking() {
    setBookError('');
    setBooking(true);

    try {
      const created = await bookingsApi.create({
        room: selected.id,
        check_in: search.check_in,
        check_out: search.check_out,
        num_guests: Number(search.num_guests)
      });

      setConfirmed({ ...created, room_number: selected.room_number });
      setSelected(null);

      /* The room is no longer free, so drop it from the results. */
      setResults((current) =>
        current ? current.filter((room) => room.id !== selected.id) : current
      );
    } catch (error) {
      setBookError(error.message);
    } finally {
      setBooking(false);
    }
  }

  const selectedType = selected ? typeFor(selected) : null;
  const selectedRate = selectedType ? Number(selectedType.base_rate) : 0;

  return (
    <div className="container" style={{ padding: '32px 20px 64px' }}>
      <div className="page-head">
        <div>
          <div className="eyebrow">Availability</div>
          <h1>Find a room</h1>
          <p className="sub">
            Pick your dates and party size. Only rooms free for the whole stay are listed.
          </p>
        </div>
      </div>

      {confirmed ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="success" title="Booking confirmed" onClose={() => setConfirmed(null)}>
            Room {confirmed.room_number} is booked for {confirmed.check_in} to{' '}
            {confirmed.check_out}. Current status: <strong>{confirmed.status}</strong>.{' '}
            <Link to={'/guest/bookings/' + confirmed.id}>View this booking</Link> or{' '}
            <Link to="/guest/bookings">see all of your bookings</Link>.
          </Alert>
        </div>
      ) : null}

      {/* ---------- Search form ---------- */}
      <div className="card card-pad" style={{ marginBottom: 24 }}>
        <form onSubmit={handleSearch} noValidate>
          <div className="filters">
            <Field
              label="Check-in"
              name="check_in"
              type="date"
              value={search.check_in}
              onChange={update}
              error={errors.check_in}
              min={todayISO()}
              required
            />
            <Field
              label="Check-out"
              name="check_out"
              type="date"
              value={search.check_out}
              onChange={update}
              error={errors.check_out}
              min={addDaysISO(search.check_in || todayISO(), 1)}
              required
            />
            <Field
              label="Guests"
              name="num_guests"
              type="number"
              value={search.num_guests}
              onChange={update}
              error={errors.num_guests}
              min="1"
              max="20"
              step="1"
              required
            />

            <div className="field" style={{ flex: '0 0 auto' }}>
              <span className="field-label" aria-hidden="true">
                &nbsp;
              </span>
              <button type="submit" className="btn btn-gold" disabled={searching}>
                {searching ? <InlineLoading label="Searching…" /> : 'Search rooms'}
              </button>
            </div>
          </div>

          {nights > 0 ? (
            <p className="small text-muted" style={{ margin: '12px 0 0' }}>
              {nights} night{nights === 1 ? '' : 's'} selected.
            </p>
          ) : null}
        </form>
      </div>

      {bookError ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setBookError('')}>
            {bookError}
          </Alert>
        </div>
      ) : null}

      {searchError ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setSearchError('')}>
            {searchError}
          </Alert>
        </div>
      ) : null}

      {/* ---------- Results ---------- */}
      {searching ? (
        <Loading label="Checking availability…" />
      ) : results === null ? (
        <div className="card">
          <EmptyState
            mark="⌕"
            title="Choose your dates to begin"
            message="Availability is read live from the hotel database, so what you see here is what is actually free."
          />
        </div>
      ) : results.length === 0 ? (
        <div className="card">
          <EmptyState
            mark="○"
            title="No rooms available for those dates"
            message="Every room is either booked for part of that period, too small for your party, or out of service for cleaning or maintenance. Try different dates or fewer guests."
          />
        </div>
      ) : (
        <>
          <p className="text-muted small">
            {results.length} room{results.length === 1 ? '' : 's'} available.
          </p>

          <div className="grid grid-cards">
            {results.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                roomType={typeFor(room)}
                nights={nights}
                actionLabel={isAuthenticated ? 'Book this room' : 'Log in to book'}
                onAction={pickRoom}
              />
            ))}
          </div>
        </>
      )}

      {/* ---------- Confirmation dialog ---------- */}
      {selected ? (
        <Modal
          title="Confirm your booking"
          onClose={() => setSelected(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSelected(null)}
                disabled={booking}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-gold"
                onClick={confirmBooking}
                disabled={booking}
              >
                {booking ? <InlineLoading label="Submitting…" /> : 'Confirm booking'}
              </button>
            </>
          }
        >
          <ul className="summary-list">
            <li>
              <span>Room</span>
              <span>
                {selected.room_number} ·{' '}
                {selected.room_type_name || (selectedType ? selectedType.name : '')}
              </span>
            </li>
            <li>
              <span>Floor</span>
              <span>{selected.floor}</span>
            </li>
            <li>
              <span>Check-in</span>
              <span>{search.check_in}</span>
            </li>
            <li>
              <span>Check-out</span>
              <span>{search.check_out}</span>
            </li>
            <li>
              <span>Guests</span>
              <span>{search.num_guests}</span>
            </li>
            <li>
              <span>Nightly rate</span>
              <span>{money(selectedRate)}</span>
            </li>
            <li>
              <span>
                Room charge ({nights} night{nights === 1 ? '' : 's'})
              </span>
              <span>{money(selectedRate * nights)}</span>
            </li>
          </ul>

          <div style={{ marginTop: 16 }}>
            <Alert type="info">
              The booking is created as <strong>pending</strong>. Reception confirms it
              at the desk when you arrive on your check-in date. Food and drink orders
              open once you are checked in.
            </Alert>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
