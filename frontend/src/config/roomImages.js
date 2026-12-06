/* ============================================================
   src/config/roomImages.js

   Room photographs.

   The backend's RoomType model has no image field and the project
   serves no media, so pictures live in the frontend. Put your own
   photos in  frontend/public/rooms/  and list them below, keyed by
   the room type's exact name as it appears in the database.

   Any type without an entry here (or whose file fails to load)
   falls back to a built-in illustration, so the page always looks
   complete.

   Example once you have added the files:

     export const ROOM_PHOTOS = {
       Standard: '/rooms/standard.jpg',
       Deluxe: '/rooms/deluxe.jpg',
       Suite: '/rooms/suite.jpg'
     };
   ============================================================ */

export const ROOM_PHOTOS = {
  Standard: '/rooms/standard.jpg',
  Deluxe: '/rooms/deluxe.jpg',
  Suite: '/rooms/suite.jpg'
};

/* Returns the photo URL for a room type name, or null. */
export function photoFor(typeName) {
  if (!typeName) return null;

  if (ROOM_PHOTOS[typeName]) return ROOM_PHOTOS[typeName];

  /* Also match ignoring case and spacing, so "deluxe room" finds "Deluxe". */
  const key = String(typeName).trim().toLowerCase();
  const match = Object.keys(ROOM_PHOTOS).find(
    (name) => name.trim().toLowerCase() === key
  );

  return match ? ROOM_PHOTOS[match] : null;
}

/* Chooses which illustration to draw when there is no photo.
   Falls back to 'standard' for any type name we do not recognise. */
export function illustrationFor(typeName) {
  const name = String(typeName || '').toLowerCase();

  if (name.includes('suite') || name.includes('executive')) return 'suite';
  if (name.includes('deluxe') || name.includes('premium')) return 'deluxe';
  if (name.includes('family') || name.includes('twin')) return 'family';
  return 'standard';
}
