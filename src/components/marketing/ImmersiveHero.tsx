"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

type NodeKey = "hotel" | "guest" | "technology";
const nodeKeys: NodeKey[] = ["hotel", "technology", "guest"];

export function ImmersiveHero() {
  const locale = useLocale();
  const t = useTranslations("marketing.hero");
  const [activeNode, setActiveNode] = useState<NodeKey>("hotel");
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setPointer({ x: Math.round(x * 12), y: Math.round(y * 12) });
  }

  const artworkStyle = {
    "--pointer-x": `${pointer.x}px`,
    "--pointer-y": `${pointer.y}px`,
  } as CSSProperties;

  return (
    <section className="hero-section" aria-labelledby="homepage-hero-title">
      <div className="hero-layout">
        <div className="hero-copy">
          <p className="hero-eyebrow">{t("eyebrow")}</p>
          <h1 className="hero-title" id="homepage-hero-title">
            {t("headlineBefore")}
            <span className="hero-title-accent">{t("headlineAccent")}</span>
            {t("headlineAfter")}
          </h1>
          <p className="hero-description">{t("body")}</p>

          <div className="hero-actions">
            <a className="hero-primary-link" href="#ecosystem">
              {t("primaryCta")}
              <span className="hero-link-arrow" aria-hidden="true">↗</span>
            </a>
            <Link className="hero-secondary-link" href={`/${locale}/login`}>
              {t("secondaryCta")}
            </Link>
          </div>

          <a className="hero-scroll-link" href="#ecosystem">
            <span className="hero-scroll-line" aria-hidden="true" />
            {t("scroll")}
          </a>
        </div>

        <div className="hero-stage">
          <div className="hero-stage-heading">
            <div>
              <span className="hero-stage-kicker">{t("stageEyebrow")}</span>
              <span className="hero-stage-title">{t("stageTitle")}</span>
            </div>
            <span className="hero-stage-index">01 / 03</span>
          </div>

          <div
            className="hero-orbit-frame"
            role="group"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setPointer({ x: 0, y: 0 })}
            aria-label={t("interactionHint")}
          >
            <div className="hero-orbit-artwork" style={artworkStyle}>
              <svg className="hero-orbit-svg" viewBox="0 0 700 560" role="presentation" aria-hidden="true">
                <defs>
                  <linearGradient id="hero-gold-line" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#C5A15B" stopOpacity=".16" />
                    <stop offset="50%" stopColor="#DDC48F" stopOpacity=".9" />
                    <stop offset="100%" stopColor="#C5A15B" stopOpacity=".2" />
                  </linearGradient>
                </defs>
                <circle className="hero-orbit-ring" cx="350" cy="280" r="205" />
                <circle className="hero-orbit-ring-secondary" cx="350" cy="280" r="152" />
                <circle className="hero-orbit-ring-secondary" cx="350" cy="280" r="248" />
                <path className="hero-orbit-path" d="M350 280 C270 218 212 162 132 118" />
                <path className="hero-orbit-path" d="M350 280 C442 216 498 157 570 124" />
                <path className="hero-orbit-path" d="M350 280 C370 353 368 418 356 472" />
                <path className="hero-orbit-path-muted" d="M132 118 Q350 -15 570 124" />
                <path className="hero-orbit-path-muted" d="M132 118 Q95 340 356 472" />
                <path className="hero-orbit-path-muted" d="M570 124 Q615 350 356 472" />
                <circle className="hero-orbit-dot" cx="132" cy="118" r="4" />
                <circle className="hero-orbit-dot" cx="570" cy="124" r="4" />
                <circle className="hero-orbit-dot" cx="356" cy="472" r="4" />
              </svg>

              <div className="hero-center-orb">
                <span className="hero-center-kicker">{t("centerKicker")}</span>
                <span className="hero-center-title">{t("centerTitle")}</span>
              </div>

              {nodeKeys.map((node, index) => (
                <button
                  key={node}
                  type="button"
                  className={`hero-node hero-node--${node}${activeNode === node ? " is-active" : ""}`}
                  aria-pressed={activeNode === node}
                  onClick={() => setActiveNode(node)}
                  onMouseEnter={() => setActiveNode(node)}
                  onFocus={() => setActiveNode(node)}
                >
                  <span className="hero-node-symbol" aria-hidden="true">0{index + 1}</span>
                  <span className="hero-node-text">
                    <span className="hero-node-label">{t(`nodes.${node}.label`)}</span>
                    <span className="hero-node-category">{t(`nodes.${node}.category`)}</span>
                  </span>
                </button>
              ))}

              <div className="hero-insight" aria-live="polite" aria-atomic="true">
                <p className="hero-insight-category">{t(`nodes.${activeNode}.category`)}</p>
                <h2 className="hero-insight-title">{t(`nodes.${activeNode}.title`)}</h2>
                <p className="hero-insight-description">{t(`nodes.${activeNode}.description`)}</p>
              </div>
            </div>
          </div>
          <p className="hero-interaction-hint">{t("interactionHint")}</p>
        </div>
      </div>
    </section>
  );
}
