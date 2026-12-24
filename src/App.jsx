// ============================================================
// App.jsx – routing + private route guard
// ============================================================
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./providers/auth-context";
import PwaInstallProvider from "./providers/PwaInstallProvider";

import Navbar          from "./components/Navbar";
import BottomNav       from "./components/BottomNav";
import InstallAppModal from "./components/InstallAppModal";
import Home            from "./components/Home";
import Login           from "./components/Login";
import Register        from "./components/Register";
import Dashboard       from "./pages/Dashboard";
import UploadPlan      from "./pages/UploadPlan";
import PlanDetail      from "./pages/PlanDetail";
import DayStudy        from "./pages/DayStudy";
import DemoStudy       from "./pages/DemoStudy";

// ── Guard: redirect to /login if not authenticated ──────────
const Private = ({ children }) => {
  const { isLoggedIn, loading } = useAuth();
  if (loading) return <div className="centered"><div className="spinner" /></div>;
  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <PwaInstallProvider>
      <BrowserRouter>
        <Navbar />

        <Routes>
          {/* Public */}
          <Route path="/"          element={<Home />} />
          <Route path="/demo"      element={<DemoStudy />} />
          <Route path="/login"     element={<Login />} />
          <Route path="/register"  element={<Register />} />

          {/* Protected */}
          <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
          <Route path="/upload"    element={<Private><UploadPlan /></Private>} />
          <Route path="/plans/:id" element={<Private><PlanDetail /></Private>} />
          <Route path="/days/:id"  element={<Private><DayStudy /></Private>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <BottomNav />
        <InstallAppModal />
      </BrowserRouter>
    </PwaInstallProvider>
  );
}

export default App;
