// ============================================================
// ShareMilestoneModal – Preview, download & Web Share API for PNG card
// ============================================================
import { useEffect, useState } from "react";
import { generateZenMilestoneCard } from "../lib/zenCardCanvas";

const ShareMilestoneModal = ({
  open,
  onClose,
  title,
  streak = 0,
  quizAccuracy = null,
  completionPercent = 0,
}) => {
  const [card, setCard] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setGenerating(true);
    setStatusMsg("");

    generateZenMilestoneCard({
      title,
      streak,
      quizAccuracy,
      completionPercent,
    })
      .then((res) => {
        if (!active) return;
        setCard(res);
      })
      .catch(() => {
        if (!active) return;
        setStatusMsg("Could not render progress card.");
      })
      .finally(() => {
        if (active) setGenerating(false);
      });

    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, title, streak, quizAccuracy, completionPercent, onClose]);

  if (!open) return null;

  const handleDownload = () => {
    if (!card?.dataUrl) return;
    const a = document.createElement("a");
    a.href = card.dataUrl;
    a.download = `paperzen-milestone-${streak}d.png`;
    a.click();
    setStatusMsg("PNG downloaded!");
  };

  const handleWebShare = async () => {
    if (!card) return;
    const shareText = `I'm on a ${streak}-day study streak in PaperZen (${
      quizAccuracy !== null && quizAccuracy !== undefined ? `${quizAccuracy}% quiz accuracy, ` : ""
    }${completionPercent}% complete) — ${title}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        if (card.blob) {
          const file = new File([card.blob], "paperzen-milestone.png", {
            type: "image/png",
          });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: "My PaperZen Milestone",
              text: shareText,
              url: "https://paperzen.vercel.app",
              files: [file],
            });
            setStatusMsg("Shared successfully!");
            return;
          }
        }
        await navigator.share({
          title: "My PaperZen Milestone",
          text: shareText,
          url: "https://paperzen.vercel.app",
        });
        setStatusMsg("Shared link!");
      } catch (err) {
        if (err?.name !== "AbortError") {
          handleDownload();
        }
      }
    } else {
      handleDownload();
      setStatusMsg("Web Share unavailable — downloaded PNG instead.");
    }
  };

  return (
    <div
      className="zen-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Share Zen Milestone"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="zen-modal">
        <div className="zen-modal-head">
          <div>
            <h3>✨ Share Your Zen Milestone</h3>
            <p className="muted">Save or share your progress card with friends</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="zen-modal-preview">
          {generating || !card ? (
            <div className="zen-modal-loading">
              <div className="spinner" />
              <span>Crafting your Zen card…</span>
            </div>
          ) : (
            <img
              src={card.dataUrl}
              alt="PaperZen Milestone Progress Card"
              className="zen-modal-img"
            />
          )}
        </div>

        {statusMsg && <p className="zen-modal-status">{statusMsg}</p>}

        <div className="zen-modal-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleWebShare}
            disabled={generating || !card}
          >
            📤 Share Milestone
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownload}
            disabled={generating || !card}
          >
            ⬇ Download PNG
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareMilestoneModal;
