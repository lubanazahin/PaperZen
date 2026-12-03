// ============================================================
// Login – Standalone centered authentication page for PaperZen
// ============================================================
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase/firebase.config";
import { useAuth } from "../providers/auth-context";
import "./Login.css";

const Login = () => {
  const { signInUser, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await signInUser(email.trim(), password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    const targetEmail = email.trim();
    if (!targetEmail) {
      setError("Enter your email above to receive a password reset link.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      setInfo(`Password reset link sent to ${targetEmail}.`);
    } catch (err) {
      setError(err.message || "Could not send password reset email.");
    }
  };

  return (
    <main className="pz-login-canvas">
      <section className="pz-login-card" aria-label="Sign in to PaperZen">
        <Link to="/" className="pz-login-brand">
          PaperZen
        </Link>

        <h1 className="pz-login-title">Welcome to PaperZen</h1>
        <p className="pz-login-subtitle">Sign in to your study workspace.</p>

        {error && (
          <div className="pz-login-alert pz-login-alert--error" role="alert">
            {error}
          </div>
        )}
        {info && (
          <div className="pz-login-alert pz-login-alert--info" role="status">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="pz-login-field">
            <label htmlFor="pz-login-email" className="pz-login-label">
              Email
            </label>
            <input
              id="pz-login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="pz-login-input"
            />
          </div>

          <div className="pz-login-field pz-login-field--password">
            <label htmlFor="pz-login-password" className="pz-login-label">
              Password
            </label>
            <div className="pz-login-input-wrap">
              <input
                id="pz-login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pz-login-input pz-login-input--password"
              />
              <button
                type="button"
                className="pz-login-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="pz-login-forgot-row">
            <a
              href="#forgot-password"
              onClick={handleForgotPassword}
              className="pz-login-forgot"
            >
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="pz-login-btn-primary"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="pz-login-btn-google"
        >
          Sign in with Google
        </button>

        <p className="pz-login-footer">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="pz-login-signup-link">
            Sign up
          </Link>
        </p>
      </section>
    </main>
  );
};

export default Login;
