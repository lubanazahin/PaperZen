// ============================================
// main.jsx - Application Entry Point
// ============================================
// Here we wrap the entire app with AuthProvider
// So that all components can access auth data

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./utils/installPrompt.js";
import App from "./App.jsx";
import AuthProvider from "./providers/AuthProvider.jsx";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Wrapped with AuthProvider - now all components can access authInfo */}
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>
);
