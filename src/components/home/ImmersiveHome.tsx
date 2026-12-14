"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useEffect, useState, type CSSProperties, type PointerEvent } from "react";
import { LocaleSwitcher } from "@/components/i18n/LocaleSwitcher";

type Hotspot = "arrival" | "trust" | "experience";

export function ImmersiveHome() {
  const locale = useLocale();
  const isItalian = locale === "it";
  const [active, setActive] = useState<Hotspot | null>(null);
  const [pointer, setPointer] = useState({ x: 50, y: 50 });
  const [introStage, setIntroStage] = useState<"arrival" | "scan" | "opening" | "done">("arrival");
  const [hasArrivalVideo, setHasArrivalVideo] = useState(true);

  useEffect(() => {
    if (introStage === "arrival" && !hasArrivalVideo) {
      const timer = window.setTimeout(() => setIntroStage("scan"), 3800);
      return () => window.clearTimeout(timer);
    }
    if (introStage === "scan") {
      const timer = window.setTimeout(() => setIntroStage("opening"), 2800);
      return () => window.clearTimeout(timer);
    }
    if (introStage === "opening") {
      const timer = window.setTimeout(() => setIntroStage("done"), 2300);
      return () => window.clearTimeout(timer);
    }
  }, [introStage, hasArrivalVideo]);

  const skipIntro = () => setIntroStage("done");

  const copy = isItalian
    ? {
        eyebrow: "THE FUTURE OF HOSPITALITY",
        titleA: "L’ospitalità,",
        titleB: "senza attriti.",
        intro: "Un’unica esperienza digitale che mette in connessione strutture, ospiti e ogni momento del soggiorno.",
        explore: "Esplora l’esperienza",
        demo: "Richiedi una demo",
        scroll: "SCOPRI VALTIQSTAY",
        scene: "ESPERIENZA IMMERSIVA · 01",
        arrival: "Un arrivo più semplice",
        trust: "Fiducia, by design",
        experience: "Ogni soggiorno, connesso",
        ecosystem: "Un ecosistema. Due prospettive. Una fiducia condivisa.",
        ecosystemBody: "ValtiqStay semplifica il lavoro delle strutture e rende il soggiorno più fluido per gli ospiti, prima ancora del loro arrivo.",
        hotel: "Per le strutture",
        hotelBody: "Meno attività ripetitive. Più controllo sulle informazioni, sui flussi e sull’esperienza dell’ospite.",
        guest: "Per gli ospiti",
        guestBody: "Un percorso chiaro, accessibile dal proprio smartphone, senza installare applicazioni.",
        platform: "LA PIATTAFORMA",
        platformTitle: "Ogni dettaglio, in armonia.",
        checkin: "Digital check-in",
        checkinBody: "Prepara i dati del soggiorno prima dell’arrivo. Un QR code rende l’accesso semplice e immediato.",
        dashboard: "Hotel dashboard",
        dashboardBody: "Sessioni, ospiti e attività in un unico spazio operativo, progettato per la reception.",
        protection: "Trust & security",
        protectionBody: "Dati protetti, accessi controllati e un approccio alla sicurezza integrato nell’esperienza.",
        feedback: "Reciprocal feedback",
        feedbackBody: "Un dialogo tra ospite e struttura per migliorare concretamente ogni soggiorno.",
        closing: "L’ospitalità evolve. Inizia da qui.",
        closingBody: "Scopri come ValtiqStay può trasformare l’esperienza della tua struttura.",
        contact: "Parliamone",
        footer: "A new standard for connected hospitality."
      }
    : {
        eyebrow: "THE FUTURE OF HOSPITALITY",
        titleA: "Hospitality,",
        titleB: "without friction.",
        intro: "One connected digital experience bringing properties, guests and every moment of the stay together.",
        explore: "Explore the experience",
        demo: "Request a demo",
        scroll: "DISCOVER VALTIQSTAY",
        scene: "IMMERSIVE EXPERIENCE · 01",
        arrival: "A smoother arrival",
        trust: "Trust, by design",
        experience: "Every stay, connected",
        ecosystem: "One ecosystem. Two perspectives. Shared trust.",
        ecosystemBody: "ValtiqStay simplifies operations for properties and creates a smoother guest journey, even before arrival.",
        hotel: "For properties",
        hotelBody: "Less repetitive work. More control over information, workflows and the guest experience.",
        guest: "For guests",
        guestBody: "A clear journey, available on their own phone, with no app to install.",
        platform: "THE PLATFORM",
        platformTitle: "Every detail, in harmony.",
        checkin: "Digital check-in",
        checkinBody: "Prepare stay details before arrival. One QR code makes access simple and immediate.",
        dashboard: "Hotel dashboard",
        dashboardBody: "Sessions, guests and operations in one workspace designed for the front desk.",
        protection: "Trust & security",
        protectionBody: "Protected data, controlled access and security built into the experience.",
        feedback: "Reciprocal feedback",
        feedbackBody: "A dialogue between guest and property that helps every stay get better.",
        closing: "Hospitality is evolving. Start here.",
        closingBody: "Discover how ValtiqStay can transform the experience at your property.",
        contact: "Let’s talk",
        footer: "A new standard for connected hospitality."
      };

  const hotspotCopy: Record<Hotspot, { title: string; body: string }> = {
    arrival: { title: copy.arrival, body: isItalian ? "Il percorso digitale accompagna l’ospite prima dell’arrivo e riduce le attività al banco." : "A digital journey prepares guests before arrival and reduces front-desk friction." },
    trust: { title: copy.trust, body: isItalian ? "La protezione delle informazioni è parte integrante del progetto, non un’aggiunta." : "Information protection is part of the experience, not an afterthought." },
    experience: { title: copy.experience, body: isItalian ? "Struttura e ospite condividono un percorso più trasparente e coordinato." : "Properties and guests share a more transparent, coordinated journey." }
  };

  function moveScene(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100))
    });
  }

  return (
    <main className={`vs-home ${introStage !== "done" ? "vs-intro-active" : ""}`}>
      {introStage !== "done" && (
        <section className={`vs-arrival-intro vs-stage-${introStage}`} aria-label={isItalian ? "Introduzione cinematografica ValtiqStay" : "ValtiqStay cinematic introduction"}>
          {introStage === "arrival" ? (
            <>
              <video className="vs-arrival-video" autoPlay muted playsInline preload="auto" onEnded={() => setIntroStage("scan")} onError={() => setHasArrivalVideo(false)}>
                <source src="/media/valtiqstay-arrival.mp4" type="video/mp4" />
              </video>
              <div className="vs-arrival-fallback" aria-hidden="true"><div className="vs-aerial-hotel"><i /><b /><span /></div><div className="vs-aerial-vignette" /></div>
              <div className="vs-arrival-caption"><span>VALTIQSTAY PRESENTS</span><strong>THE GRAND ARRIVAL</strong><small>{isItalian ? "UN NUOVO MODO DI VIVERE L’OSPITALITÀ" : "A NEW WAY TO EXPERIENCE HOSPITALITY"}</small></div>
            </>
          ) : (
            <div className="vs-door-scene" aria-hidden="true">
              <div className="vs-door-architecture"><div className="vs-door-frame"><div className="vs-door-left" /><div className="vs-door-right" /><div className="vs-door-inner-light" /></div></div>
              {introStage === "scan" && <div className="vs-gold-qr"><div className="vs-qr-corners"><span /><span /><span /><span /></div><div className="vs-qr-pattern">▦</div><div className="vs-qr-scanline" /><small>VALTIQSTAY · SECURE ACCESS</small></div>}
              {introStage === "opening" && <div className="vs-opening-light" />}
              <div className="vs-door-caption">{introStage === "scan" ? (isItalian ? "ACCESSO AUTORIZZATO" : "ACCESS GRANTED") : (isItalian ? "BENVENUTI" : "WELCOME")}</div>
            </div>
          )}
          <div className="vs-intro-top"><span className="vs-brand"><span className="vs-brand-lockup"><span className="vs-brand-mark" aria-hidden="true">V</span><span className="vs-brand-wordmark">valtiqstay</span></span></span><button type="button" onClick={skipIntro}>{isItalian ? "SALTA INTRODUZIONE" : "SKIP INTRO"} <span>↗</span></button></div>
          <div className="vs-intro-progress"><span className={introStage === "arrival" ? "is-current" : "is-complete"} /><span className={introStage === "scan" ? "is-current" : introStage === "opening" ? "is-complete" : ""} /><span className={introStage === "opening" ? "is-current" : ""} /></div>
        </section>
      )}
      <div className={`vs-home-content ${introStage === "done" ? "is-revealed" : ""}`}>
      <header className="vs-nav">
        <Link href={`/${locale}`} className="vs-brand" aria-label="ValtiqStay home">
          <span className="vs-brand-lockup"><span className="vs-brand-mark" aria-hidden="true">V</span><span className="vs-brand-wordmark">valtiqstay</span></span>
        </Link>
        <nav className="vs-nav-links" aria-label={isItalian ? "Navigazione principale" : "Main navigation"}>
          <a href="#ecosystem">{isItalian ? "Ecosistema" : "Ecosystem"}</a>
          <a href="#platform">{isItalian ? "Piattaforma" : "Platform"}</a>
          <a href="#security">{isItalian ? "Sicurezza" : "Security"}</a>
        </nav>
        <div className="vs-nav-actions">
          <LocaleSwitcher />
          <a className="vs-nav-cta" href="#contact">{copy.demo}<span>↗</span></a>
        </div>
      </header>

      <section
        className="vs-hero"
        onPointerMove={moveScene}
        onPointerLeave={() => setPointer({ x: 50, y: 50 })}
        style={{ "--tilt-x": `${(pointer.x - 50) * 0.08}deg`, "--tilt-y": `${(50 - pointer.y) * 0.035}deg` } as CSSProperties}
      >
        <div className="vs-hero-copy">
          <div className="vs-eyebrow"><span />{copy.eyebrow}</div>
          <h1>{copy.titleA}<br /><em>{copy.titleB}</em></h1>
          <p>{copy.intro}</p>
          <div className="vs-hero-actions">
            <a className="vs-button-primary" href="#ecosystem">{copy.explore}<span>↗</span></a>
            <a className="vs-text-link" href="#contact">{copy.demo}</a>
          </div>
          <div className="vs-hero-foot"><span>01 / 04</span><span className="vs-foot-line" /><span>{copy.scroll}</span></div>
        </div>

        <div className="vs-scene-wrap" aria-label={isItalian ? "Ambiente alberghiero tridimensionale interattivo" : "Interactive three-dimensional hotel environment"}>
          <div className="vs-scene-label">{copy.scene}</div>
          <div className="vs-scene">
            <div className="vs-room" aria-hidden="true">
              <div className="vs-room-back" />
              <div className="vs-room-left" />
              <div className="vs-room-right" />
              <div className="vs-room-floor" />
              <div className="vs-room-ceiling" />
              <div className="vs-window"><span /><i /><b /></div>
              <div className="vs-curtain vs-curtain-left" />
              <div className="vs-curtain vs-curtain-right" />
              <div className="vs-headboard" />
              <div className="vs-bed-base" />
              <div className="vs-bed-mattress" />
              <div className="vs-bed-duvet" />
              <div className="vs-pillow vs-pillow-one" />
              <div className="vs-pillow vs-pillow-two" />
              <div className="vs-bed-runner" />
              <div className="vs-nightstand" />
              <div className="vs-lamp"><i /></div>
              <div className="vs-art"><i /><b /></div>
              <div className="vs-console" />
              <div className="vs-vase"><i /></div>
              <div className="vs-rug" />
              <div className="vs-room-light" />
            </div>
            <button className="vs-hotspot vs-hotspot-arrival" onClick={() => setActive(active === "arrival" ? null : "arrival")} aria-label={copy.arrival} aria-pressed={active === "arrival"}><span>01</span></button>
            <button className="vs-hotspot vs-hotspot-trust" onClick={() => setActive(active === "trust" ? null : "trust")} aria-label={copy.trust} aria-pressed={active === "trust"}><span>02</span></button>
            <button className="vs-hotspot vs-hotspot-experience" onClick={() => setActive(active === "experience" ? null : "experience")} aria-label={copy.experience} aria-pressed={active === "experience"}><span>03</span></button>
            {active && <div className="vs-hotspot-card" role="status"><button onClick={() => setActive(null)} aria-label={isItalian ? "Chiudi" : "Close"}>×</button><small>VALTIQSTAY / 0{active === "arrival" ? "1" : active === "trust" ? "2" : "3"}</small><strong>{hotspotCopy[active].title}</strong><p>{hotspotCopy[active].body}</p></div>}
          </div>
          <div className="vs-scene-caption"><span>ITALIAN HOSPITALITY, REIMAGINED</span><span>DRAG TO EXPLORE · TAP THE POINTS</span></div>
        </div>
        <div className="vs-hero-bottom"><span>ITALY · BUILT FOR HOSPITALITY</span><span>SCROLL TO DISCOVER ↓</span></div>
      </section>

      <section className="vs-ecosystem" id="ecosystem">
        <div className="vs-section-kicker">{copy.eyebrow}</div>
        <h2>{copy.ecosystem}</h2>
        <p className="vs-section-intro">{copy.ecosystemBody}</p>
        <div className="vs-dual-grid">
          <article className="vs-perspective vs-perspective-hotel">
            <div className="vs-perspective-index">01 — PROPERTY</div>
            <div className="vs-line-art vs-hotel-art"><span /><i /><b /></div>
            <h3>{copy.hotel}</h3><p>{copy.hotelBody}</p>
          </article>
          <article className="vs-perspective vs-perspective-guest">
            <div className="vs-perspective-index">02 — GUEST</div>
            <div className="vs-line-art vs-guest-art"><span /><i /><b /></div>
            <h3>{copy.guest}</h3><p>{copy.guestBody}</p>
          </article>
        </div>
      </section>

      <section className="vs-platform" id="platform">
        <div className="vs-platform-heading"><div><div className="vs-section-kicker">{copy.platform}</div><h2>{copy.platformTitle}</h2></div><span>DESIGNED AROUND PEOPLE<br />POWERED BY TECHNOLOGY</span></div>
        <div className="vs-feature-grid">
          <article className="vs-feature vs-feature-large"><div className="vs-feature-visual vs-checkin-visual"><div className="vs-phone"><div className="vs-phone-top" /><div className="vs-phone-brand">V.</div><div className="vs-phone-line" /><div className="vs-phone-line short" /><div className="vs-phone-qr"><i /></div><div className="vs-phone-button" /></div><div className="vs-orbit orbit-one" /><div className="vs-orbit orbit-two" /><span className="vs-visual-label">01 / GUEST JOURNEY</span></div><div className="vs-feature-copy"><span>01 — ARRIVAL</span><h3>{copy.checkin}</h3><p>{copy.checkinBody}</p></div></article>
          <article className="vs-feature"><div className="vs-feature-visual vs-dashboard-visual"><div className="vs-dashboard-window"><div /><div /><div /><div /><div /><div /></div><span className="vs-visual-label">02 / OPERATIONS</span></div><div className="vs-feature-copy"><span>02 — CONTROL</span><h3>{copy.dashboard}</h3><p>{copy.dashboardBody}</p></div></article>
          <article className="vs-feature" id="security"><div className="vs-feature-visual vs-security-visual"><div className="vs-shield"><span>V</span></div><div className="vs-security-ring" /><span className="vs-visual-label">03 / PROTECTION</span></div><div className="vs-feature-copy"><span>03 — TRUST</span><h3>{copy.protection}</h3><p>{copy.protectionBody}</p></div></article>
          <article className="vs-feature vs-feature-wide"><div className="vs-feature-visual vs-feedback-visual"><div className="vs-feedback-orbit"><i /><b /><span /></div><span className="vs-visual-label">04 / CONTINUOUS IMPROVEMENT</span></div><div className="vs-feature-copy"><span>04 — CONNECTION</span><h3>{copy.feedback}</h3><p>{copy.feedbackBody}</p></div></article>
        </div>
      </section>

      <section className="vs-closing" id="contact">
        <div className="vs-closing-glow" />
        <div className="vs-section-kicker">THE NEXT CHAPTER OF HOSPITALITY</div>
        <h2>{copy.closing}</h2><p>{copy.closingBody}</p>
        <a className="vs-button-primary" href="mailto:hello@valtiqstay.com">{copy.contact}<span>↗</span></a>
        <div className="vs-closing-mark">V</div>
      </section>
      <footer className="vs-footer"><Link href={`/${locale}`} className="vs-brand"><span className="vs-brand-lockup"><span className="vs-brand-mark" aria-hidden="true">V</span><span className="vs-brand-wordmark">valtiqstay</span></span></Link><p>{copy.footer}</p><span>© {new Date().getFullYear()} VALTIQSTAY</span></footer>
      </div>
    </main>
  );
}
