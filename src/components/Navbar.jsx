// ============================================================
// Navbar
// ============================================================
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/auth-context";
import { usePwaInstall } from "../providers/pwa-context";
import { hapticTap } from "../lib/haptics";

const Navbar = () => {
  const { isLoggedIn, user, logOut } = useAuth();
  const { isInstalled, openInstallModal } = usePwaInstall();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logOut();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to={isLoggedIn ? "/dashboard" : "/"} className="navbar-brand">
        📖 PaperZen
      </Link>

      <div className="navbar-links">
        {!isInstalled && (
          <button
            type="button"
            className="btn btn-outline btn-sm nav-get-app"
            onClick={() => {
              hapticTap(10);
              openInstallModal("default");
            }}
          >
            📲 Get App
          </button>
        )}

        {isLoggedIn ? (
          <>
            <Link to="/dashboard" className="nav-link">Plans</Link>
            <Link to="/upload"    className="nav-link">Upload</Link>
            <span className="nav-user">
              {user?.displayName || user?.email?.split("@")[0] || "User"}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/demo"     className="nav-link">Live Demo</Link>
            <Link to="/login"    className="nav-link">Login</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
