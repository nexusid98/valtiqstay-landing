"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LocaleSwitcher } from "@/components/i18n/LocaleSwitcher";

export function MarketingHeader() {
  const locale = useLocale();
  const t = useTranslations("marketing.nav");
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: "#ecosystem", label: t("ecosystem") },
    { href: "#approach", label: t("approach") },
    { href: "#hotels", label: t("forHotels") },
  ];

  return (
    <header className="marketing-header">
      <div className="marketing-header-inner">
        <Link href={`/${locale}`} className="marketing-brand" aria-label={t("brandLabel")}>
          <span className="marketing-brand-lockup" aria-hidden="true">
            <span className="marketing-brand-mark">V</span>
            <span className="marketing-brand-wordmark">valtiqstay</span>
          </span>
        </Link>

        <nav className="marketing-nav" aria-label={t("mainNavigation")}>
          {links.map((link) => (
            <a key={link.href} href={link.href}>{link.label}</a>
          ))}
        </nav>

        <div className="marketing-header-actions">
          <LocaleSwitcher className="marketing-language-switch" />
          <Link className="marketing-access-link" href={`/${locale}/login`}>
            {t("hotelAccess")}
          </Link>
        </div>

        <button
          type="button"
          className="marketing-menu-toggle"
          aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
          aria-expanded={menuOpen}
          aria-controls="marketing-mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {menuOpen ? (
        <nav id="marketing-mobile-navigation" className="marketing-mobile-nav" aria-label={t("mobileNavigation")}>
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ))}
          <div className="marketing-mobile-actions">
            <LocaleSwitcher className="marketing-language-switch" />
            <Link className="marketing-access-link" href={`/${locale}/login`} onClick={() => setMenuOpen(false)}>
              {t("hotelAccess")}
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
