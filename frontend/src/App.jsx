/* ============================================================
   src/App.jsx
   Every route in the application. Role dashboards sit behind
   ProtectedRoute so one role cannot open another role's pages.
   ============================================================ */

import { Navigate, Route, Routes } from 'react-router-dom';

import PublicLayout from './components/PublicLayout';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

/* Public */
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Rooms from './pages/Rooms';
import NotFound from './pages/NotFound';

/* Guest */
import GuestDashboard from './pages/guest/GuestDashboard';
import GuestBookings from './pages/guest/GuestBookings';
import GuestBookingDetail from './pages/guest/GuestBookingDetail';
import GuestMenu from './pages/guest/GuestMenu';
import GuestOrders from './pages/guest/GuestOrders';
import GuestBill from './pages/guest/GuestBill';
import GuestProfile from './pages/guest/GuestProfile';

/* Receptionist */
import ReceptionistDashboard from './pages/receptionist/ReceptionistDashboard';
import ReceptionistRooms from './pages/receptionist/ReceptionistRooms';
import ReceptionistBookings from './pages/receptionist/ReceptionistBookings';
import WalkInBooking from './pages/receptionist/WalkInBooking';
import CheckIn from './pages/receptionist/CheckIn';
import CheckOut from './pages/receptionist/CheckOut';
import Charges from './pages/receptionist/Charges';
import Payments from './pages/receptionist/Payments';

/* Housekeeping */
import HousekeepingDashboard from './pages/housekeeping/HousekeepingDashboard';
import HousekeepingTasks from './pages/housekeeping/HousekeepingTasks';

/* Admin */
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminRooms from './pages/admin/AdminRooms';
import AdminRoomForm from './pages/admin/AdminRoomForm';
import AdminRoomTypes from './pages/admin/AdminRoomTypes';
import AdminStaff from './pages/admin/AdminStaff';
import AdminMenu from './pages/admin/AdminMenu';

export default function App() {
  return (
    <Routes>
      {/* ---------- Public ---------- */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/rooms" element={<Rooms />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* ---------- Guest ---------- */}
      <Route element={<ProtectedRoute allow={['guest']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/guest/dashboard" element={<GuestDashboard />} />
          <Route path="/guest/bookings" element={<GuestBookings />} />
          <Route path="/guest/bookings/:id" element={<GuestBookingDetail />} />
          <Route path="/guest/menu" element={<GuestMenu />} />
          <Route path="/guest/orders" element={<GuestOrders />} />
          <Route path="/guest/bills/:id" element={<GuestBill />} />
          <Route path="/guest/profile" element={<GuestProfile />} />
        </Route>
      </Route>

      {/* ---------- Receptionist ---------- */}
      <Route element={<ProtectedRoute allow={['receptionist']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/receptionist/dashboard" element={<ReceptionistDashboard />} />
          <Route path="/receptionist/rooms" element={<ReceptionistRooms />} />
          <Route path="/receptionist/bookings" element={<ReceptionistBookings />} />
          <Route path="/receptionist/walk-in" element={<WalkInBooking />} />
          <Route path="/receptionist/check-in" element={<CheckIn />} />
          <Route path="/receptionist/check-out" element={<CheckOut />} />
          <Route path="/receptionist/charges" element={<Charges />} />
          <Route path="/receptionist/payments" element={<Payments />} />
        </Route>
      </Route>

      {/* ---------- Housekeeping ---------- */}
      <Route element={<ProtectedRoute allow={['housekeeping']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/housekeeping/dashboard" element={<HousekeepingDashboard />} />
          <Route path="/housekeeping/tasks" element={<HousekeepingTasks />} />
        </Route>
      </Route>

      {/* ---------- Admin ---------- */}
      <Route element={<ProtectedRoute allow={['admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/rooms" element={<AdminRooms />} />
          <Route path="/admin/rooms/add" element={<AdminRoomForm />} />
          <Route path="/admin/rooms/:id/edit" element={<AdminRoomForm />} />
          <Route path="/admin/room-types" element={<AdminRoomTypes />} />
          <Route path="/admin/staff" element={<AdminStaff />} />
          <Route path="/admin/menu" element={<AdminMenu />} />
        </Route>
      </Route>

      {/* ---------- Fallbacks ---------- */}
      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
