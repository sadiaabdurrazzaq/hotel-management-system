/* ============================================================
   src/components/RoomCard.jsx
   Room presented as a card. Used on the public room search and
   anywhere a room needs to be picked.
   ============================================================ */

import RoomImage from './RoomImage';
import StatusBadge from './StatusBadge';
import { money } from '../utils/format';

export default function RoomCard({
  room,
  roomType,
  nights,
  selected = false,
  showStatus = false,
  actionLabel,
  onAction,
  disabled = false
}) {
  const capacity = roomType ? roomType.capacity : null;
  const rate = Number(room.nightly_rate || (roomType ? roomType.base_rate : 0));
  const stayTotal = nights && nights > 0 ? rate * nights : null;

  return (
    <article className={selected ? 'room-card selected-outline' : 'room-card'}>
      <RoomImage
        typeName={room.room_type_name || (roomType ? roomType.name : '')}
        alt={
          (room.room_type_name || (roomType ? roomType.name : 'Hotel')) +
          ' room ' +
          room.room_number
        }
      />

      <div className="room-top">
        <div>
          <div className="room-number">Room {room.room_number}</div>
          <div className="room-type">
            {room.room_type_name || (roomType ? roomType.name : 'Room')}
          </div>
        </div>
        {showStatus ? <StatusBadge kind="room" value={room.status} /> : null}
      </div>

      <div className="room-body">
        <div className="room-meta">
          <span>
            Floor <strong>{room.floor}</strong>
          </span>
          {capacity ? (
            <span>
              Sleeps <strong>{capacity}</strong>
            </span>
          ) : null}
        </div>

        {roomType && roomType.description ? (
          <p className="small text-muted" style={{ margin: '10px 0 0' }}>
            {roomType.description}
          </p>
        ) : null}

        <div className="room-rate">
          {money(rate)} <small>/ night</small>
        </div>

        {stayTotal !== null ? (
          <div className="small text-muted">
            {nights} night{nights === 1 ? '' : 's'} · {money(stayTotal)} total
          </div>
        ) : null}
      </div>

      {actionLabel ? (
        <div className="room-foot">
          <button
            type="button"
            className={selected ? 'btn btn-gold btn-block' : 'btn btn-block'}
            onClick={() => onAction(room)}
            disabled={disabled}
          >
            {selected ? 'Selected' : actionLabel}
          </button>
        </div>
      ) : null}
    </article>
  );
}
