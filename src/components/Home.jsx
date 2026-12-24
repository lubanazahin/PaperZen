// ============================================================
// Home – landing page (redirects logged-in users to dashboard)
// ============================================================
import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "../providers/auth-context";

const Home = () => {
  const { isLoggedIn, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isLoggedIn) navigate("/dashboard");
  }, [isLoggedIn, loading, navigate]);

  return (
    <div className="landing">
      <div className="landing-hero">
        <h1 className="hero-title">📖 PaperZen</h1>
        <p className="hero-subtitle">
          Upload a PDF. Get a smart study plan. Learn at your own pace — with AI-generated notes & daily reminders.
        </p>
        <div className="hero-cta">
          <Link to="/demo"     className="btn btn-primary btn-lg hero-demo-btn">
            ✨ Try Live Demo (No Sign-Up)
          </Link>
          <Link to="/register" className="btn btn-outline btn-lg">Get Started Free</Link>
          <Link to="/login"    className="btn btn-ghost btn-lg">Log In</Link>
        </div>
      </div>

      <div className="feature-grid">
        {[
          { icon: "📄", title: "Smart PDF Splitting", desc: "Pages divided into daily portions based on word count — no guesswork." },
          { icon: "🤖", title: "AI Study Notes",      desc: "Key points, term definitions, and review questions — generated automatically." },
          { icon: "🔥", title: "Streak Tracking",     desc: "Stay consistent. Build your reading streak day by day." },
          { icon: "🔔", title: "Push Reminders",      desc: "Opt-in notifications remind you exactly when it's study time." },
        ].map((f) => (
          <div key={f.title} className="feature-card">
            <div className="feature-icon">{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;
