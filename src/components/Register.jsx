// ============================================================
// Register page – uses backend register + Firebase create
// ============================================================
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/auth-context";

const Register = () => {
  const { createUser, signInWithGoogle, signInWithGithub } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    const name     = e.target.name.value.trim();
    const email    = e.target.email.value.trim();
    const password = e.target.password.value;
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }

    setError(""); setLoading(true);
    try {
      await createUser(name, email, password);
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
        <h2>Create Account</h2>
        <p className="subtitle">Join PaperZen and start reading smarter.</p>

        {error && <p className="error-box">{error}</p>}

        <form onSubmit={handleRegister}>
          <label className="form-label">Name</label>
          <input className="form-input" name="name" type="text" placeholder="Your name" required />

          <label className="form-label">Email</label>
          <input className="form-input" name="email" type="email" placeholder="you@example.com" required />

          <label className="form-label">Password</label>
          <input className="form-input" name="password" type="password" placeholder="Min 6 characters" required />

          <button className="btn btn-primary btn-full" type="submit" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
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
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
