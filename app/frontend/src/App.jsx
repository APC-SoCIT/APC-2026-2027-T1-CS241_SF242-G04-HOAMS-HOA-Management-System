import { BrowserRouter, Routes, Route } from "react-router-dom";

import { ToastProvider } from "./context/ToastContext.jsx";
import { AuthProvider } from './context/AuthContext.jsx';
import { LogoutProvider } from "./context/LogoutContext.jsx";
import { ProtectedRoute } from "./components/route/protected-route.jsx";
import { GuestRoute } from "./components/route/guest-route.jsx";

import LandingPage from "./pages/public/landing-page.jsx";
import LoginPage from "./pages/public/login.jsx";
import RegisterFlow from "./pages/public/register.jsx";
import RegistrationStatus from "./pages/public/registration-status.jsx";
import UnauthorizedPage from "./pages/public/unauthorized-page.jsx";
import NotFoundPage from "./pages/public/not-found.jsx";

import ResidentDashboard from "./pages/resident/resident-dashboard.jsx";
import AdminDashboard from "./pages/admin/admin-dashboard.jsx";
import ResidentsListPage from "./pages/admin/admin-list.jsx";
import CreateAdminPage from "./pages/users/create-admin.jsx";
import UserAdminListPage from "./pages/users/users-list.jsx";

export default function App() {
  return (
    <BrowserRouter>
      {/* 1. Toasts sit above auth so session errors can be shown */}
      <ToastProvider>
      {/* 2. Global Auth Provider wrapped around Routes */}
      <AuthProvider>
        <LogoutProvider>
          <Routes>
            {/* ================= PUBLIC ROUTES ================= */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* ================= GUEST ONLY ROUTES ================= */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterFlow />} />
              <Route path="/registration-status" element={<RegistrationStatus />} />
            </Route>

            {/* ================= RESIDENT ROUTES ================= */}
            <Route path="/resident" element={<ProtectedRoute allowedRoles={['resident']} />}>
              <Route path="dashboard" element={<ResidentDashboard />} />
            </Route>

            {/* ================= ADMIN STAFF ROUTES ================= */}
            <Route path="/admin" element={ <ProtectedRoute allowedRoles={['administrative_staff', 'board_member']} />}>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="list" element={<ResidentsListPage />} />
            </Route>

            {/* ================= USER ADMINISTRATOR ROUTES ================= */}
            <Route path="/user-admin" element={ <ProtectedRoute allowedRoles={['user_administrator']} />}>
              <Route path="list" element={<UserAdminListPage />} />
              <Route path="register-staff" element={<CreateAdminPage />} />
            </Route>

            {/* ================= FALLBACK ================= */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </LogoutProvider>
      </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
