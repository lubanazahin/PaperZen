// ============================================================
// Android PWA Install Prompt Helper (beforeinstallprompt)
// ============================================================
import { useEffect, useState } from "react";

let deferredPrompt = null;
const listeners = new Set();

const notify = () => {
  for (const cb of listeners) cb(Boolean(deferredPrompt));
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

export const isRunningStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true);

export const useAndroidInstall = () => {
  const [canInstall, setCanInstall] = useState(() => Boolean(deferredPrompt));
  const [standalone] = useState(() => isRunningStandalone());

  useEffect(() => {
    const handler = (available) => setCanInstall(available);
    listeners.add(handler);
    return () => listeners.delete(handler);
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === "accepted") {
      deferredPrompt = null;
      notify();
      return true;
    }
    return false;
  };

  return { canInstall: canInstall && !standalone, promptInstall, standalone };
};
