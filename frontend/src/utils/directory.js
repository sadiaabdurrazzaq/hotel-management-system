/* ============================================================
   src/utils/directory.js

   Bookings, payments and orders identify a guest by id only, so
   the interface needs a way to turn an id into a name.

   /api/accounts/staff/ lists every non-admin account (guests
   included) but it is restricted to admins. Receptionists get a
   403 there, so this helper returns an empty directory instead of
   failing, and the pages fall back to showing "Guest #id".
   ============================================================ */

import { staffApi } from '../api/api';

/* -> { map, users, available } */
export async function loadDirectory() {
  try {
    const data = await staffApi.list();
    const users = Array.isArray(data) ? data : [];
    const map = {};

    users.forEach((user) => {
      map[user.id] = user;
    });

    return { map, users, available: true };
  } catch {
    return { map: {}, users: [], available: false };
  }
}

/* Readable label for a guest id, whatever the directory holds. */
export function guestLabel(directory, guestId) {
  const user = directory && directory.map ? directory.map[guestId] : null;
  if (!user) return 'Guest #' + guestId;

  const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ');
  return fullName ? user.username + ' (' + fullName + ')' : user.username;
}

/* Guest accounts only, sorted by username, for a picker. */
export function guestOptions(directory) {
  if (!directory || !Array.isArray(directory.users)) return [];

  return directory.users
    .filter((user) => user.role === 'guest')
    .sort((a, b) => a.username.localeCompare(b.username))
    .map((user) => ({
      value: user.id,
      label:
        user.username +
        ([user.first_name, user.last_name].filter(Boolean).join(' ')
          ? ' — ' + [user.first_name, user.last_name].filter(Boolean).join(' ')
          : '')
    }));
}
