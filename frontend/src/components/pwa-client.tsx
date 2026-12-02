"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useOffline } from "next/offline";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const STANDALONE_QUERY = "(display-mode: standalone)";
const IOS_USER_AGENT = /iPad|iPhone|iPod/;

function subscribeToStandalone(onChange: () => void) {
  const media = window.matchMedia(STANDALONE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function standaloneSnapshot() {
  return (
    window.matchMedia(STANDALONE_QUERY).matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

function iosSnapshot() {
  return IOS_USER_AGENT.test(window.navigator.userAgent);
}

function subscribeNothing() {
  return () => undefined;
}

function serverSnapshot() {
  return false;
}

export function PwaClient() {
  const isOffline = useOffline();
  const isStandalone = useSyncExternalStore(
    subscribeToStandalone,
    standaloneSnapshot,
    serverSnapshot,
  );
  const isIOS = useSyncExternalStore(subscribeNothing, iosSnapshot, serverSnapshot);
  const [dismissedIosHint, setDismissedIosHint] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => undefined);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => setDeferredPrompt(null);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  const showIosHint = isIOS && !isStandalone && !dismissedIosHint;

  return (
    <>
      {isOffline ? (
        <div
          role="status"
          className="fixed inset-x-0 top-0 z-60 bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white shadow-lg"
        >
          You&apos;re offline. We&apos;ll sync when you reconnect.
        </div>
      ) : null}
      {!isStandalone && deferredPrompt ? (
        <button
          type="button"
          onClick={handleInstall}
          className="fixed right-5 bottom-5 z-60 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-xl transition hover:bg-slate-700"
        >
          Install PaperZen
        </button>
      ) : null}
      {showIosHint ? (
        <div className="fixed right-5 bottom-5 left-5 z-60 mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-xl">
          <p className="font-semibold text-slate-900">
            Add PaperZen to your Home Screen
          </p>
          <p className="mt-1 text-slate-600">
            Tap Share, then &ldquo;Add to Home Screen&rdquo; for an app-like
            experience.
          </p>
          <button
            type="button"
            onClick={() => setDismissedIosHint(true)}
            className="mt-3 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Got it
          </button>
        </div>
      ) : null}
    </>
  );
}
