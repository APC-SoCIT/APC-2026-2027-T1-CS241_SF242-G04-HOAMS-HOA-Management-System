import { BrowserRouter, Routes, Route } from "react-router-dom";

import LandingPage from "./pages/default/landing-page.jsx";
import ResidentDashboard from "./pages/resident/resident-dashboard.jsx";
import LoginPage from "./pages/default/login.jsx";
import RegisterFlow from "./pages/default/register.jsx";
import RegistrationStatus from "./pages/default/registration-status.jsx";

import AdminDashboard from "./pages/admin_board/admin-dashboard";
import ResidentsListPage from "./pages/admin_board/admin-list.jsx";

import CreateAdminPage from "./pages/user_admin/userAd-reg.jsx";
import ResidentsListPage_User from "./pages/user_admin/userAd-list.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterFlow />} />
        <Route path="/resident-dashboard" element={<ResidentDashboard />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />}/>
        <Route path="/admin-list" element={<ResidentsListPage />}/>
        <Route path="/registration-status" element={<RegistrationStatus />}/>

        {/* Resident */}
        <Route
          path="/resident-dashboard"
          element={<ResidentDashboard />}
        />

        {/* Admin Board */}
        <Route
          path="/admin-dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="/admin-list"
          element={<ResidentsListPage />}
        />

        {/* User Admin */}
        <Route
          path="/userAd-list"
          element={<ResidentsListPage_User />}
        />

        <Route
          path="/userAd-reg"
          element={<CreateAdminPage />}
        />
      </Routes>
    </BrowserRouter>
  );
}