// ============================================================
// PwaInstallProvider – Intercepts beforeinstallprompt, detects iOS,
// tracks standalone install state, and manages smart install prompts.
// ============================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import { PwaInstallContext } from "./pwa-context";

const DISMISS_KEY = "pz_pwa_prompt_dismissed_at";
const COOLDOWN_MS = 1000 * 60 * 60 * 12; // 12h cooldown after user dismisses smart prompt

function detectStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function detectIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

const PwaInstallProvider = ({ children }) => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => detectStandalone());
  const [modalOpen, setModalOpen] = useState(false);
  const [promptReason, setPromptReason] = useState("default"); // "default" | "pdf" | "quiz"

  const isIos = useMemo(() => detectIos(), []);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setModalOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const openInstallModal = useCallback((reason = "default") => {
    setPromptReason(reason);
    setModalOpen(true);
  }, []);

  const closeInstallModal = useCallback((rememberDismiss = false) => {
    setModalOpen(false);
    if (rememberDismiss && typeof window !== "undefined") {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    }
  }, []);

  const triggerSmartPrompt = useCallback(
    (reason = "default") => {
      if (isInstalled) return false;
      if (typeof window !== "undefined") {
        const last = Number(localStorage.getItem(DISMISS_KEY) || 0);
        if (last && Date.now() - last < COOLDOWN_MS) {
          return false;
        }
      }
      setPromptReason(reason);
      setModalOpen(true);
      return true;
    },
    [isInstalled]
  );

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return { outcome: "unavailable" };
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        setIsInstalled(true);
        setDeferredPrompt(null);
        setModalOpen(false);
      }
      return choice;
    } catch {
      return { outcome: "error" };
    }
  }, [deferredPrompt]);

  const value = useMemo(
    () => ({
      canNativePrompt: Boolean(deferredPrompt),
      isInstalled,
      isIos,
      modalOpen,
      promptReason,
      openInstallModal,
      closeInstallModal,
      triggerSmartPrompt,
      promptInstall,
    }),
    [
      deferredPrompt,
      isInstalled,
      isIos,
      modalOpen,
      promptReason,
      openInstallModal,
      closeInstallModal,
      triggerSmartPrompt,
      promptInstall,
    ]
  );

  return (
    <PwaInstallContext.Provider value={value}>
      {children}
    </PwaInstallContext.Provider>
  );
};

export default PwaInstallProvider;
