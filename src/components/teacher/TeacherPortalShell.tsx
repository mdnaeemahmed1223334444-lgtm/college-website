"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavNode } from "@/types/navigation";
import { logoutAction } from "@/features/auth/actions";
import { ShinyText } from "@/components/ui/reactbits";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { localizeCollegeName, localizeNavTitle } from "@/lib/i18n/translations";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";

interface TeacherPortalShellProps {
  nav: NavNode[];
  userName?: string;
  collegeName: string;
  shortName: string;
  logoUrl?: string | null;
  children: React.ReactNode;
}

function TeacherNavIcon({
  href,
  className = "h-[18px] w-[18px] shrink-0",
}: {
  href: string;
  className?: string;
}) {
  const h = href.toLowerCase();
  if (h === "/teacher") {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    );
  }
  if (h.includes("/profile")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    );
  }
  if (h.includes("/attendance")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
  }
  if (h.includes("/marks")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    );
  }
  if (h.includes("/whatsapp")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    );
  }
  if (h.includes("/routines") || h.includes("/exam-duties")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    );
  }
  if (h.includes("/students") || h.includes("/classes")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
      </svg>
    );
  }
  if (h.includes("/notices")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    );
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}

export default function TeacherPortalShell({
  nav,
  userName = "Faculty Member",
  collegeName,
  shortName,
  logoUrl,
  children,
}: TeacherPortalShellProps) {
  const pathname = usePathname();
  const { locale, pick } = useLanguage();
  const localizedCollegeName = localizeCollegeName(locale, collegeName);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const item of nav) {
      if (
        item.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))
      ) {
        init[item.href] = true;
      }
    }
    return init;
  });

  const openDrawer = useCallback(() => {
    setDrawerMounted(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setDrawerVisible(true)));
  }, []);

  const closeDrawer = useCallback(() => setDrawerVisible(false), []);

  useEffect(() => {
    if (drawerVisible || !drawerMounted) return;
    const t = setTimeout(() => setDrawerMounted(false), 260);
    return () => clearTimeout(t);
  }, [drawerVisible, drawerMounted]);

  useEffect(() => {
    setIsNavigating(false);
    setDrawerVisible(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerVisible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerVisible, closeDrawer]);

  const handleNavClick = useCallback(
    (href: string) => {
      closeDrawer();
      if (href !== pathname) setIsNavigating(true);
    },
    [closeDrawer, pathname]
  );

  const currentTitle = useMemo(() => {
    for (const item of nav) {
      if (item.children) {
        for (const c of item.children) {
          if (pathname === c.href || pathname.startsWith(c.href + "/")) {
            return localizeNavTitle(c.href, c.title, locale);
          }
        }
      }
      if (pathname === item.href || (item.href !== "/teacher" && pathname.startsWith(item.href + "/"))) {
        return localizeNavTitle(item.href, item.title, locale);
      }
    }
    return pick("Teacher Portal", "শিক্ষক পোর্টাল");
  }, [nav, pathname, locale, pick]);

  const renderLinks = (isMobile = false, isCollapsed = false) => (
    <ul className="space-y-1">
      {nav.map((item) => {
        const itemLabel = localizeNavTitle(item.href, item.title, locale);
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const isExact = pathname === item.href;
        const isChild = Boolean(
          hasChildren &&
            item.children!.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))
        );
        const isActive = isExact || isChild;
        const isExpanded = Boolean(openGroups[item.href]) && !isCollapsed;

        return (
          <li key={item.href}>
            <div className="flex items-center gap-1">
              <Link
                href={item.href}
                prefetch={false}
                title={isCollapsed ? itemLabel : undefined}
                onClick={() => handleNavClick(item.href)}
                className={`group relative flex-1 flex items-center ${
                  isCollapsed ? "justify-center px-2" : "gap-3 px-3"
                } rounded-xl ${
                  isMobile ? "py-2.5 text-sm" : "py-2.5 text-[13px]"
                } font-semibold transition-all duration-200 active:scale-[0.98] ${
                  isExact
                    ? "bg-white/15 text-white shadow-sm ring-1 ring-white/15"
                    : isActive
                    ? "bg-white/10 text-emerald-200 font-bold"
                    : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 rounded-r-full bg-[#c5a46d] transition-all duration-300 ${
                    isActive ? "h-5 opacity-100" : "h-0 opacity-0"
                  }`}
                />
                <TeacherNavIcon
                  href={item.href}
                  className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? "text-[#f3dfb6]" : "text-emerald-300/75 group-hover:text-white"
                  }`}
                />
                {!isCollapsed && <span className="truncate">{itemLabel}</span>}
              </Link>

              {hasChildren && !isCollapsed && (
                <button
                  type="button"
                  onClick={() =>
                    setOpenGroups((prev) => ({ ...prev, [item.href]: !prev[item.href] }))
                  }
                  aria-expanded={isExpanded}
                  aria-label={isExpanded ? `Collapse ${item.title}` : `Expand ${item.title}`}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-emerald-200/75 hover:bg-white/10 hover:text-white active:scale-90 transition cursor-pointer"
                >
                  <svg
                    className={`h-3.5 w-3.5 transition-transform duration-250 ${
                      isExpanded ? "rotate-90 text-[#f3dfb6]" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )}
            </div>

            {hasChildren && !isCollapsed && (
              <div className="sp-accordion" data-open={isExpanded ? "true" : "false"}>
                <div>
                  <ul className="mt-1 ml-5 pl-3 border-l border-emerald-200/20 space-y-0.5 pb-1">
                    {item.children!.map((child) => {
                      const childActive =
                        pathname === child.href || pathname.startsWith(child.href + "/");
                      return (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            prefetch={false}
                            onClick={() => handleNavClick(child.href)}
                            className={`block rounded-lg px-2.5 py-1.5 text-xs transition-all truncate ${
                              childActive
                                ? "bg-[#c5a46d] text-[#052e2b] font-extrabold"
                                : "text-emerald-100/80 hover:bg-white/10 hover:text-white font-medium"
                            }`}
                          >
                            {localizeNavTitle(child.href, child.title, locale)}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="student-portal-root rb-emerald-dots flex min-h-[100dvh] w-full max-w-full bg-[#f6f9f7] text-slate-900 overflow-x-clip">
      {isNavigating && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-[70] h-[3px] bg-emerald-100 overflow-hidden pointer-events-none"
        >
          <div className="sp-top-loader h-full w-1/2 bg-gradient-to-r from-[#c5a46d] via-emerald-500 to-teal-700 rounded-full" />
        </div>
      )}

      {/* ── DEEP FOREST EMERALD DESKTOP SIDEBAR ── */}
      <aside
        className={`sp-sidebar-enter hidden lg:flex lg:flex-col ${
          collapsed ? "lg:w-[78px]" : "lg:w-72"
        } lg:shrink-0 lg:sticky lg:top-0 lg:h-[100dvh] bg-gradient-to-b from-[#042422] via-[#063f38] to-[#064e3b] text-white border-r border-emerald-950/30 shadow-xl z-30 transition-[width] duration-300 ease-out`}
      >
        <div
          className={`flex items-center ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          } py-4 border-b border-white/10 gap-2`}
        >
          <Link
            href="/teacher"
            prefetch={false}
            onClick={() => handleNavClick("/teacher")}
            className={`flex items-center gap-3 min-w-0 ${collapsed ? "hidden" : ""}`}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={shortName}
                className="h-10 w-10 rounded-full object-cover ring-2 ring-[#c5a46d]/75 shrink-0 bg-white"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-white/10 ring-1 ring-[#c5a46d]/60 text-[#f3dfb6] flex items-center justify-center font-serif font-bold text-base shrink-0">
                {shortName.slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-extrabold text-white truncate">
                  {pick(`${shortName} Faculty`, `${shortName} শিক্ষক পোর্টাল`)}
                </p>
                <span className="rounded bg-emerald-400/20 border border-emerald-300/35 px-1.5 py-0.2">
                  <ShinyText text="EDU" tone="emerald" className="text-[9px] font-black uppercase" />
                </span>
              </div>
              <p className="text-[10px] text-emerald-200/75 truncate mt-0.5">{localizedCollegeName}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 border border-white/10 text-emerald-100 hover:bg-white/18 active:scale-90 transition cursor-pointer shrink-0"
          >
            <svg
              className={`h-4 w-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 no-scrollbar" aria-label="Teacher Navigation">
          {renderLinks(false, collapsed)}
        </nav>

        <div className="p-3 border-t border-white/10 bg-black/15">
          {!collapsed && (
            <div className="flex items-center gap-2.5 mb-2.5 px-1">
              <div className="h-8 w-8 rounded-xl bg-[#c5a46d] text-[#052e2b] flex items-center justify-center font-black text-xs shrink-0">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{userName}</p>
                <p className="text-[10px] text-emerald-200 font-semibold">
                  {pick("Faculty Workspace", "শিক্ষক ওয়ার্কস্পেস")}
                </p>
              </div>
            </div>
          )}
          <div className={`flex ${collapsed ? "flex-col" : "items-center"} gap-2`}>
            <Link
              href="/"
              target="_blank"
              className="flex-1 inline-flex items-center justify-center rounded-xl bg-white/10 border border-white/10 px-2.5 py-2 text-[11px] font-bold text-emerald-50 hover:bg-white/18 active:scale-95 transition"
            >
              {collapsed ? "↗" : pick("Website ↗", "ওয়েবসাইট ↗")}
            </Link>
            <form action={logoutAction} className="flex-1">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center rounded-xl bg-rose-500/20 border border-rose-300/30 px-2.5 py-2 text-[11px] font-bold text-rose-100 hover:bg-rose-500/35 active:scale-95 transition cursor-pointer"
              >
                {collapsed ? "⏻" : pick("Logout", "লগআউট")}
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE ── */}
      <div className="flex flex-1 flex-col min-w-0 w-full">
        <header className="sticky top-0 z-30 pt-safe border-b border-emerald-900/10 bg-white/85 backdrop-blur-md shadow-[0_1px_12px_rgba(6,78,59,0.04)]">
          <div className="flex items-center justify-between h-14 sm:h-16 px-3 sm:px-6 lg:px-8 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={openDrawer}
                aria-label="Open faculty menu"
                className="lg:hidden flex items-center justify-center h-10 w-10 -ml-1 rounded-xl text-emerald-950 hover:bg-emerald-50 active:scale-90 transition shrink-0 cursor-pointer"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate leading-tight">
                  {currentTitle}
                </h1>
                <p className="text-[10px] sm:text-xs text-emerald-800/75 truncate hidden sm:block">
                  {localizedCollegeName} • {userName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LanguageSwitcher variant="teacher" />

              <Link
                href="/teacher/whatsapp"
                prefetch={false}
                onClick={() => handleNavClick("/teacher/whatsapp")}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-bold active:scale-95 transition"
              >
                <span>💬</span>
                <span className="hidden sm:inline">{pick("Guide WhatsApp", "গাইড হোয়াটসঅ্যাপ")}</span>
              </Link>
              <Link
                href="/teacher/attendance"
                prefetch={false}
                onClick={() => handleNavClick("/teacher/attendance")}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#064e3b] text-white hover:bg-[#053b2c] text-xs font-bold active:scale-95 transition"
              >
                <span>✓</span>
                <span>{pick("Attendance", "উপস্থিতি")}</span>
              </Link>
              <form action={logoutAction} className="lg:hidden">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 active:scale-95 transition cursor-pointer"
                >
                  {pick("Exit", "লগআউট")}
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full min-w-0 max-w-full px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-portal-main">
          <div key={pathname} className="mx-auto w-full max-w-6xl profile-panel-switch">
            {children}
          </div>
        </main>
      </div>

      {/* ── MOBILE SLIDE-OVER EMERALD DRAWER ── */}
      {drawerMounted && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Teacher navigation menu"
        >
          <div
            onClick={closeDrawer}
            className={`fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity duration-250 ${
              drawerVisible ? "opacity-100" : "opacity-0"
            }`}
          />
          <div
            className={`relative z-10 flex flex-col w-[84vw] max-w-[320px] h-[100dvh] bg-gradient-to-b from-[#042422] via-[#063f38] to-[#064e3b] text-white shadow-2xl pt-safe pb-safe transition-transform duration-250 ease-out ${
              drawerVisible ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-white truncate">
                  {pick(`${shortName} Faculty Portal`, `${shortName} শিক্ষক পোর্টাল`)}
                </p>
                <p className="text-[10px] text-emerald-200 truncate">{userName}</p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white active:scale-90 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-3 no-scrollbar">{renderLinks(true, false)}</nav>

            <div className="p-3 border-t border-white/10 bg-black/20 flex items-center gap-2">
              <Link
                href="/"
                target="_blank"
                className="flex-1 inline-flex items-center justify-center h-11 rounded-xl bg-white/10 text-xs font-bold text-white"
              >
                {pick("Website ↗", "ওয়েবসাইট ↗")}
              </Link>
              <form action={logoutAction} className="flex-1">
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-rose-500/25 border border-rose-300/35 text-xs font-bold text-rose-100 cursor-pointer"
                >
                  {pick("Sign Out", "লগআউট")}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE BOTTOM TAB BAR ── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-emerald-900/10 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(6,78,59,0.06)] pb-safe-nav pt-1.5 px-1.5"
        aria-label="Teacher Mobile Navigation"
      >
        <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
          {[
            { href: "/teacher", label: pick("Home", "হোম"), active: pathname === "/teacher" },
            { href: "/teacher/attendance", label: pick("Attend", "উপস্থিতি"), active: pathname.startsWith("/teacher/attendance") },
            { href: "/teacher/marks", label: pick("Marks", "নম্বর"), active: pathname.startsWith("/teacher/marks") },
            { href: "/teacher/whatsapp", label: pick("WhatsApp", "হোয়াটসঅ্যাপ"), active: pathname.startsWith("/teacher/whatsapp") },
          ].map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={false}
              onClick={() => handleNavClick(tab.href)}
              className={`relative flex flex-col items-center justify-center min-h-[48px] rounded-xl px-1 py-1 transition-all active:scale-90 ${
                tab.active
                  ? "text-emerald-950 bg-emerald-50 font-extrabold"
                  : "text-slate-500 font-semibold"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-emerald-600 transition-all duration-250 ${
                  tab.active ? "w-6 opacity-100" : "w-0 opacity-0"
                }`}
              />
              <TeacherNavIcon
                href={tab.href}
                className={`h-5 w-5 mb-0.5 ${tab.active ? "text-emerald-700 -translate-y-0.5" : "text-slate-400"}`}
              />
              <span className="text-[10px] leading-tight truncate">{tab.label}</span>
            </Link>
          ))}

          <button
            type="button"
            onClick={openDrawer}
            className="flex flex-col items-center justify-center min-h-[48px] rounded-xl px-1 py-1 text-slate-500 font-semibold active:scale-90 transition cursor-pointer"
          >
            <svg className="h-5 w-5 mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="text-[10px] leading-tight">{pick("More", "আরও")}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
