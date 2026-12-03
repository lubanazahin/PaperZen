// ============================================================
// Home – Minimalist Monochrome Landing Screen
// ============================================================
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../providers/auth-context";
import { useAndroidInstall } from "../utils/installPrompt";

const Home = () => {
  const { isLoggedIn, loading } = useAuth();
  const { canInstall, promptInstall, standalone } = useAndroidInstall();
  const [installHint, setInstallHint] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isLoggedIn) navigate("/dashboard");
  }, [isLoggedIn, loading, navigate]);

  const handleInstall = async () => {
    if (canInstall) {
      await promptInstall();
      return;
    }
    setInstallHint((prev) => !prev);
  };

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
          {!standalone && (
            <button
              type="button"
              onClick={handleInstall}
              className="welcome-btn welcome-btn-secondary"
            >
              Install Android App
            </button>
          )}
        </div>

        {installHint && (
          <p className="welcome-tagline" style={{ margin: "16px 0 0", fontSize: "0.82rem" }}>
            Open in Chrome, tap the 3-dot menu, then choose &quot;Add to Home screen&quot; or &quot;Install app&quot;.
          </p>
        )}
      </div>
    </main>
  );
};

export default Home;
