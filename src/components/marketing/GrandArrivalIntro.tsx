"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import "./GrandArrivalIntro.css";

const SEEN_KEY = "valtiqstay:grand-arrival-seen";

export function GrandArrivalIntro() {
  const locale = useLocale();
  const isItalian = locale === "it";
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    try {
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        window.sessionStorage.getItem(SEEN_KEY) === "1"
      ) {
        return;
      }
    } catch {
      // If browser storage is unavailable, the intro can still be skipped normally.
    }

    setVisible(true);
  }, []);

  const finish = () => {
    try {
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // The intro still closes when storage is unavailable.
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className="grand-arrival"
      role="dialog"
      aria-modal="true"
      aria-label={isItalian ? "Benvenuto in ValtiqStay" : "Welcome to ValtiqStay"}
    >
      <video
        className="grand-arrival-video"
        autoPlay
        muted={muted}
        playsInline
        preload="auto"
        onEnded={finish}
        onError={finish}
        aria-hidden="true"
      >
        <source src="/media/valtiqstay-arrival.mp4" type="video/mp4" />
      </video>

      <div className="grand-arrival-shade" aria-hidden="true" />

      <div className="grand-arrival-brand" aria-label="ValtiqStay">
        <span className="grand-arrival-mark" aria-hidden="true">V</span>
        <span className="grand-arrival-wordmark" aria-hidden="true">valtiqstay</span>
      </div>

      <div className="grand-arrival-actions">
        <button
          className="grand-arrival-control"
          type="button"
          onClick={() => setMuted((current) => !current)}
          aria-label={
            muted
              ? (isItalian ? "Attiva l'audio" : "Turn sound on")
              : (isItalian ? "Disattiva l'audio" : "Mute sound")
          }
        >
          {muted
            ? (isItalian ? "Attiva audio" : "Sound on")
            : (isItalian ? "Disattiva audio" : "Sound off")}
        </button>
        <button className="grand-arrival-control grand-arrival-skip" type="button" onClick={finish}>
          {isItalian ? "Salta introduzione" : "Skip intro"}
          <span aria-hidden="true">↗</span>
        </button>
      </div>

      <span className="grand-arrival-progress" aria-hidden="true" />
    </div>
  );
}
