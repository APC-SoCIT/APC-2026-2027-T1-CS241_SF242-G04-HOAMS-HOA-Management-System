import { BrowserRouter, Routes, Route } from "react-router-dom";
import ResidentDashboard from "./pages/ResidentDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ResidentDashboard />} />
        {/* more routes as you build them */}
      </Routes>
    </BrowserRouter>
  );
}