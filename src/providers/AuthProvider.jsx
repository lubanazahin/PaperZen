// ============================================================
// AuthProvider – Firebase auth + backend JWT sync
// ============================================================
import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  GithubAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { auth } from "../firebase/firebase.config";
import { registerUser, loginUser, syncFirebaseUser } from "../api/api";
import { AuthContext } from "./auth-context";

const googleProvider = new GoogleAuthProvider();
const githubProvider = new GithubAuthProvider();

// ── helpers ──────────────────────────────────────────────────
const saveToken = (token) => localStorage.setItem("pz_token", token);
const clearToken = () => localStorage.removeItem("pz_token");

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);       // Firebase user object
  const [token, setToken] = useState(localStorage.getItem("pz_token"));
  const [loading, setLoading] = useState(true);

  // ── Email register (creates account in backend too) ────────
  const createUser = async (name, email, password) => {
    setLoading(true);
    try {
      const data = await registerUser(name, email, password);
      let fbResult;
      try {
        fbResult = await createUserWithEmailAndPassword(auth, email, password);
      } catch (fbError) {
        if (fbError.code !== "auth/email-already-in-use") throw fbError;
        fbResult = await signInWithEmailAndPassword(auth, email, password);
      }
      saveToken(data.token);
      setToken(data.token);
      return fbResult;
    } finally {
      setLoading(false);
    }
  };

  // ── Email login ────────────────────────────────────────────
  const signInUser = async (email, password) => {
    setLoading(true);
    try {
      const fbResult = await signInWithEmailAndPassword(auth, email, password);
      try {
        const data = await loginUser(email, password);
        saveToken(data.token);
        setToken(data.token);
      } catch {
        await _syncToken(fbResult.user);
      }
      return fbResult;
    } finally {
      setLoading(false);
    }
  };

  // ── Google login ───────────────────────────────────────────
  const signInWithGoogle = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await _syncToken(result.user);
      return result;
    } finally {
      setLoading(false);
    }
  };

  // ── GitHub login ───────────────────────────────────────────
  const signInWithGithub = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, githubProvider);
      await _syncToken(result.user);
      return result;
    } finally {
      setLoading(false);
    }
  };

  // ── Sync firebase user → backend JWT ──────────────────────
  const _syncToken = async (fbUser) => {
    try {
      const data = await syncFirebaseUser(fbUser);
      saveToken(data.token);
      setToken(data.token);
    } catch (e) {
      console.warn("Backend sync failed:", e.message);
    }
  };

  // ── Logout ─────────────────────────────────────────────────
  const logOut = async () => {
    setLoading(true);
    try {
      clearToken();
      setToken(null);
      await signOut(auth);
    } finally {
      setLoading(false);
    }
  };

  // ── Firebase observer ──────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) { clearToken(); setToken(null); }
      setLoading(false);
    });
    return unsub;
  }, []);

  const authInfo = {
    user,
    token,
    loading,
    isLoggedIn: !!token,
    createUser,
    signInUser,
    signInWithGoogle,
    signInWithGithub,
    logOut,
  };

  return (
    <AuthContext.Provider value={authInfo}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
