# Hotel Management System — Frontend

React + Vite frontend for the existing Django REST Framework backend.
Plain JavaScript (JSX), React Router DOM, the Fetch API and hand-written CSS.
**No change has been made to anything under `backend/`.**

---

## 1. Running it

Two terminals.

**Terminal 1 — Django backend**

```bash
cd webdevproj/backend
python manage.py runserver        # http://127.0.0.1:8000
```

**Terminal 2 — React frontend**

```bash
cd webdevproj/frontend
npm install                       # first time only
npm run dev                       # http://localhost:5173
```

The port matters: `CORS_ALLOWED_ORIGINS` in `backend/hotel_project/settings.py`
only allows `http://localhost:5173`, so `vite.config.js` pins that port with
`strictPort: true`. Open `http://localhost:5173` — not `127.0.0.1:5173`, which
is a different origin as far as CORS is concerned.

To point the frontend at a different backend, copy `.env.example` to `.env` and
set `VITE_API_BASE_URL`.

---

## 2. Test accounts

Already in `backend/db.sqlite3`:

| Role          | Username           |
| ------------- |--------------------|
| Guest         | `testguest`        |
| Receptionist  | `testreceptionist` |
| Housekeeping  | `testhousekeeping` |
| Admin         | `demoadmin`        |

If a password is unknown:

```bash
cd backend
python manage.py changepassword testguest
```

New guests can register themselves at `/register`. Staff accounts are created by
an admin at `/admin/staff`.

---

## 3. Folder layout

```
frontend/
├── index.html
├── package.json
├── vite.config.js
├── .env.example
└── src/
    ├── main.jsx                  entry point
    ├── App.jsx                   every route
    ├── api/api.js                the only file that calls fetch()
    ├── context/AuthContext.jsx   logged-in user, JWT, login/logout
    ├── components/               Navbar, Sidebar, ProtectedRoute, RoomCard,
    │                             Loading, Alert, Modal, Field, StatCard,
    │                             StatusBadge, EmptyState, layouts
    ├── utils/                    format.js, validators.js, directory.js
    ├── styles/global.css         the whole design system
    └── pages/
        ├── Home / Login / Register / Rooms / NotFound
        ├── guest/                dashboard, bookings, booking detail, menu,
        │                         orders, bill, profile
        ├── receptionist/         dashboard, room board, bookings, walk-in,
        │                         check-in, check-out, charges, payments
        ├── housekeeping/         dashboard, tasks
        └── admin/                dashboard, rooms, room form, room types,
                                  staff, menu
```

---

## 4. Routes

| Route | Who |
| --- | --- |
| `/`, `/rooms`, `/login`, `/register` | anyone |
| `/guest/dashboard`, `/guest/bookings`, `/guest/bookings/:id`, `/guest/menu`, `/guest/orders`, `/guest/bills/:id`, `/guest/profile` | guest |
| `/receptionist/dashboard`, `/rooms`, `/bookings`, `/walk-in`, `/check-in`, `/check-out`, `/charges`, `/payments` | receptionist |
| `/housekeeping/dashboard`, `/housekeeping/tasks` | housekeeping |
| `/admin/dashboard`, `/admin/rooms`, `/admin/rooms/add`, `/admin/rooms/:id/edit`, `/admin/room-types`, `/admin/staff`, `/admin/menu` | admin |

`ProtectedRoute` sends a signed-out visitor to `/login` and a signed-in user who
types another role's URL back to their own dashboard. That is a convenience for
the interface only — the Django permission classes are what actually protect the
data.

---

## 5. API integration

Every request goes through `src/api/api.js`. Nothing else calls `fetch`.
The paths below were read from the Django `urls.py` files; none were invented.

| Group | Endpoints used |
| --- | --- |
| Accounts | `POST /api/accounts/register/`, `POST /api/accounts/login/`, `GET POST /api/accounts/staff/`, `GET PATCH /api/accounts/staff/<id>/` |
| Rooms | `GET POST /api/rooms/`, `GET PATCH DELETE /api/rooms/<id>/`, `GET /api/rooms/availability/`, `GET POST /api/rooms/types/`, `GET PATCH DELETE /api/rooms/types/<id>/` |
| Bookings | `GET POST /api/bookings/`, `GET /api/bookings/<id>/`, `POST /api/bookings/<id>/check-in/`, `POST /api/bookings/<id>/check-out/` |
| Food | `GET /api/food/menu/`, `GET POST /api/food/orders/` |
| Payments | `GET POST /api/payments/`, `GET /api/payments/bill/<booking_id>/`, `POST /api/payments/charges/` |
| Housekeeping | `GET /api/housekeeping/`, `POST /api/housekeeping/<id>/complete/` |

**Authentication.** The login response (`access`, `refresh`, `user`) is stored in
`localStorage` under `hms_access`, `hms_refresh` and `hms_user`. Every protected
request sends `Authorization: Bearer <access>`.

The backend registers no token-refresh route, so the frontend reads the `exp`
claim out of the access token instead: a request is not even attempted with an
expired token, and any `401` logs the user out once, centrally, with the message
"Your session has expired. Please log in again." Adding
`TokenRefreshView` to `accounts/urls.py` later is the one backend change that
would let the frontend refresh silently.

**Errors.** `readErrorBody()` in `api.js` turns every DRF error shape
(`{detail}`, `{field: [...]}`, `["..."]`, `{error}`) into one readable sentence
plus a per-field map, so serializer messages land next to the right input.

---

## 6. Business rules honoured in the interface

The backend enforces all of these. The frontend mirrors them so a user is told
before a request fails rather than after.

- Check-in cannot be in the past; check-out must be after check-in.
- Guests cannot exceed room capacity.
- Rooms in cleaning or maintenance are not bookable.
- Check-in is only offered on the booking's own check-in date — the check-in
  page separates "arriving today", "missed arrivals" and "later arrivals" for
  that reason.
- Check-out shows the bill first, then marks the booking checked out, the room
  needing cleaning, and raises the housekeeping task.
- Food ordering is disabled unless the guest has a `checked_in` booking.
- Payments are only offered on checked-in or checked-out bookings, must be
  positive, and cannot exceed the remaining balance.
- Receptionists send `{ status }` and nothing else when updating a room, which
  is exactly what `RoomSerializer.validate` allows them.
- The staff form never offers the Administrator role, because
  `StaffUserSerializer.validate_role` rejects it.
- Housekeeping only ever sees unassigned tasks and its own.

---

## 7. Two gaps in the backend, handled without touching it

**1. Menu writing has no API.** `food_orders/views.py` exposes `MenuListView` as
a read-only `ListAPIView` and `food_orders/urls.py` registers no detail route, so
there is no way to create, edit or delete a menu item over the API. The list also
filters to `is_available=True`, so unavailable items never reach the frontend.

`/admin/menu` therefore shows the live menu, offers the full add / edit /
availability / delete forms, sends the request, and reports exactly what the API
answers, with a link to the Django admin at
`http://127.0.0.1:8000/admin/food_orders/menuitem/`. The moment a write route
exists the screen starts working with no frontend change.

**2. Only admins can list accounts.** `/api/accounts/staff/` is `IsAdmin`, so a
receptionist cannot resolve a guest id into a name. `src/utils/directory.js`
tries the endpoint and falls back cleanly: receptionist screens show "Guest #5",
and the walk-in form asks for the guest's numeric account ID (which the guest can
read off their own profile page) instead of showing a dropdown. Admin screens,
which can read the directory, show real names.

A third, smaller one: `BookingDetailView` returns an empty queryset for guests,
so `/guest/bookings/:id` builds the page from the guest's own list endpoint
rather than the detail route.

---

## 8. Room pictures

Pictures live in the frontend: the backend's `RoomType` model has no image
field and the project serves no media.

`frontend/public/rooms/` holds `standard.jpg`, `deluxe.jpg` and `suite.jpg`,
each cropped to 16:10 and compressed to about 85 KB. They are wired up in
`src/config/roomImages.js`, keyed by the room type's exact name:

```js
export const ROOM_PHOTOS = {
  Standard: '/rooms/standard.jpg',
  Deluxe: '/rooms/deluxe.jpg',
  Suite: '/rooms/suite.jpg'
};
```

To add a type, drop its photo in that folder and add one line here. To replace
one, overwrite the file. Landscape at roughly 1200×750 is the right shape.

Any type *without* an entry — or whose file fails to load — falls back to a
built-in SVG illustration of a room, so the page is never broken or empty.
Those illustrations live in `src/components/RoomImage.jsx`.

Pictures appear in four places: the hero banner on the home page (the suite
photo under a dark wash), the **Our rooms** section below it, each card in the
**room search results**, and the admin **Room types** screen.

## 9. Design — two themes, one switch

The whole look is driven by CSS custom properties at the top of
`src/styles/global.css`. Two complete themes are defined there.

| | **heritage** (default) | **coastal** |
| --- | --- | --- |
| Colour | deep navy + muted gold | petrol teal + mint |
| Corners | crisp, 4–6px | rounded, 8–16px |
| Depth | hairline rules | soft shadows |
| Type | Cormorant Garamond + Inter | Poppins |
| Chips | squared outlines, underline tabs | pills with dots, pill tabs |

Switch by editing one attribute in `index.html`:

```html
<html lang="en" data-theme="heritage">   <!-- or "coastal" -->
```

Nothing else changes — no component edits, no rebuild step. You can also
invent a third palette by copying either block and changing the values.

Responsive at three breakpoints: 1180px (narrower sidebar), 900px (sidebar
becomes an off-canvas drawer with a scrim, auth pages drop the side panel) and
640px (single-column forms, stacked cards, dropdown top nav, full-width dialog
buttons). Bills also carry a print stylesheet.

Loading spinners, empty states, confirmation dialogs, success banners and
inline field errors are used consistently on every screen.
