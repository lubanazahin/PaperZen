// ============================================================
// AuthProvider – Firebase auth + backend JWT sync (with backend fallback)
// ============================================================
import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { auth } from "../firebase/firebase.config";
import { registerUser, loginUser, syncFirebaseUser } from "../api/api";
import { AuthContext } from "./auth-context";

const googleProvider = new GoogleAuthProvider();

// ── helpers ──────────────────────────────────────────────────
const saveToken = (token) => localStorage.setItem("pz_token", token);
const clearToken = () => {
  localStorage.removeItem("pz_token");
  localStorage.removeItem("pz_auth_mode");
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("pz_token"));
  const [loading, setLoading] = useState(true);

  // ── Sync firebase user → backend JWT ──────────────────────
  const _syncToken = async (fbUser, fallbackName) => {
    const firebaseToken = await fbUser.getIdToken();
    const uid = fbUser.uid;
    const email = fbUser.email;
    const name =
      fbUser.displayName ||
      fallbackName ||
      email?.split("@")[0] ||
      "PaperZen User";

    const data = await syncFirebaseUser({ uid, email, name, firebaseToken });
    if (!data?.token) {
      throw new Error("Could not sync Firebase account with backend.");
    }
    saveToken(data.token);
    localStorage.setItem("pz_auth_mode", "firebase");
    setToken(data.token);
    setUser(fbUser);
    return data;
  };

  // ── Email register (backend + Firebase) ────────────────────
  const createUser = async (name, email, password) => {
    setLoading(true);
    try {
      // Register in backend first so JWT is always issued even if Firebase fails
      const data = await registerUser(name, email, password);
      saveToken(data.token);
      localStorage.setItem("pz_auth_mode", "backend");
      setToken(data.token);

      // Best-effort Firebase sync
      try {
        const fbResult = await createUserWithEmailAndPassword(auth, email, password);
        localStorage.setItem("pz_auth_mode", "firebase");
        return fbResult;
      } catch {
        setUser({ email, displayName: name });
        return { user: { email, displayName: name } };
      }
    } catch (backendErr) {
      // Fallback to Firebase if backend register fails
      const fbResult = await createUserWithEmailAndPassword(auth, email, password);
      await _syncToken(fbResult.user);
      return fbResult;
    } finally {
      setLoading(false);
    }
  };

  // ── Email login (backend + Firebase) ───────────────────────
  const signInUser = async (email, password) => {
    setLoading(true);
    try {
      const data = await loginUser(email, password);
      saveToken(data.token);
      localStorage.setItem("pz_auth_mode", "backend");
      setToken(data.token);

      // Best-effort Firebase sign-in
      try {
        const fbResult = await signInWithEmailAndPassword(auth, email, password);
        localStorage.setItem("pz_auth_mode", "firebase");
        return fbResult;
      } catch {
        setUser({ email, displayName: data.user?.name || email.split("@")[0] });
        return { user: { email } };
      }
    } catch (backendErr) {
      // Fallback to Firebase if backend login fails
      const fbResult = await signInWithEmailAndPassword(auth, email, password);
      await _syncToken(fbResult.user);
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

  // ── Logout ─────────────────────────────────────────────────
  const logOut = async () => {
    setLoading(true);
    try {
      clearToken();
      setToken(null);
      setUser(null);
      await signOut(auth).catch(() => {});
    } finally {
      setLoading(false);
    }
  };

  // ── Firebase observer ──────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      const mode = localStorage.getItem("pz_auth_mode");
      if (currentUser) {
        setUser(currentUser);
      } else if (mode === "firebase") {
        clearToken();
        setToken(null);
        setUser(null);
      }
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
    logOut,
  };

  return (
    <AuthContext.Provider value={authInfo}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
