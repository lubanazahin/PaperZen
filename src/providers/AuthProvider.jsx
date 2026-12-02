// ============================================================
// AuthProvider – Firebase auth + backend JWT sync
// ============================================================
import { createContext, useContext, useEffect, useState } from "react";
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

export const AuthContext = createContext(null);

// Convenience hook
export const useAuth = () => useContext(AuthContext);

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
    // Create in Firebase first
    const fbResult = await createUserWithEmailAndPassword(auth, email, password);
    // Then register in our backend
    try {
      const data = await registerUser(name, email, password);
      saveToken(data.token);
      setToken(data.token);
    } catch (_) {
      // Backend register can fail if user already exists; fall back to sync
      await _syncToken(fbResult.user);
    }
    return fbResult;
  };

  // ── Email login ────────────────────────────────────────────
  const signInUser = async (email, password) => {
    setLoading(true);
    const fbResult = await signInWithEmailAndPassword(auth, email, password);
    try {
      const data = await loginUser(email, password);
      saveToken(data.token);
      setToken(data.token);
    } catch (_) {
      await _syncToken(fbResult.user);
    }
    return fbResult;
  };

  // ── Google login ───────────────────────────────────────────
  const signInWithGoogle = async () => {
    setLoading(true);
    const result = await signInWithPopup(auth, googleProvider);
    await _syncToken(result.user);
    return result;
  };

  // ── GitHub login ───────────────────────────────────────────
  const signInWithGithub = async () => {
    setLoading(true);
    const result = await signInWithPopup(auth, githubProvider);
    await _syncToken(result.user);
    return result;
  };

  // ── Sync firebase user → backend JWT ──────────────────────
  const _syncToken = async (fbUser) => {
    try {
      const firebaseToken = await fbUser.getIdToken();
      const data = await syncFirebaseUser(firebaseToken);
      saveToken(data.token);
      setToken(data.token);
    } catch (e) {
      console.warn("Backend sync failed:", e.message);
    }
  };

  // ── Logout ─────────────────────────────────────────────────
  const logOut = async () => {
    setLoading(true);
    clearToken();
    setToken(null);
    await signOut(auth);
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
