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
  if (res.status === 413) {
    throw new Error(
      "PDF is too large for Vercel serverless (max 4.5 MB). Please compress or choose a smaller PDF."
    );
  }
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

export const syncFirebaseUser = (user) =>
  fetch(`${BASE}/users/sync`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      uid: user.uid,
      email: user.email,
      name: user.displayName || user.email.split("@")[0],
    }),
  }).then(handleRes);

// ── Plans ───────────────────────────────────────────────────
export const getPlans = () =>
  fetch(`${BASE}/plans`, { headers: headers() }).then(handleRes);

export const getPlan = (id) =>
  fetch(`${BASE}/plans/${id}`, { headers: headers() }).then(handleRes);

export const createPlan = (payload) => {
  const isFormData = payload instanceof FormData;
  return fetch(`${BASE}/plans`, {
    method: "POST",
    headers: isFormData
      ? { Authorization: `Bearer ${getToken()}` }
      : headers(),
    body: isFormData ? payload : JSON.stringify(payload),
  }).then(handleRes);
};

export const updatePlan = (id, updates) =>
  fetch(`${BASE}/plans/${id}`, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify(updates),
  }).then(handleRes);

export const redistributePlan = (id) =>
  fetch(`${BASE}/plans/${id}/redistribute`, {
    method: "POST",
    headers: headers(),
  }).then(handleRes);

export const getTodayPortion = (id) =>
  fetch(`${BASE}/plans/${id}/today`, { headers: headers() }).then(handleRes);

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

export const markDayDone = (dayId, durationMinutes) =>
  fetch(`${BASE}/days/${dayId}/done`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(
      durationMinutes !== undefined ? { durationMinutes } : {}
    ),
  }).then(handleRes);

export const retryDayNotes = (dayId) =>
  fetch(`${BASE}/days/${dayId}/generate-notes`, {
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

export const unsubscribePush = (endpoint) =>
  fetch(`${BASE}/push/unsubscribe`, {
    method: "DELETE",
    headers: headers(),
    body: JSON.stringify({ endpoint }),
  }).then(handleRes);
