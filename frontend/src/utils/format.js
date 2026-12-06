/* ============================================================
   src/utils/format.js
   Small display helpers shared by every page.
   ============================================================ */

/* Money. The seeded data uses Pakistani Rupees. */
export function money(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return '—';
  return (
    'PKR ' +
    number.toLocaleString('en-PK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  );
}

/* "2026-12-07" -> "07 Dec 2026" */
export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value + (value.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

/* ISO timestamp -> "07 Dec 2026, 14:05" */
export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return (
    date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) +
    ', ' +
    date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  );
}

/* Today's date as YYYY-MM-DD in the browser's own timezone. */
export function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/* Adds whole days to a YYYY-MM-DD string. */
export function addDaysISO(iso, days) {
  const date = new Date(iso + 'T00:00:00');
  date.setDate(date.getDate() + days);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

/* Whole nights between two YYYY-MM-DD strings. */
export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const a = new Date(checkIn + 'T00:00:00');
  const b = new Date(checkOut + 'T00:00:00');
  const diff = Math.round((b - a) / 86400000);
  return diff > 0 ? diff : 0;
}

/* ---- Labels for the backend's choice fields ---- */

export const ROOM_STATUS_LABELS = {
  available: 'Available',
  reserved: 'Reserved',
  occupied: 'Occupied',
  cleaning: 'Needs Cleaning',
  maintenance: 'Maintenance'
};

export const BOOKING_STATUS_LABELS = {
  pending: 'Pending',
  reserved: 'Reserved',
  checked_in: 'Checked In',
  checked_out: 'Checked Out',
  cancelled: 'Cancelled'
};

export const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  card: 'Card',
  bank: 'Bank Transfer'
};

export const ROLE_LABELS = {
  guest: 'Guest',
  receptionist: 'Receptionist',
  housekeeping: 'Housekeeping',
  admin: 'Administrator'
};

/* Maps a status value onto one of the badge colour classes. */
export function roomStatusTone(status) {
  switch (status) {
    case 'available':
      return 'green';
    case 'occupied':
      return 'red';
    case 'cleaning':
      return 'orange';
    case 'reserved':
      return 'blue';
    default:
      return 'grey';
  }
}

export function bookingStatusTone(status) {
  switch (status) {
    case 'checked_in':
      return 'green';
    case 'checked_out':
      return 'navy';
    case 'reserved':
      return 'blue';
    case 'pending':
      return 'orange';
    case 'cancelled':
      return 'red';
    default:
      return 'grey';
  }
}

/* Initials for the little avatar circle. */
export function initials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* Role -> that role's dashboard route. */
export function dashboardPathFor(role) {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'receptionist':
      return '/receptionist/dashboard';
    case 'housekeeping':
      return '/housekeeping/dashboard';
    case 'guest':
      return '/guest/dashboard';
    default:
      return '/';
  }
}
