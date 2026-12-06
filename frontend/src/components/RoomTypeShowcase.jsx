/* ============================================================
   src/components/RoomTypeShowcase.jsx

   The room types the hotel offers, with a picture of each.
   Used on the public home page.

   GET /api/rooms/types/   (open to anyone)
   GET /api/rooms/         (open to anyone — used only to count
                            how many rooms exist of each type)
   ============================================================ */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RoomImage from './RoomImage';
import Loading from './Loading';
import Alert from './Alert';
import { roomsApi } from '../api/api';
import { money } from '../utils/format';

export default function RoomTypeShowcase() {
  const [types, setTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const typeData = await roomsApi.types.list();
        if (!active) return;
        setTypes(Array.isArray(typeData) ? typeData : []);

        /* Room counts are a nice extra; losing them is not an error. */
        try {
          const roomData = await roomsApi.list();
          if (active) setRooms(Array.isArray(roomData) ? roomData : []);
        } catch {
          if (active) setRooms([]);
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

  if (loading) return <Loading label="Loading our rooms…" />;

  if (error) return <Alert type="error">{error}</Alert>;

  if (types.length === 0) {
    return (
      <Alert type="info">
        No room types have been published yet. Check back shortly.
      </Alert>
    );
  }

  const countFor = (typeId) =>
    rooms.filter((room) => room.room_type === typeId).length;

  return (
    <div className="grid grid-3">
      {types.map((type) => {
        const count = countFor(type.id);

        return (
          <article className="roomtype" key={type.id}>
            <RoomImage typeName={type.name} />

            <div className="roomtype-body">
              <div className="row-between" style={{ gap: 8 }}>
                <h3 className="mb-0">{type.name}</h3>
                <span className="badge badge-navy">Sleeps {type.capacity}</span>
              </div>

              <p className="roomtype-desc">
                {type.description || 'A comfortable room at the Grand Meridian.'}
              </p>

              <div className="roomtype-foot">
                <div>
                  <div className="roomtype-rate">{money(type.base_rate)}</div>
                  <div className="small text-muted">
                    per night
                    {count > 0
                      ? ' · ' + count + ' room' + (count === 1 ? '' : 's')
                      : ''}
                  </div>
                </div>

                <Link to="/rooms" className="btn btn-sm">
                  Check dates
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
