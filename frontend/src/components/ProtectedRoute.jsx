/* ============================================================
   src/components/ProtectedRoute.jsx
   Blocks a route unless the visitor is logged in and holds one of
   the allowed roles. Typing another role's URL by hand sends the
   user back to their own dashboard.

   This is only a convenience for the interface. The Django
   permissions are what actually protect the data.
   ============================================================ */

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loading from './Loading';
import { dashboardPathFor } from '../utils/format';

export default function ProtectedRoute({ allow }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  /* Wait until the stored session has been read. */
  if (loading) return <Loading label="Checking your session…" />;

  /* Not logged in: go to login and remember where they wanted to go. */
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  /* Logged in with the wrong role: send them to their own dashboard. */
  if (allow && allow.length > 0 && !allow.includes(user.role)) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }

  return <Outlet />;
}
