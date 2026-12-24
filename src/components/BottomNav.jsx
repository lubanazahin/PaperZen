// ============================================================
// BottomNav – Fixed glassmorphic mobile navigation bar (< 768px)
// ============================================================
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../providers/auth-context";
import { usePwaInstall } from "../providers/pwa-context";
import { hapticTap } from "../lib/haptics";

const BottomNav = () => {
  const { isLoggedIn } = useAuth();
  const { isInstalled, openInstallModal } = usePwaInstall();
  const { pathname } = useLocation();

  const isActive = (path) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  const items = isLoggedIn
    ? [
        { to: "/dashboard", icon: "📚", label: "Plans" },
        { to: "/upload", icon: "📤", label: "Upload" },
        { to: "/demo", icon: "✨", label: "Demo" },
      ]
    : [
        { to: "/", icon: "🏠", label: "Home" },
        { to: "/demo", icon: "✨", label: "Live Demo" },
        { to: "/login", icon: "🔑", label: "Log In" },
      ];

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          onClick={() => hapticTap(10)}
          className={`mbn-item ${isActive(item.to) ? "mbn-item--active" : ""}`}
        >
          <span className="mbn-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span className="mbn-label">{item.label}</span>
        </Link>
      ))}

      {!isInstalled && (
        <button
          type="button"
          className="mbn-item mbn-item--cta"
          onClick={() => {
            hapticTap(10);
            openInstallModal("default");
          }}
        >
          <span className="mbn-icon" aria-hidden="true">
            📲
          </span>
          <span className="mbn-label">Get App</span>
        </button>
      )}
    </nav>
  );
};

export default BottomNav;
