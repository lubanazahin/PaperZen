// ============================================================
// Home – Minimalist Monochrome Landing Screen
// ============================================================
import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "../providers/auth-context";
import { useAndroidInstall } from "../utils/installPrompt";

const Home = () => {
  const { isLoggedIn, loading } = useAuth();
  const { canInstall, promptInstall } = useAndroidInstall();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isLoggedIn) navigate("/dashboard");
  }, [isLoggedIn, loading, navigate]);

  return (
    <main className="welcome">
      <div className="welcome-inner">
        <h1 className="welcome-title">PaperZen</h1>
        <p className="welcome-tagline">Read smarter. Study deeper.</p>

        <div className="welcome-actions">
          <Link to="/login" className="welcome-btn welcome-btn-primary">
            Log In
          </Link>
          <Link to="/register" className="welcome-btn welcome-btn-secondary">
            Sign Up
          </Link>
          {canInstall && (
            <button
              type="button"
              onClick={promptInstall}
              className="welcome-btn welcome-btn-secondary"
            >
              Install Android App
            </button>
          )}
        </div>
      </div>
    </main>
  );
};

export default Home;
