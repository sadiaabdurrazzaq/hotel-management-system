/* ============================================================
   src/context/AuthContext.jsx
   Holds the logged-in user, the JWT tokens and the login /
   logout actions for the whole application.
   ============================================================ */

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  authApi,
  clearSession,
  getAccessToken,
  getStoredUser,
  isTokenExpired,
  saveSession,
  setUnauthorizedHandler
} from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');

  /* Restore the session from localStorage on first load. */
  useEffect(() => {
    const token = getAccessToken();
    const storedUser = getStoredUser();

    if (token && storedUser && !isTokenExpired(token)) {
      setUser(storedUser);
    } else if (token || storedUser) {
      clearSession();
    }

    setLoading(false);
  }, []);

  /* Any 401 from the API helper ends the session exactly once. */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser((current) => {
        if (current) {
          setSessionNotice('Your session has expired. Please log in again.');
        }
        return null;
      });
    });

    return () => setUnauthorizedHandler(null);
  }, []);

  /* Log the user out by itself once the access token expires. */
  useEffect(() => {
    if (!user) return undefined;

    const token = getAccessToken();
    const check = () => {
      if (!getAccessToken() || isTokenExpired(getAccessToken())) {
        clearSession();
        setUser(null);
        setSessionNotice('Your session has expired. Please log in again.');
      }
    };

    if (!token) {
      check();
      return undefined;
    }

    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [user]);

  async function login(username, password) {
    const data = await authApi.login(username, password);

    saveSession({
      access: data.access,
      refresh: data.refresh,
      user: data.user
    });

    setSessionNotice('');
    setUser(data.user);

    return data.user;
  }

  async function register(payload) {
    return authApi.register(payload);
  }

  function logout() {
    clearSession();
    setUser(null);
    setSessionNotice('');
  }

  /* Lets the profile page keep the cached copy of the user in step. */
  function updateStoredUser(patchData) {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...patchData };
      saveSession({ user: next });
      return next;
    });
  }

  const value = useMemo(
    () => ({
      user,
      role: user ? user.role : null,
      isAuthenticated: Boolean(user),
      loading,
      sessionNotice,
      clearSessionNotice: () => setSessionNotice(''),
      login,
      register,
      logout,
      updateStoredUser
    }),
    [user, loading, sessionNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }

  return context;
}
