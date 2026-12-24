// ============================================================
// PaperZen API Service
// All backend calls go through here.
// Token is read from localStorage on every call.
// ============================================================

// In dev, Vite proxies /api → http://localhost:5000/api
// In production, set VITE_API_URL to your server URL
const BASE = import.meta.env.VITE_API_URL || "/api";

const getToken = () => localStorage.getItem("pz_token");

const headers = (extra = {}) => ({
  "Content-Type": "application/json",
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
  ...extra,
});

const handleRes = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  return data;
};

// ── Auth ────────────────────────────────────────────────────
export const registerUser = (name, email, password) =>
  fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ name, email, password }),
  }).then(handleRes);

export const loginUser = (email, password) =>
  fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, password }),
  }).then(handleRes);

export const syncFirebaseUser = ({ uid, email, name, firebaseToken }) =>
  fetch(`${BASE}/users/sync`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ uid, email, name, firebaseToken }),
  }).then(handleRes);

// ── Plans ───────────────────────────────────────────────────
export const getPlans = () =>
  fetch(`${BASE}/plans`, { headers: headers() }).then(handleRes);

export const getPlan = (id) =>
  fetch(`${BASE}/plans/${id}`, { headers: headers() }).then(handleRes);

export const createPlan = (formData) =>
  fetch(`${BASE}/plans`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getToken()}` }, // no Content-Type – multipart
    body: formData,
  }).then(handleRes);

export const deletePlan = (id) =>
  fetch(`${BASE}/plans/${id}`, {
    method: "DELETE",
    headers: headers(),
  }).then(handleRes);

// ── Days / Portions ─────────────────────────────────────────
export const getDaysForPlan = (planId) =>
  fetch(`${BASE}/plans/${planId}/days`, { headers: headers() }).then(handleRes);

export const getDay = (dayId) =>
  fetch(`${BASE}/days/${dayId}`, { headers: headers() }).then(handleRes);

export const markDayDone = (dayId) =>
  fetch(`${BASE}/days/${dayId}/done`, {
    method: "POST",
    headers: headers(),
  }).then(handleRes);

// ── Push Notifications ──────────────────────────────────────
export const getVapidKey = () =>
  fetch(`${BASE}/push/vapid-public-key`, { headers: headers() }).then(handleRes);

export const subscribePush = (subscription) =>
  fetch(`${BASE}/push/subscribe`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(subscription),
  }).then(handleRes);
