/* ============================================================
   src/utils/validators.js
   Client-side form validation. The backend validates everything
   again, so this is only here to catch mistakes early and give
   the user a clear message straight away.
   ============================================================ */

import { todayISO } from './format';

export function required(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return label + ' is required.';
  }
  return '';
}

export function validUsername(value) {
  const error = required(value, 'Username');
  if (error) return error;
  if (value.trim().length < 3) return 'Username must be at least 3 characters.';
  if (!/^[\w.@+-]+$/.test(value.trim())) {
    return 'Username may contain letters, digits and @ . + - _ only.';
  }
  return '';
}

export function validEmail(value) {
  const error = required(value, 'Email');
  if (error) return error;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) {
    return 'Enter a valid email address.';
  }
  return '';
}

/* Mirrors Django's default password validators. */
export function validPassword(value) {
  const error = required(value, 'Password');
  if (error) return error;
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (/^\d+$/.test(value)) return 'Password cannot be entirely numeric.';
  return '';
}

export function validPasswordConfirm(password, confirm) {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'The two passwords do not match.';
  return '';
}

export function validPhone(value) {
  if (!value || !String(value).trim()) return 'Phone number is required.';
  const cleaned = String(value).replace(/[\s()-]/g, '');
  if (!/^\+?\d{7,15}$/.test(cleaned)) {
    return 'Enter a valid phone number (7 to 15 digits).';
  }
  return '';
}

export function validCheckIn(value) {
  const error = required(value, 'Check-in date');
  if (error) return error;
  if (value < todayISO()) return 'Check-in date cannot be in the past.';
  return '';
}

export function validCheckOut(checkIn, checkOut) {
  const error = required(checkOut, 'Check-out date');
  if (error) return error;
  if (!checkIn) return '';
  if (checkOut <= checkIn) return 'Check-out must be after check-in.';
  return '';
}

export function validGuestCount(value, capacity) {
  const error = required(value, 'Number of guests');
  if (error) return error;
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1) {
    return 'Number of guests must be a whole number of 1 or more.';
  }
  if (capacity && count > capacity) {
    return 'This room holds a maximum of ' + capacity + ' guests.';
  }
  return '';
}

export function validAmount(value, label, max) {
  const name = label || 'Amount';
  const error = required(value, name);
  if (error) return error;
  const amount = Number(value);
  if (Number.isNaN(amount)) return name + ' must be a number.';
  if (amount <= 0) return name + ' must be greater than zero.';
  if (max !== undefined && max !== null && amount > Number(max) + 0.0001) {
    return name + ' cannot be more than the remaining balance.';
  }
  return '';
}

export function validPositiveInt(value, label) {
  const name = label || 'Value';
  const error = required(value, name);
  if (error) return error;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    return name + ' must be a whole number of 1 or more.';
  }
  return '';
}

export function validNonNegativeInt(value, label) {
  const name = label || 'Value';
  const error = required(value, name);
  if (error) return error;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0) {
    return name + ' must be a whole number of 0 or more.';
  }
  return '';
}

export function validQuantity(value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    return 'Quantity must be at least 1.';
  }
  if (number > 99) return 'Quantity cannot be more than 99.';
  return '';
}

/* Runs a map of { field: errorMessage } and reports whether it is clean. */
export function collect(errors) {
  const cleaned = {};
  Object.keys(errors).forEach((key) => {
    if (errors[key]) cleaned[key] = errors[key];
  });
  return { errors: cleaned, isValid: Object.keys(cleaned).length === 0 };
}
