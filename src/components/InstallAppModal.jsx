// ============================================================
// InstallAppModal – Sleek native-like PWA Install card & iOS fallback
// ============================================================
import { useEffect, useState } from "react";
import { usePwaInstall } from "../providers/pwa-context";
import { hapticTap } from "../lib/haptics";

const REASON_COPY = {
  pdf: "Your PDF study plan is ready! Install PaperZen for instant offline access and daily reminders.",
  quiz: "Great quiz session! Install PaperZen to keep your daily Zen streak one tap away.",
  default: "Turn PaperZen into a fast, distraction-free native app on your device.",
};

const InstallAppModal = () => {
  const {
    canNativePrompt,
    isInstalled,
    isIos,
    modalOpen,
    promptReason,
    closeInstallModal,
    promptInstall,
  } = usePwaInstall();

  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") closeInstallModal(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, closeInstallModal]);

  if (!modalOpen || isInstalled) return null;

  const handleInstall = async () => {
    hapticTap(10);
    setInstalling(true);
    await promptInstall();
    setInstalling(false);
  };

  return (
    <div
      className="zen-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Install PaperZen App"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeInstallModal(true);
      }}
    >
      <div className="pwa-modal">
        <button
          type="button"
          className="pwa-close-btn"
          onClick={() => closeInstallModal(true)}
          aria-label="Close install prompt"
        >
          ✕
        </button>

        <div className="pwa-app-row">
          <img
            src="/icon-192.png"
            alt="PaperZen App Icon"
            className="pwa-app-icon"
            width={64}
            height={64}
          />
          <div>
            <span className="pwa-eyebrow">PAPERZEN APP</span>
            <h3 className="pwa-title">Install PaperZen</h3>
            <p className="pwa-sub">
              {REASON_COPY[promptReason] || REASON_COPY.default}
            </p>
          </div>
        </div>

        <div className="pwa-badges">
          <span className="pwa-badge">⚡ &lt; 2MB</span>
          <span className="pwa-badge">📴 Works Offline</span>
          <span className="pwa-badge">🔔 Daily Push Reminders</span>
        </div>

        {canNativePrompt ? (
          <div className="pwa-actions">
            <button
              type="button"
              className="btn btn-primary btn-full btn-lg pwa-install-cta"
              onClick={handleInstall}
              disabled={installing}
            >
              {installing ? "Installing…" : "📲 Install App"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={() => closeInstallModal(true)}
            >
              Maybe later
            </button>
          </div>
        ) : isIos ? (
          <div className="pwa-ios-sheet">
            <div className="pwa-ios-title">Install on iPhone / iPad (Safari)</div>
            <ol className="pwa-ios-steps">
              <li>
                <span className="pwa-step-num">1</span>
                <span>
                  Tap the <strong>Share</strong> button{" "}
                  <span className="pwa-share-glyph" aria-hidden="true">⎙</span>{" "}
                  in Safari&apos;s toolbar.
                </span>
              </li>
              <li>
                <span className="pwa-step-num">2</span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li>
                <span className="pwa-step-num">3</span>
                <span>
                  Tap <strong>Add</strong> in the top-right corner.
                </span>
              </li>
            </ol>
            <button
              type="button"
              className="btn btn-outline btn-full"
              onClick={() => closeInstallModal(true)}
            >
              Got it
            </button>
          </div>
        ) : (
          <div className="pwa-ios-sheet">
            <div className="pwa-ios-title">Install from your browser</div>
            <p className="pwa-fallback-text">
              Open your browser menu (<strong>⋮</strong> or address-bar install
              icon) and select <strong>Install PaperZen</strong> or{" "}
              <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              className="btn btn-outline btn-full"
              onClick={() => closeInstallModal(true)}
            >
              Got it
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstallAppModal;
