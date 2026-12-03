// ============================================================
// App.jsx – routing + private route guard
// ============================================================
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./providers/auth-context";

import Navbar     from "./components/Navbar";
import Home       from "./components/Home";
import Login      from "./pages/Login";
import Register   from "./components/Register";
import Dashboard      from "./pages/Dashboard";
import CreatePlan     from "./pages/CreatePlan";
import PlanDetail     from "./pages/PlanDetail";
import DayStudy       from "./pages/DayStudy";
import StudyDashboard from "./pages/StudyDashboard";

// ── Guard: redirect to /login if not authenticated ──────────
const Private = ({ children }) => {
  const { isLoggedIn, loading } = useAuth();
  if (loading) return <div className="centered"><div className="spinner" /></div>;
  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        {/* Public */}
        <Route path="/"          element={<Home />} />
        <Route path="/login"     element={<Login />} />
        <Route path="/register"  element={<Register />} />
        <Route path="/study"     element={<StudyDashboard />} />
        <Route path="/study/:id" element={<StudyDashboard />} />

        {/* Protected */}
        <Route path="/dashboard"   element={<Private><Dashboard /></Private>} />
        <Route path="/create-plan" element={<Private><CreatePlan /></Private>} />
        <Route path="/upload"      element={<Private><CreatePlan /></Private>} />
        <Route path="/plans/:id"   element={<Private><PlanDetail /></Private>} />
        <Route path="/days/:id"  element={<Private><DayStudy /></Private>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
