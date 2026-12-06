/* src/pages/NotFound.jsx — unknown URL */

import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardPathFor } from '../utils/format';

export default function NotFound() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="auth-panel" style={{ minHeight: '100vh' }}>
      <div className="auth-card text-center">
        <div className="card card-pad">
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '3.4rem', fontWeight: 700 }}>
            404
          </div>
          <h1>Page not found</h1>
          <p className="text-muted">
            That address does not exist in the hotel management system.
          </p>
          <Link
            to={isAuthenticated ? dashboardPathFor(user.role) : '/'}
            className="btn"
          >
            {isAuthenticated ? 'Back to my dashboard' : 'Back to the home page'}
          </Link>
        </div>
      </div>
    </div>
  );
}
