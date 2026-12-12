"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { publicNav } from "@/config/navigation/public";
import type { BrandingSettings } from "@/features/website/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  localizeCollegeName,
  localizeMotto,
  localizeNavTitle,
} from "@/lib/i18n/translations";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";

interface NavNode {
  title: string;
  href: string;
  hidden?: boolean;
  children?: NavNode[];
}

export default function PublicHeader({
  branding,
}: {
  branding?: Partial<BrandingSettings>;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { locale, pick } = useLanguage();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);

  const rawCollegeName = branding?.collegeName || "Hedayet Rashida Memorial Degree College";
  const collegeName = localizeCollegeName(locale, rawCollegeName);
  const shortName = branding?.shortName || "HRMDC";
  const logoUrl = branding?.logoUrl;
  const motto = localizeMotto(locale, branding?.motto);
  const initialLetter = (shortName || rawCollegeName || "H").charAt(0).toUpperCase();

  const nav = (publicNav as NavNode[]).filter((n) => !n.hidden);

  return (
    <>
      {/* ─── TOP BAR ─── */}
      <div className="topbar">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-2">
          <span className="font-medium text-xs truncate max-w-[58%] sm:max-w-none">
            {pick(`Welcome to ${collegeName}`, `${collegeName}-এ স্বাগতম`)}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[#c5a46d] font-semibold tracking-wide text-xs hidden md:inline truncate max-w-[360px]">
              {motto}
            </span>
            <LanguageSwitcher variant="topbar" />
          </div>
        </div>
      </div>

      {/* ─── MAIN HEADER ─── */}
      <header
        className={`site-header ${
          !isHome ? "!sticky !top-0 !bg-[#101f32] shadow-lg border-b border-[#c5a46d]/20" : ""
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between">
          {/* Logo with uploaded image or rotating gold symbol */}
          <Link href="/" className="logo flex items-center gap-3 text-white group">
            {logoUrl ? (
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full overflow-hidden bg-white/5 border-2 border-[#c5a46d]/70 flex items-center justify-center p-0.5 shrink-0 backdrop-blur-xs transition-all duration-300 group-hover:scale-105 group-hover:border-[#dfc89f] shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt={collegeName}
                  className="h-full w-full object-cover rounded-full"
                />
              </div>
            ) : (
              <div className="logo-symbol shrink-0">
                <span>{initialLetter}</span>
              </div>
            )}
            <div className="logo-text">
              <strong className="font-serif text-lg sm:text-2xl font-medium tracking-tight block text-white leading-tight">
                {collegeName}
              </strong>
              <small className="text-[#dfc89f] text-[9px] tracking-[2px] uppercase block font-semibold truncate max-w-[200px] sm:max-w-[320px]">
                {shortName && shortName !== collegeName ? `${shortName} • ` : ""}
                {motto}
              </small>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6">
            {nav.map((item) => {
              const itemTitle = localizeNavTitle(item.href, item.title, locale, {
                allowAdminLinkLabel: true,
              });
              return (
                <div key={item.href} className="relative group">
                  <Link href={item.href} className="nav-link-item block py-2">
                    {itemTitle}
                  </Link>

                  {item.children && (
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 absolute left-0 top-full pt-2 transition-all duration-300 z-50">
                      <div className="min-w-[230px] bg-[#101f32]/95 backdrop-blur-md border border-[#c5a46d]/30 shadow-2xl py-2">
                        {item.children.map((child) => {
                          const childTitle = localizeNavTitle(child.href, child.title, locale, {
                            allowAdminLinkLabel: true,
                          });
                          return (
                            <div key={child.href}>
                              <Link
                                href={child.href}
                                prefetch={false}
                                className="block px-4 py-2 text-xs font-semibold text-gray-200 hover:text-[#dfc89f] hover:bg-white/5 transition-colors"
                              >
                                {childTitle}
                              </Link>
                              {child.children?.map((sub) => (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  prefetch={false}
                                  className="block py-1 pl-7 pr-4 text-[11px] text-gray-400 hover:text-white transition-colors"
                                >
                                  ↳ {localizeNavTitle(sub.href, sub.title, locale)}
                                </Link>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <Link href="/admission/apply" className="nav-apply">
              {pick("ADMISSIONS ↗", "ভর্তি ↗")}
            </Link>
          </nav>

          {/* Mobile Controls (Language + Menu Button) */}
          <div className="lg:hidden flex items-center gap-2 shrink-0">
            <LanguageSwitcher variant="header" />
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="text-white text-2xl p-2 focus:outline-none transition-transform active:scale-90"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#101f32] border-t border-[#c5a46d]/20 px-4 py-5 shadow-2xl animate-fadeIn">
            {/* Mobile Header Brand Banner */}
            <div className="flex items-center gap-3 pb-3 mb-3 border-b border-white/10">
              {logoUrl ? (
                <div className="h-10 w-10 rounded-full overflow-hidden bg-white/5 border-2 border-[#c5a46d]/70 flex items-center justify-center p-0.5 shrink-0 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt={collegeName} className="h-full w-full object-cover rounded-full" />
                </div>
              ) : (
                <div className="logo-symbol shrink-0 !w-8 !h-8 !text-sm">
                  <span>{initialLetter}</span>
                </div>
              )}
              <div className="min-w-0">
                <strong className="text-white text-sm font-serif block truncate">{collegeName}</strong>
                <small className="text-[#dfc89f] text-[9px] tracking-wider uppercase block truncate">{shortName}</small>
              </div>
            </div>

            <div className="flex flex-col space-y-1">
              {nav.map((item) => {
                const itemTitle = localizeNavTitle(item.href, item.title, locale, {
                  allowAdminLinkLabel: true,
                });
                return (
                  <div key={item.href} className="border-b border-white/5 pb-1">
                    {item.children ? (
                      <div>
                        <button
                          onClick={() =>
                            setExpandedMenu(expandedMenu === item.href ? null : item.href)
                          }
                          className="w-full flex items-center justify-between py-2 text-sm font-semibold text-white hover:text-[#dfc89f]"
                        >
                          <span>{itemTitle}</span>
                          <span className="text-xs text-[#c5a46d]">
                            {expandedMenu === item.href ? "−" : "+"}
                          </span>
                        </button>

                        {expandedMenu === item.href && (
                          <div className="pl-4 pb-2 space-y-1 bg-black/20 pt-1">
                            {item.children.map((child) => (
                              <Link
                                key={child.href}
                                href={child.href}
                                prefetch={false}
                                onClick={() => setMobileOpen(false)}
                                className="block py-1.5 text-xs text-gray-300 hover:text-white"
                              >
                                {localizeNavTitle(child.href, child.title, locale, {
                                  allowAdminLinkLabel: true,
                                })}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="block py-2 text-sm font-semibold text-white hover:text-[#dfc89f]"
                      >
                        {itemTitle}
                      </Link>
                    )}
                  </div>
                );
              })}

              <div className="pt-4 flex flex-col gap-2">
                <Link
                  href="/admission/apply"
                  onClick={() => setMobileOpen(false)}
                  className="nav-apply text-center py-3 w-full"
                >
                  {pick("ADMISSIONS ↗", "অনলাইন ভর্তি ↗")}
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn btn-outline text-center py-2.5 text-xs text-white"
                >
                  {pick("PORTAL LOGIN", "পোর্টাল লগইন")}
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
