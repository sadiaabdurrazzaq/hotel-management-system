/* ============================================================
   src/api/api.js
   One reusable helper for every call to the Django REST API.
   Nothing else in the app is allowed to call fetch() directly.
   ============================================================ */

/* The Django development server. Override with VITE_API_BASE_URL if needed. */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

/* localStorage keys */
const ACCESS_KEY = 'hms_access';
const REFRESH_KEY = 'hms_refresh';
const USER_KEY = 'hms_user';

/* ------------------------------------------------------------
   Token + session storage
   ------------------------------------------------------------ */

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSession({ access, refresh, user }) {
  if (access) localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

/* ------------------------------------------------------------
   JWT helpers

   The backend does not expose a token-refresh route, so the
   frontend checks the token's own expiry instead of waiting for
   the API to reject it.
   ------------------------------------------------------------ */

export function decodeToken(token) {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const data = decodeToken(token);
  if (!data || !data.exp) return true;
  // 10 second safety margin
  return data.exp * 1000 <= Date.now() + 10000;
}

/* ------------------------------------------------------------
   Error type + readable messages from DRF responses
   ------------------------------------------------------------ */

export class ApiError extends Error {
  constructor(message, status, fieldErrors, raw) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors || {};
    this.raw = raw;
  }
}

/* Turns any DRF error body into { message, fieldErrors }. */
function readErrorBody(status, body) {
  const fieldErrors = {};
  const generalParts = [];

  const flatten = (value) => {
    if (value === null || value === undefined) return '';
    if (Array.isArray(value)) return value.map(flatten).join(' ');
    if (typeof value === 'object') {
      return Object.values(value).map(flatten).join(' ');
    }
    return String(value);
  };

  if (typeof body === 'string' && body.trim()) {
    generalParts.push(body.trim());
  } else if (Array.isArray(body)) {
    generalParts.push(flatten(body));
  } else if (body && typeof body === 'object') {
    Object.keys(body).forEach((key) => {
      const text = flatten(body[key]);
      if (!text) return;
      if (key === 'detail' || key === 'error' || key === 'non_field_errors') {
        generalParts.push(text);
      } else {
        fieldErrors[key] = text;
        generalParts.push(text);
      }
    });
  }

  let message = generalParts.filter(Boolean).join(' ');

  if (!message) {
    if (status === 400) message = 'The information sent was not accepted.';
    else if (status === 401) message = 'Your session is not valid. Please log in again.';
    else if (status === 403) message = 'You do not have permission to do that.';
    else if (status === 404) message = 'That record could not be found.';
    else if (status === 405) message = 'The backend does not support this action.';
    else if (status >= 500) message = 'The server ran into a problem. Please try again.';
    else message = 'Request failed (status ' + status + ').';
  }

  return { message, fieldErrors };
}

/* ------------------------------------------------------------
   Expired / rejected session handling

   AuthContext registers a callback here so a 401 anywhere in the
   app logs the user out once, in one place.
   ------------------------------------------------------------ */

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

function handleUnauthorized() {
  clearSession();
  if (typeof unauthorizedHandler === 'function') unauthorizedHandler();
}

/* ------------------------------------------------------------
   The core request function
   ------------------------------------------------------------ */

function buildUrl(path, params) {
  const url = API_BASE_URL.replace(/\/+$/, '') + path;
  if (!params) return url;

  const search = new URLSearchParams();
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, value);
    }
  });

  const query = search.toString();
  return query ? url + '?' + query : url;
}

export async function apiRequest(
  path,
  { method = 'GET', body, params, auth = true, signal } = {}
) {
  const headers = {};

  if (body !== undefined) headers['Content-Type'] = 'application/json';

  if (auth) {
    const token = getAccessToken();

    // Stop early when the stored token has already expired.
    if (token && isTokenExpired(token)) {
      handleUnauthorized();
      throw new ApiError('Your session has expired. Please log in again.', 401);
    }

    if (token) headers.Authorization = 'Bearer ' + token;
  }

  let response;

  try {
    response = await fetch(buildUrl(path, params), {
      method,
      headers,
      signal,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (networkError) {
    if (networkError && networkError.name === 'AbortError') throw networkError;
    throw new ApiError(
      'Could not reach the server. Make sure the Django backend is running at ' +
        API_BASE_URL +
        '.',
      0
    );
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  let payload = null;

  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    payload = text || null;
  }

  if (!response.ok) {
    if (response.status === 401) handleUnauthorized();

    const { message, fieldErrors } = readErrorBody(response.status, payload);
    throw new ApiError(message, response.status, fieldErrors, payload);
  }

  return payload;
}

/* Short-hands */
const get = (path, options) => apiRequest(path, { ...options, method: 'GET' });
const post = (path, body, options) =>
  apiRequest(path, { ...options, method: 'POST', body });
const patch = (path, body, options) =>
  apiRequest(path, { ...options, method: 'PATCH', body });
const put = (path, body, options) =>
  apiRequest(path, { ...options, method: 'PUT', body });
const del = (path, options) =>
  apiRequest(path, { ...options, method: 'DELETE' });

/* ============================================================
   ENDPOINTS
   Every path below was taken from the Django urls.py files.
   ============================================================ */

/* ---- /api/accounts/ ---- */
export const authApi = {
  // POST /api/accounts/register/
  register: (data) => post('/api/accounts/register/', data, { auth: false }),

  // POST /api/accounts/login/  ->  { access, refresh, user }
  login: (username, password) =>
    post('/api/accounts/login/', { username, password }, { auth: false })
};

/* ---- /api/accounts/staff/ (admin only) ---- */
export const staffApi = {
  list: () => get('/api/accounts/staff/'),
  retrieve: (id) => get('/api/accounts/staff/' + id + '/'),
  create: (data) => post('/api/accounts/staff/', data),
  update: (id, data) => patch('/api/accounts/staff/' + id + '/', data)
};

/* ---- /api/rooms/ ---- */
export const roomsApi = {
  list: (options) => get('/api/rooms/', options),
  retrieve: (id) => get('/api/rooms/' + id + '/'),
  create: (data) => post('/api/rooms/', data),
  update: (id, data) => patch('/api/rooms/' + id + '/', data),
  remove: (id) => del('/api/rooms/' + id + '/'),

  // Receptionists may only send { status }
  updateStatus: (id, status) => patch('/api/rooms/' + id + '/', { status }),

  // GET /api/rooms/availability/?check_in=&check_out=&num_guests=
  availability: ({ check_in, check_out, num_guests }) =>
    get('/api/rooms/availability/', {
      params: { check_in, check_out, num_guests },
      auth: false
    }),

  types: {
    list: () => get('/api/rooms/types/', { auth: false }),
    create: (data) => post('/api/rooms/types/', data),
    update: (id, data) => patch('/api/rooms/types/' + id + '/', data),
    remove: (id) => del('/api/rooms/types/' + id + '/')
  }
};

/* ---- /api/bookings/ ---- */
export const bookingsApi = {
  list: () => get('/api/bookings/'),

  // Only staff can read a single booking on the backend; guests use list().
  retrieve: (id) => get('/api/bookings/' + id + '/'),

  create: (data) => post('/api/bookings/', data),
  checkIn: (id) => post('/api/bookings/' + id + '/check-in/'),
  checkOut: (id) => post('/api/bookings/' + id + '/check-out/')
};

/* ---- /api/food/ ---- */
export const foodApi = {
  menu: () => get('/api/food/menu/'),
  orders: () => get('/api/food/orders/'),
  createOrder: (data) => post('/api/food/orders/', data),

  /* Menu writing is not exposed by the current backend (MenuListView is a
     read-only ListAPIView). These are kept so the admin screen can attempt
     the call and report exactly what the API answers. */
  createMenuItem: (data) => post('/api/food/menu/', data),
  updateMenuItem: (id, data) => patch('/api/food/menu/' + id + '/', data),
  removeMenuItem: (id) => del('/api/food/menu/' + id + '/')
};

/* ---- /api/payments/ ---- */
export const paymentsApi = {
  list: () => get('/api/payments/'),
  create: (data) => post('/api/payments/', data),
  bill: (bookingId) => get('/api/payments/bill/' + bookingId + '/'),
  addCharge: (data) => post('/api/payments/charges/', data)
};

/* ---- /api/housekeeping/ ---- */
export const housekeepingApi = {
  tasks: () => get('/api/housekeeping/'),
  complete: (id) => post('/api/housekeeping/' + id + '/complete/')
};

export { get, post, patch, put, del };
