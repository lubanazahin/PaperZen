// ============================================================
// ListenBar – browser-native Text-to-Speech player (no APIs)
// Speaks one sentence at a time (avoids Chrome's long-utterance cutoff)
// and restarts the current sentence when the speed changes.
// ============================================================
import { useEffect, useMemo, useRef, useState } from "react";

const SPEEDS = [1, 1.25, 1.5];

const splitForSpeech = (text) =>
  String(text || "")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => (s.length <= 220 ? [s] : s.match(/.{1,220}(?:\s|$)/g) || [s]));

const ListenBar = ({ text }) => {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const chunks = useMemo(() => splitForSpeech(text), [text]);

  const [status, setStatus] = useState("idle"); // idle | playing | paused
  const [rate, setRate] = useState(1);
  const [current, setCurrent] = useState(0);

  const indexRef = useRef(0);
  const rateRef = useRef(1);
  const genRef = useRef(0);

  const cancel = () => {
    genRef.current += 1;
    if (supported) window.speechSynthesis.cancel();
  };

  const speakFrom = (start) => {
    if (!supported || chunks.length === 0) return;
    cancel();
    const gen = genRef.current;
    const synth = window.speechSynthesis;

    const speakAt = (i) => {
      if (gen !== genRef.current) return;
      if (i >= chunks.length) {
        setStatus("idle");
        setCurrent(0);
        indexRef.current = 0;
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[i]);
      utter.rate = rateRef.current;
      utter.onstart = () => {
        if (gen !== genRef.current) return;
        indexRef.current = i;
        setCurrent(i);
      };
      utter.onend = () => speakAt(i + 1);
      utter.onerror = (e) => {
        if (gen !== genRef.current) return;
        if (e.error === "canceled" || e.error === "interrupted") return;
        setStatus("idle");
      };
      synth.speak(utter);
    };

    setStatus("playing");
    speakAt(start);
  };

  const handlePlayPause = () => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    if (status === "playing") {
      synth.pause();
      setStatus("paused");
    } else if (status === "paused") {
      synth.resume();
      setStatus("playing");
    } else {
      speakFrom(indexRef.current >= chunks.length ? 0 : indexRef.current);
    }
  };

  const handleStop = () => {
    cancel();
    setStatus("idle");
    setCurrent(0);
    indexRef.current = 0;
  };

  const handleRate = (r) => {
    rateRef.current = r;
    setRate(r);
    if (status === "idle") return;
    const wasPaused = status === "paused";
    speakFrom(indexRef.current);
    if (wasPaused) {
      window.speechSynthesis.pause();
      setStatus("paused");
    }
  };

  useEffect(() => {
    return () => cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    handleStop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  if (!supported) {
    return (
      <div className="listen-bar listen-bar--off">
        🔇 Audio playback isn’t supported in this browser.
      </div>
    );
  }

  const percent = chunks.length ? Math.round((current / chunks.length) * 100) : 0;

  return (
    <div className="listen-bar" role="group" aria-label="Listen to notes">
      <button
        type="button"
        className="listen-play"
        onClick={handlePlayPause}
        aria-label={status === "playing" ? "Pause" : "Play"}
      >
        {status === "playing" ? "⏸" : "▶"}
      </button>

      <button
        type="button"
        className="listen-stop"
        onClick={handleStop}
        disabled={status === "idle"}
        aria-label="Stop"
      >
        ⏹
      </button>

      <div className="listen-info">
        <span className="listen-title">🎧 Listen to Notes</span>
        <div className="listen-track">
          <div className="listen-fill" style={{ width: `${percent}%` }} />
        </div>
        <span className="listen-meta">
          {status === "idle" ? "Ready" : status === "paused" ? "Paused" : "Playing"} · {Math.min(current + 1, chunks.length)}/{chunks.length}
        </span>
      </div>

      <div className="listen-speeds" role="radiogroup" aria-label="Playback speed">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={rate === s}
            className={`listen-speed ${rate === s ? "listen-speed--active" : ""}`}
            onClick={() => handleRate(s)}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
};

export default ListenBar;
