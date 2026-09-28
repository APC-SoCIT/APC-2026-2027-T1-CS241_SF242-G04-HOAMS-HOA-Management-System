import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/default/landing-page.jsx";
import ResidentDashboard from "./pages/resident/resident-dashboard.jsx";
import LoginPage from "./pages/default/login.jsx";
import RegisterFlow from "./pages/default/register.jsx";
import AdminDashboard from "./pages/admin/admin-dashboard";
import ResidentsListPage from "./pages/admin/admin-list.jsx";
import RegistrationStatus from "./pages/default/registration-status.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterFlow />} />
        <Route path="/resident-dashboard" element={<ResidentDashboard />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />}/>
        <Route path="/admin-list" element={<ResidentsListPage />}/>
        <Route path="/registration-status" element={<RegistrationStatus />}/>
      </Routes>
    </BrowserRouter>
  );
}