// ============================================================
// Navbar – Monochrome Black & White
// ============================================================
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../providers/auth-context";

const Navbar = () => {
  const { isLoggedIn, user, logOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    await logOut();
    navigate("/login");
  };

  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/create-plan" ||
    pathname === "/upload" ||
    pathname.startsWith("/study")
  ) {
    return null;
  }

  return (
    <nav className="navbar">
      <Link to={isLoggedIn ? "/dashboard" : "/"} className="navbar-brand">
        PaperZen
      </Link>

      <div className="navbar-links">
        {isLoggedIn ? (
          <>
            <Link to="/dashboard" className="nav-link">Plans</Link>
            <Link to="/create-plan" className="nav-link">New Plan</Link>
            <span className="nav-user">
              {user?.displayName || user?.email?.split("@")[0] || "User"}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
