/* ============================================================
   src/components/PublicLayout.jsx
   Wrapper for the pages anyone can reach: home and room search.
   ============================================================ */

import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

export default function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <footer className="site-foot">
        <div className="container row-between">
          <span>Grand Meridian Hotel — Management System</span>
          <span className="small">Semester project · React + Django REST Framework</span>
        </div>
      </footer>
    </>
  );
}
