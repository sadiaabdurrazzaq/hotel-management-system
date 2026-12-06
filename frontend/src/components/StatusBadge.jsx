/* src/components/StatusBadge.jsx — coloured status pill */

import {
  BOOKING_STATUS_LABELS,
  ROOM_STATUS_LABELS,
  bookingStatusTone,
  roomStatusTone
} from '../utils/format';

export default function StatusBadge({ kind = 'room', value }) {
  if (!value) return <span className="badge badge-grey">Unknown</span>;

  const label =
    kind === 'booking'
      ? BOOKING_STATUS_LABELS[value] || value
      : ROOM_STATUS_LABELS[value] || value;

  const tone =
    kind === 'booking' ? bookingStatusTone(value) : roomStatusTone(value);

  return <span className={'badge badge-' + tone}>{label}</span>;
}

/* Housekeeping tasks only have pending / completed. */
export function TaskBadge({ value }) {
  const tone = value === 'completed' ? 'green' : 'orange';
  const label = value === 'completed' ? 'Completed' : 'Pending';
  return <span className={'badge badge-' + tone}>{label}</span>;
}
