// ============================================================
// Login page
// ============================================================
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

const Login = () => {
  const { signInUser, signInWithGoogle, signInWithGithub } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    const email    = e.target.email.value.trim();
    const password = e.target.password.value;

    setError(""); setLoading(true);
    try {
      await signInUser(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = (fn) => async () => {
    setError("");
    try { await fn(); navigate("/dashboard"); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="page page-narrow">
      <div className="auth-card">
        <h2>Welcome back</h2>
        <p className="subtitle">Log in to continue your study plans.</p>

        {error && <p className="error-box">{error}</p>}

        <form onSubmit={handleLogin}>
          <label className="form-label">Email</label>
          <input className="form-input" name="email" type="email" placeholder="you@example.com" required />

          <label className="form-label">Password</label>
          <input className="form-input" name="password" type="password" placeholder="Your password" required />

          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>

        <div className="divider">OR</div>

        <button className="btn btn-outline btn-full" onClick={handleOAuth(signInWithGoogle)}>
          Continue with Google
        </button>
        <button className="btn btn-outline btn-full" style={{ marginTop: "8px" }} onClick={handleOAuth(signInWithGithub)}>
          Continue with GitHub
        </button>

        <p className="auth-footer">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
