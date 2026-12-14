import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { GrandArrivalIntro } from "@/components/marketing/GrandArrivalIntro";
import { ImmersiveHero } from "@/components/marketing/ImmersiveHero";
import { getPublicOrigin } from "@/lib/dashboard/origin";
import { buildLanguageAlternates, canonicalUrl } from "@/lib/seo/alternates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const [t, origin] = await Promise.all([
    getTranslations({ locale, namespace: "home" }),
    getPublicOrigin(),
  ]);
  const url = canonicalUrl("/", locale, origin);

  return {
    title: { absolute: t("title") },
    description: t("description"),
    alternates: {
      canonical: url,
      languages: buildLanguageAlternates("/", origin),
    },
    openGraph: {
      type: "website",
      siteName: "ValtiqStay",
      title: t("title"),
      description: t("description"),
      url,
      locale: locale === "it" ? "it_IT" : "en_GB",
    },
  };
}

export default async function MarketingHomePage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("marketing")]);

  return (
    <>
      <GrandArrivalIntro />
      <MarketingHeader />
      <main>
        <ImmersiveHero />

        <section className="ecosystem-section" id="ecosystem" aria-labelledby="ecosystem-title">
          <div className="marketing-container">
            <p className="section-eyebrow section-eyebrow-on-light">{t("ecosystem.eyebrow")}</p>
            <h2 className="section-title" id="ecosystem-title">{t("ecosystem.title")}</h2>
            <p className="section-description">{t("ecosystem.body")}</p>

            <div className="ecosystem-grid">
              {(["connect", "experience", "trust"] as const).map((module) => (
                <article className="ecosystem-card" key={module}>
                  <span className="ecosystem-card-number">{t(`ecosystem.${module}.number`)}</span>
                  <div>
                    <span className="ecosystem-card-stage">{t(`ecosystem.${module}.stage`)}</span>
                    <h3 className="ecosystem-card-title">{t(`ecosystem.${module}.name`)}</h3>
                    <p className="ecosystem-card-description">{t(`ecosystem.${module}.description`)}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="approach-section" id="approach" aria-labelledby="approach-title">
          <div className="marketing-container approach-grid">
            <div>
              <p className="section-eyebrow">{t("approach.eyebrow")}</p>
              <h2 className="section-title approach-title" id="approach-title">{t("approach.title")}</h2>
              <p className="section-description approach-description">{t("approach.body")}</p>
            </div>
            <div className="approach-points">
              <p className="approach-point"><span>01</span>{t("approach.points.one")}</p>
              <p className="approach-point"><span>02</span>{t("approach.points.two")}</p>
              <p className="approach-point"><span>03</span>{t("approach.points.three")}</p>
            </div>
          </div>
        </section>

        <section className="hotels-section" id="hotels" aria-labelledby="hotels-title">
          <div className="marketing-container hotels-panel">
            <p className="section-eyebrow">{t("hotels.eyebrow")}</p>
            <h2 className="section-title" id="hotels-title">{t("hotels.title")}</h2>
            <p className="section-description">{t("hotels.body")}</p>
            <div className="hero-actions">
              <Link className="hero-primary-link" href={`/${locale}/login`}>
                {t("hotels.cta")}
                <span className="hero-link-arrow" aria-hidden="true">↗</span>
              </Link>
            </div>
            <p className="hotels-note">{t("hotels.note")}</p>
          </div>
        </section>
      </main>

      <footer className="marketing-footer">
        <div className="marketing-footer-inner">
          <div>
            <p className="marketing-brand" aria-label="ValtiqStay"><span className="marketing-brand-lockup" aria-hidden="true"><span className="marketing-brand-mark">V</span><span className="marketing-brand-wordmark">valtiqstay</span></span></p>
            <p className="marketing-footer-copy">{t("footer.copyright", { year: new Date().getFullYear() })}</p>
          </div>
          <p className="marketing-footer-tagline">{t("footer.tagline")}</p>
        </div>
      </footer>
    </>
  );
}
