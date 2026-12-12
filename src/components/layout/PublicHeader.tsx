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

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* ─── TOP BAR ─── */}
      <div className="topbar">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-2">
          <span className="font-medium text-xs truncate max-w-[60%] sm:max-w-none">
            {pick(`Welcome to ${collegeName}`, `${collegeName}-এ স্বাগতম`)}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`text-[#c5a46d] font-semibold text-xs hidden md:inline truncate max-w-[360px] ${
                locale === "bn" ? "tracking-normal" : "tracking-wide"
              }`}
            >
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
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 xl:gap-5">
          {/* Logo with uploaded image or rotating gold symbol */}
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="logo flex items-center gap-2.5 xl:gap-3 text-white group min-w-0 shrink"
          >
            {logoUrl ? (
              <div className="h-10 w-10 sm:h-11 sm:w-11 xl:h-12 xl:w-12 rounded-full overflow-hidden bg-white/5 border-2 border-[#c5a46d]/70 flex items-center justify-center p-0.5 shrink-0 backdrop-blur-xs transition-all duration-300 group-hover:scale-105 group-hover:border-[#dfc89f] shadow-md">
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
            <div className="logo-text min-w-0">
              <strong
                className={`font-serif font-medium tracking-tight block text-white leading-snug max-w-[200px] sm:max-w-[290px] lg:max-w-[215px] xl:max-w-[290px] ${
                  locale === "bn"
                    ? "text-[15px] sm:text-lg lg:text-[15px] xl:text-[18px]"
                    : "text-base sm:text-xl lg:text-[16px] xl:text-xl"
                }`}
              >
                {collegeName}
              </strong>
              <small
                className={`text-[#dfc89f] block font-semibold truncate max-w-[200px] sm:max-w-[290px] lg:max-w-[215px] xl:max-w-[290px] ${
                  locale === "bn"
                    ? "text-[10px] tracking-normal normal-case"
                    : "text-[9px] tracking-[1.8px] uppercase"
                }`}
              >
                {shortName && shortName !== collegeName ? `${shortName} • ` : ""}
                {motto}
              </small>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav
            aria-label={pick("Main navigation", "প্রধান নেভিগেশন")}
            className="hidden lg:flex items-center gap-3 xl:gap-5 shrink-0"
          >
            {nav.map((item, idx) => {
              const itemTitle = localizeNavTitle(item.href, item.title, locale, {
                allowAdminLinkLabel: true,
              });
              const active = isNavActive(item.href);
              const alignRight = idx >= nav.length - 2;
              return (
                <div key={item.href} className="relative group shrink-0">
                  <Link
                    href={item.href}
                    className={`nav-link-item inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 !text-[12px] xl:!text-[13px] ${
                      active ? "!text-[#dfc89f]" : ""
                    }`}
                  >
                    <span>{itemTitle}</span>
                    {item.children && item.children.length > 0 && (
                      <span
                        aria-hidden="true"
                        className="text-[10px] opacity-70 transition-transform duration-200 group-hover:rotate-180"
                      >
                        ▾
                      </span>
                    )}
                  </Link>

                  {item.children && item.children.length > 0 && (
                    <div
                      className={`invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 absolute ${
                        alignRight ? "right-0" : "left-0"
                      } top-full pt-2.5 transition-all duration-200 z-50`}
                    >
                      <div
                        className={`${
                          locale === "bn" ? "min-w-[280px]" : "min-w-[255px]"
                        } w-max max-w-[330px] rounded-xl bg-[#101f32]/98 backdrop-blur-md border border-[#c5a46d]/35 shadow-2xl py-2 overflow-hidden`}
                      >
                        {item.children.map((child) => {
                          const childTitle = localizeNavTitle(child.href, child.title, locale, {
                            allowAdminLinkLabel: true,
                          });
                          const isChildExact = pathname === child.href;
                          const isChildBranch =
                            !isChildExact &&
                            Boolean(child.children?.some((sub) => pathname === sub.href));
                          return (
                            <div key={child.href}>
                              <Link
                                href={child.href}
                                prefetch={false}
                                className={`block px-4 py-2 text-[13px] leading-snug whitespace-nowrap border-l-2 transition-colors ${
                                  isChildExact
                                    ? "border-[#c5a46d] bg-[#c5a46d]/15 text-[#dfc89f] font-semibold"
                                    : isChildBranch
                                    ? "border-[#c5a46d]/60 bg-white/5 text-[#dfc89f] font-semibold"
                                    : "border-transparent text-gray-200 font-medium hover:text-[#dfc89f] hover:bg-white/5 hover:border-[#c5a46d]/50"
                                }`}
                              >
                                {childTitle}
                              </Link>
                              {child.children && child.children.length > 0 && (
                                <div className="ml-4 mr-2.5 my-1 pl-2.5 border-l border-[#c5a46d]/30 space-y-0.5">
                                  {child.children.map((sub) => {
                                    const isSubActive = pathname === sub.href;
                                    return (
                                      <Link
                                        key={sub.href}
                                        href={sub.href}
                                        prefetch={false}
                                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] leading-snug whitespace-nowrap transition-colors ${
                                          isSubActive
                                            ? "bg-[#c5a46d]/20 text-[#dfc89f] font-semibold"
                                            : "text-gray-300 hover:text-white hover:bg-white/5"
                                        }`}
                                      >
                                        <span className="text-[#c5a46d]/80 text-[11px]" aria-hidden="true">
                                          ↳
                                        </span>
                                        <span>{localizeNavTitle(sub.href, sub.title, locale)}</span>
                                      </Link>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <Link
              href="/admission/apply"
              className={`nav-apply whitespace-nowrap shrink-0 !px-3.5 xl:!px-5 !py-2.5 ${
                locale === "bn" ? "!text-[12px] !tracking-normal" : ""
              }`}
            >
              {pick("ADMISSIONS ↗", "ভর্তি ↗")}
            </Link>
          </nav>

          {/* Mobile Controls (Language + Menu Button) */}
          <div className="lg:hidden flex items-center gap-2 shrink-0">
            <LanguageSwitcher variant="header" />
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="text-white text-2xl p-2 focus:outline-none transition-transform active:scale-90"
              aria-label={pick("Toggle navigation", "নেভিগেশন মেনু খুলুন বা বন্ধ করুন")}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#101f32] border-t border-[#c5a46d]/20 px-4 py-5 shadow-2xl max-h-[calc(100vh-105px)] overflow-y-auto">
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
                <small className="text-[#dfc89f] text-[10px] tracking-wider uppercase block truncate">
                  {shortName}
                </small>
              </div>
            </div>

            <div className="flex flex-col space-y-1">
              {nav.map((item) => {
                const itemTitle = localizeNavTitle(item.href, item.title, locale, {
                  allowAdminLinkLabel: true,
                });
                const isExpanded = expandedMenu === item.href;
                const active = isNavActive(item.href);
                return (
                  <div key={item.href} className="border-b border-white/5 pb-1">
                    {item.children && item.children.length > 0 ? (
                      <div>
                        <button
                          type="button"
                          onClick={() => setExpandedMenu(isExpanded ? null : item.href)}
                          aria-expanded={isExpanded}
                          className={`w-full flex items-center justify-between py-2.5 text-sm font-semibold transition-colors ${
                            active ? "text-[#dfc89f]" : "text-white hover:text-[#dfc89f]"
                          }`}
                        >
                          <span>{itemTitle}</span>
                          <span className="text-xs text-[#c5a46d] font-bold px-1">
                            {isExpanded ? "−" : "+"}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="pl-3 pr-2 pb-2.5 pt-1.5 space-y-1 bg-black/25 rounded-lg mb-1.5">
                            {item.children.map((child) => {
                              const isChildExact = pathname === child.href;
                              return (
                                <div key={child.href}>
                                  <Link
                                    href={child.href}
                                    prefetch={false}
                                    onClick={() => setMobileOpen(false)}
                                    className={`block rounded-md px-2.5 py-1.5 text-[13px] leading-snug transition-colors ${
                                      isChildExact
                                        ? "bg-[#c5a46d]/20 text-[#dfc89f] font-semibold"
                                        : "text-gray-200 hover:text-white hover:bg-white/5"
                                    }`}
                                  >
                                    {localizeNavTitle(child.href, child.title, locale, {
                                      allowAdminLinkLabel: true,
                                    })}
                                  </Link>

                                  {child.children && child.children.length > 0 && (
                                    <div className="ml-3.5 mt-0.5 mb-1.5 pl-2.5 border-l border-[#c5a46d]/35 space-y-0.5">
                                      {child.children.map((sub) => {
                                        const isSubActive = pathname === sub.href;
                                        return (
                                          <Link
                                            key={sub.href}
                                            href={sub.href}
                                            prefetch={false}
                                            onClick={() => setMobileOpen(false)}
                                            className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs leading-snug transition-colors ${
                                              isSubActive
                                                ? "bg-[#c5a46d]/20 text-[#dfc89f] font-semibold"
                                                : "text-gray-300 hover:text-white hover:bg-white/5"
                                            }`}
                                          >
                                            <span className="text-[#c5a46d]/80 text-[11px]" aria-hidden="true">
                                              ↳
                                            </span>
                                            <span>{localizeNavTitle(sub.href, sub.title, locale)}</span>
                                          </Link>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`block py-2.5 text-sm font-semibold transition-colors ${
                          active ? "text-[#dfc89f]" : "text-white hover:text-[#dfc89f]"
                        }`}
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
                  className={`nav-apply text-center py-3 w-full ${
                    locale === "bn" ? "!text-xs !tracking-normal" : ""
                  }`}
                >
                  {pick("ADMISSIONS ↗", "অনলাইন ভর্তি ↗")}
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={`btn btn-outline text-center py-2.5 text-xs text-white ${
                    locale === "bn" ? "!tracking-normal !normal-case" : ""
                  }`}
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
