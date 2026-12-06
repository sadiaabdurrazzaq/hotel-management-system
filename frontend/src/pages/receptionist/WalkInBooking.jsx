/* ============================================================
   src/pages/receptionist/WalkInBooking.jsx
   Create a booking at the desk on behalf of an existing guest.

   GET  /api/rooms/availability/   — rooms free for those dates
   POST /api/bookings/             — { guest, room, check_in, check_out, num_guests }

   The backend requires staff to name the guest account, so the
   guest must already be registered.
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../components/Alert';
import EmptyState from '../../components/EmptyState';
import Field from '../../components/Field';
import Loading, { InlineLoading } from '../../components/Loading';
import { bookingsApi, roomsApi } from '../../api/api';
import { addDaysISO, money, nightsBetween, todayISO } from '../../utils/format';
import { guestOptions, loadDirectory } from '../../utils/directory';
import {
  collect,
  required,
  validCheckIn,
  validCheckOut,
  validGuestCount,
  validPositiveInt
} from '../../utils/validators';

export default function WalkInBooking() {
  const [form, setForm] = useState({
    guest: '',
    check_in: todayISO(),
    check_out: addDaysISO(todayISO(), 1),
    num_guests: '1'
  });

  const [errors, setErrors] = useState({});
  const [directory, setDirectory] = useState({ map: {}, users: [], available: false });
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [available, setAvailable] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [created, setCreated] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const [directoryData, typeData] = await Promise.all([
        loadDirectory(),
        roomsApi.types.list().catch(() => [])
      ]);

      if (!active) return;

      setDirectory(directoryData);
      setTypes(Array.isArray(typeData) ? typeData : []);
      setLoading(false);
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  const nights = nightsBetween(form.check_in, form.check_out);
  const typeFor = (room) => types.find((type) => type.id === room.room_type) || null;
  const options = guestOptions(directory);

  function update(event) {
    const { name, value } = event.target;

    setForm((current) => {
      const next = { ...current, [name]: value };
      if (name === 'check_in' && next.check_out <= value) {
        next.check_out = addDaysISO(value, 1);
      }
      return next;
    });

    setErrors((current) => ({ ...current, [name]: '' }));

    /* Changing the stay invalidates the room list. */
    if (['check_in', 'check_out', 'num_guests'].includes(name)) {
      setAvailable(null);
      setSelectedRoom(null);
    }
  }

  async function findRooms(event) {
    event.preventDefault();
    setSearchError('');
    setApiError('');
    setCreated(null);

    const check = collect({
      check_in: validCheckIn(form.check_in),
      check_out: validCheckOut(form.check_in, form.check_out),
      num_guests: validGuestCount(form.num_guests)
    });

    setErrors((current) => ({ ...current, ...check.errors }));
    if (!check.isValid) return;

    setSearching(true);
    setAvailable(null);
    setSelectedRoom(null);

    try {
      const data = await roomsApi.availability({
        check_in: form.check_in,
        check_out: form.check_out,
        num_guests: Number(form.num_guests)
      });

      setAvailable(Array.isArray(data) ? data : []);
    } catch (error) {
      setSearchError(error.message);
    } finally {
      setSearching(false);
    }
  }

  async function submitBooking() {
    setApiError('');

    const guestCheck = directory.available
      ? required(form.guest, 'Guest account')
      : validPositiveInt(form.guest, 'Guest account ID');

    const check = collect({
      guest: guestCheck,
      room: selectedRoom ? '' : 'Select a room for this booking.'
    });

    setErrors((current) => ({ ...current, ...check.errors }));
    if (!check.isValid) return;

    setSubmitting(true);

    try {
      const booking = await bookingsApi.create({
        guest: Number(form.guest),
        room: selectedRoom.id,
        check_in: form.check_in,
        check_out: form.check_out,
        num_guests: Number(form.num_guests)
      });

      setCreated({ ...booking, room_number: selectedRoom.room_number });
      setAvailable((current) =>
        current ? current.filter((room) => room.id !== selectedRoom.id) : current
      );
      setSelectedRoom(null);
    } catch (error) {
      if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
        setErrors((current) => ({ ...current, ...error.fieldErrors }));
      }
      setApiError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading label="Preparing the booking form…" />;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Front desk</div>
          <h1>Walk-in booking</h1>
          <p className="sub">
            Book a room for a guest who already holds an account with the hotel.
          </p>
        </div>

        <Link to="/receptionist/bookings" className="btn btn-outline">
          All bookings
        </Link>
      </div>

      {created ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="success" title="Booking created" onClose={() => setCreated(null)}>
            Booking #{created.id} for room {created.room_number}, {created.check_in} to{' '}
            {created.check_out}. Status: <strong>{created.status}</strong>. If the guest
            is arriving today, check them in from the{' '}
            <Link to="/receptionist/check-in">check-in desk</Link>.
          </Alert>
        </div>
      ) : null}

      {apiError ? (
        <div style={{ marginBottom: 20 }}>
          <Alert type="error" onClose={() => setApiError('')}>
            {apiError}
          </Alert>
        </div>
      ) : null}

      <div className="grid grid-2">
        {/* ---------- Step 1: the stay ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>1 · Guest and dates</h2>
          </div>

          <div className="card-body">
            <form onSubmit={findRooms} noValidate className="stack">
              {directory.available ? (
                <Field
                  label="Guest account"
                  name="guest"
                  value={form.guest}
                  onChange={update}
                  error={errors.guest}
                  required
                  options={[{ value: '', label: 'Select a registered guest…' }].concat(
                    options
                  )}
                />
              ) : (
                <Field
                  label="Guest account ID"
                  name="guest"
                  type="number"
                  min="1"
                  step="1"
                  value={form.guest}
                  onChange={update}
                  error={errors.guest}
                  hint="The backend only lets administrators list accounts, so enter the guest's numeric account ID. The guest can read it from their profile page."
                  required
                />
              )}

              <div className="form-grid">
                <Field
                  label="Check-in"
                  name="check_in"
                  type="date"
                  value={form.check_in}
                  onChange={update}
                  error={errors.check_in}
                  min={todayISO()}
                  required
                />
                <Field
                  label="Check-out"
                  name="check_out"
                  type="date"
                  value={form.check_out}
                  onChange={update}
                  error={errors.check_out}
                  min={addDaysISO(form.check_in || todayISO(), 1)}
                  required
                />
              </div>

              <Field
                label="Number of guests"
                name="num_guests"
                type="number"
                min="1"
                max="20"
                step="1"
                value={form.num_guests}
                onChange={update}
                error={errors.num_guests}
                required
              />

              <button type="submit" className="btn btn-block" disabled={searching}>
                {searching ? (
                  <InlineLoading label="Checking availability…" />
                ) : (
                  'Find available rooms'
                )}
              </button>
            </form>

            {nights > 0 ? (
              <p className="small text-muted" style={{ margin: '14px 0 0' }}>
                {nights} night{nights === 1 ? '' : 's'}.
              </p>
            ) : null}
          </div>
        </div>

        {/* ---------- Step 2: the room ---------- */}
        <div className="card">
          <div className="card-head">
            <h2>2 · Room</h2>
            {selectedRoom ? (
              <span className="badge badge-green">
                Room {selectedRoom.room_number} selected
              </span>
            ) : null}
          </div>

          <div className="card-body">
            {searchError ? (
              <div style={{ marginBottom: 16 }}>
                <Alert type="error" onClose={() => setSearchError('')}>
                  {searchError}
                </Alert>
              </div>
            ) : null}

            {errors.room ? (
              <div style={{ marginBottom: 16 }}>
                <Alert type="error">{errors.room}</Alert>
              </div>
            ) : null}

            {searching ? (
              <Loading label="Checking availability…" />
            ) : available === null ? (
              <EmptyState
                mark="⌕"
                title="Choose the dates first"
                message="Only rooms that are genuinely free for the whole stay will be offered."
              />
            ) : available.length === 0 ? (
              <EmptyState
                mark="○"
                title="No rooms free for those dates"
                message="Everything is booked, too small for the party, or out of service. Try different dates."
              />
            ) : (
              <>
                <p className="small text-muted">
                  {available.length} room{available.length === 1 ? '' : 's'} available.
                  Pick one, then confirm below.
                </p>

                <div className="stack-sm">
                  {available.map((room) => {
                    const type = typeFor(room);
                    const isSelected = selectedRoom && selectedRoom.id === room.id;

                    return (
                      <button
                        type="button"
                        key={room.id}
                        onClick={() => {
                          setSelectedRoom(room);
                          setErrors((current) => ({ ...current, room: '' }));
                        }}
                        className={
                          isSelected
                            ? 'room-tile s-available selected-outline'
                            : 'room-tile s-available'
                        }
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          cursor: 'pointer',
                          font: 'inherit'
                        }}
                      >
                        <div className="row-between">
                          <div>
                            <div className="rt-num">Room {room.room_number}</div>
                            <div className="rt-type">
                              {room.room_type_name} · Floor {room.floor}
                              {type ? ' · sleeps ' + type.capacity : ''}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="bold">
                              {type ? money(type.base_rate) : ''}
                            </div>
                            <div className="small text-muted">per night</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <hr className="divider" />

                {selectedRoom ? (
                  <ul className="summary-list" style={{ marginBottom: 16 }}>
                    <li>
                      <span>Room</span>
                      <span>
                        {selectedRoom.room_number} · {selectedRoom.room_type_name}
                      </span>
                    </li>
                    <li>
                      <span>Stay</span>
                      <span>
                        {form.check_in} → {form.check_out}
                      </span>
                    </li>
                    <li>
                      <span>Room charge</span>
                      <span>
                        {money(
                          (typeFor(selectedRoom)
                            ? Number(typeFor(selectedRoom).base_rate)
                            : 0) * nights
                        )}
                      </span>
                    </li>
                  </ul>
                ) : null}

                <button
                  type="button"
                  className="btn btn-gold btn-block"
                  onClick={submitBooking}
                  disabled={submitting || !selectedRoom}
                >
                  {submitting ? (
                    <InlineLoading label="Creating booking…" />
                  ) : (
                    'Create booking'
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <Alert type="info">
          The new booking is created as <strong>pending</strong>. The backend only
          permits check-in on the booking's own check-in date.
        </Alert>
      </div>
    </>
  );
}
