"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavNode } from "@/types/navigation";

export interface StudentShellUser {
  fullName: string;
  studentCode: string;
  batchName?: string;
  roll?: number;
  studyGroup?: string;
  photoUrl?: string | null;
}

interface StudentPortalShellProps {
  nav: NavNode[];
  student: StudentShellUser;
  collegeName: string;
  shortName: string;
  logoUrl?: string | null;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}

function StudentNavIcon({ href, className = "h-5 w-5 shrink-0" }: { href: string; className?: string }) {
  const h = href.toLowerCase();
  if (h === "/student" || h === "/student/dashboard") {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    );
  }
  if (h.includes("/profile")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    );
  }
  if (h.includes("/id-card")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
      </svg>
    );
  }
  if (h.includes("/class-routine")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    );
  }
  if (h.includes("/exam-schedule")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>
    );
  }
  if (h.includes("/results")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    );
  }
  if (h.includes("/attendance")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
  }
  if (h.includes("/fees")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    );
  }
  if (h.includes("/notices")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    );
  }
  if (h.includes("/performance")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    );
  }
  if (h.includes("/library")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    );
  }
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  );
}

export default function StudentPortalShell({
  nav,
  student,
  collegeName,
  shortName,
  logoUrl,
  logoutAction,
  children,
}: StudentPortalShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of nav) {
      if (item.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))) {
        initial[item.href] = true;
      }
    }
    return initial;
  });

  // Close mobile drawer automatically on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Lock body scroll while drawer is open + close on Escape key
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  // Derive current screen title for mobile & desktop top bar
  const currentTitle = useMemo(() => {
    for (const item of nav) {
      if (item.children) {
        for (const child of item.children) {
          if (pathname === child.href || pathname.startsWith(child.href + "/")) {
            return child.title;
          }
        }
      }
      if (
        pathname === item.href ||
        (item.href === "/student" && pathname === "/student/dashboard") ||
        (item.href !== "/student" && pathname.startsWith(item.href + "/"))
      ) {
        return item.title;
      }
    }
    return "Student Portal";
  }, [nav, pathname]);

  const toggleGroup = (href: string) => {
    setOpenGroups((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  const isHomeActive = pathname === "/student" || pathname === "/student/dashboard";

  const renderSidebarLinks = (isMobile = false) => (
    <ul className="space-y-1">
      {nav.map((item) => {
        const targetHref = item.href === "/student" ? "/student/dashboard" : item.href;
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const isExactActive =
          pathname === targetHref ||
          (item.href === "/student" && pathname === "/student");
        const isChildActive = Boolean(
          hasChildren &&
            item.children!.some(
              (c) => pathname === c.href || pathname.startsWith(c.href + "/")
            )
        );
        const isActive = isExactActive || isChildActive;
        const isExpanded = Boolean(openGroups[item.href]);

        return (
          <li key={item.href}>
            <div className="flex items-center gap-1">
              <Link
                href={targetHref}
                prefetch={false}
                onClick={() => setDrawerOpen(false)}
                className={`flex-1 flex items-center gap-3 rounded-xl px-3 ${
                  isMobile ? "py-3 text-sm" : "py-2.5 text-[13px]"
                } font-semibold transition-all active:scale-[0.98] ${
                  isExactActive
                    ? "bg-[#101f32] text-white shadow-sm"
                    : isActive
                    ? "bg-blue-50 text-blue-900 font-bold"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <StudentNavIcon
                  href={item.href}
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isExactActive
                      ? "text-[#dfc89f]"
                      : isActive
                      ? "text-blue-700"
                      : "text-slate-400"
                  }`}
                />
                <span className="truncate">{item.title}</span>
              </Link>

              {hasChildren && (
                <button
                  type="button"
                  onClick={() => toggleGroup(item.href)}
                  aria-label={isExpanded ? `Collapse ${item.title}` : `Expand ${item.title}`}
                  className={`flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition ${
                    isMobile ? "h-11 w-11" : "h-9 w-9"
                  }`}
                >
                  <svg
                    className={`h-4 w-4 transition-transform duration-200 ${
                      isExpanded ? "rotate-90 text-slate-700" : ""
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

            {hasChildren && isExpanded && (
              <ul className="mt-1 ml-5 pl-3 border-l-2 border-slate-200 space-y-1">
                {item.children!.map((child) => {
                  const childActive =
                    pathname === child.href || pathname.startsWith(child.href + "/");
                  return (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        prefetch={false}
                        onClick={() => setDrawerOpen(false)}
                        className={`block rounded-lg px-3 ${
                          isMobile ? "py-2.5 text-sm" : "py-1.5 text-xs"
                        } transition-colors ${
                          childActive
                            ? "bg-blue-600 text-white font-bold shadow-2xs"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                        }`}
                      >
                        {child.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );

  const renderStudentMiniCard = () => (
    <Link
      href="/student/profile"
      prefetch={false}
      onClick={() => setDrawerOpen(false)}
      className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#101f32] via-[#172c46] to-[#1e3a5f] p-3 text-white shadow-sm hover:opacity-95 transition-all duration-200 hover:shadow-md active:scale-[0.985]"
    >
      {student.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={student.photoUrl}
          alt={student.fullName}
          className="h-11 w-11 rounded-xl object-cover ring-2 ring-[#c5a46d]/70 shrink-0 bg-white/10"
        />
      ) : (
        <div className="h-11 w-11 rounded-xl bg-white/15 ring-2 ring-[#c5a46d]/70 flex items-center justify-center font-black text-base text-[#dfc89f] shrink-0">
          {student.fullName.charAt(0).toUpperCase()}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-extrabold text-white truncate">{student.fullName}</p>
        <p className="text-[11px] font-mono text-blue-200 truncate">{student.studentCode}</p>
        {(student.batchName || student.roll) && (
          <p className="text-[10px] text-[#dfc89f] font-semibold truncate mt-0.5">
            {student.batchName}
            {student.roll ? ` • Roll #${student.roll}` : ""}
          </p>
        )}
      </div>
    </Link>
  );

  return (
    <div className="student-portal-root flex min-h-[100dvh] w-full max-w-full bg-slate-50 text-slate-900 overflow-x-clip">
      {/* ── DESKTOP SIDEBAR (PC >= 1024px) ── */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-[100dvh] border-r border-slate-200/80 bg-white z-30">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-100">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={shortName}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[#c5a46d]/50 shrink-0 bg-white"
            />
          ) : (
            <div className="h-10 w-10 rounded-xl bg-[#101f32] text-[#c5a46d] flex items-center justify-center font-serif font-bold text-base shrink-0">
              {shortName.slice(0, 2)}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#101f32] truncate leading-tight">
              {shortName} Student Portal
            </p>
            <p className="text-[10px] text-slate-500 truncate mt-0.5">{collegeName}</p>
          </div>
        </div>

        {/* Mini Profile Card */}
        <div className="p-3 border-b border-slate-100">{renderStudentMiniCard()}</div>

        {/* Scrollable Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Student Desktop Navigation">
          {renderSidebarLinks(false)}
        </nav>

        {/* Desktop Footer Actions */}
        <div className="p-3 border-t border-slate-100 flex items-center gap-2 bg-slate-50/70">
          <Link
            href="/"
            target="_blank"
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <span>Website</span>
            <span>↗</span>
          </Link>
          <form action={logoutAction} className="flex-1">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
            >
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* ── MAIN COLUMN (TOP BAR + PAGE CONTENT) ── */}
      <div className="flex flex-1 flex-col min-w-0 w-full">
        {/* Sticky Frosted Top Header (Notch/Safe-Area Aware) */}
        <header className="sticky top-0 z-30 pt-safe border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="flex items-center justify-between h-14 sm:h-16 px-3 sm:px-6 lg:px-8 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Mobile & Tablet Menu Button (44px touch target) */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                className="lg:hidden flex items-center justify-center h-10 w-10 -ml-1 rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition shrink-0"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              {/* Mobile Crest */}
              {logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={shortName}
                  className="lg:hidden h-8 w-8 rounded-full object-cover ring-1 ring-slate-200 shrink-0 bg-white"
                />
              )}

              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate leading-tight">
                  {currentTitle}
                </h1>
                <p className="text-[10px] sm:text-xs text-slate-500 truncate hidden sm:block">
                  {collegeName} • {student.studentCode}
                </p>
              </div>
            </div>

            {/* Right Quick Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <Link
                href="/student/id-card"
                prefetch={false}
                title="Digital Student ID Card"
                className="inline-flex items-center gap-1.5 h-9 sm:h-9 px-2.5 sm:px-3 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 text-xs font-bold transition active:scale-95"
              >
                <StudentNavIcon href="/student/id-card" className="h-4 w-4" />
                <span className="hidden xs:inline sm:inline">ID Card</span>
              </Link>

              <Link
                href="/student/notices"
                prefetch={false}
                title="Notices & Announcements"
                className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 transition active:scale-95"
                aria-label="Notices"
              >
                <StudentNavIcon href="/student/notices" className="h-4 w-4" />
              </Link>

              {/* Avatar Shortcut to Profile on Mobile/Tablet */}
              <Link
                href="/student/profile"
                prefetch={false}
                className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-full overflow-hidden ring-2 ring-slate-200 hover:ring-blue-400 transition shrink-0"
                aria-label="My Profile"
              >
                {student.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={student.photoUrl}
                    alt={student.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-[#101f32] text-[#dfc89f] text-xs font-black">
                    {student.fullName.charAt(0).toUpperCase()}
                  </span>
                )}
              </Link>

              {/* Desktop Sign Out */}
              <form action={logoutAction} className="hidden lg:block">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Logout
                </button>
              </form>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full min-w-0 max-w-full px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-portal-main">
          <div key={pathname} className="mx-auto w-full max-w-6xl profile-panel-switch">
            {children}
          </div>
        </main>
      </div>

      {/* ── MOBILE & TABLET SLIDE-OVER DRAWER ── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Student navigation menu"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative z-10 flex flex-col w-[84vw] max-w-[320px] h-[100dvh] bg-white shadow-2xl pt-safe pb-safe">
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt={shortName}
                    className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                  />
                ) : (
                  <div className="h-9 w-9 rounded-xl bg-[#101f32] text-[#c5a46d] flex items-center justify-center font-serif font-bold text-sm shrink-0">
                    {shortName.slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#101f32] truncate">{shortName} Portal</p>
                  <p className="text-[10px] text-slate-500 truncate">{collegeName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="flex items-center justify-center h-10 w-10 rounded-xl text-slate-500 hover:bg-slate-100 active:bg-slate-200 transition shrink-0"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Student Card */}
            <div className="p-3 border-b border-slate-100">{renderStudentMiniCard()}</div>

            {/* Links */}
            <nav className="flex-1 overflow-y-auto px-3 py-3">{renderSidebarLinks(true)}</nav>

            {/* Drawer Footer */}
            <div className="p-3 border-t border-slate-100 bg-slate-50 flex items-center gap-2">
              <Link
                href="/"
                target="_blank"
                className="flex-1 inline-flex items-center justify-center gap-1 h-11 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 active:scale-95 transition"
              >
                Website ↗
              </Link>
              <form action={logoutAction} className="flex-1">
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 active:scale-95 transition"
                >
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── iOS & ANDROID NATIVE-STYLE BOTTOM TAB BAR (< 1024px) ── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-slate-200/90 bg-white/95 backdrop-blur-lg shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-safe-nav pt-1.5 px-1.5"
        aria-label="Student Mobile Bottom Navigation"
      >
        <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
          {[
            {
              href: "/student/dashboard",
              label: "Home",
              iconHref: "/student/dashboard",
              active: isHomeActive,
            },
            {
              href: "/student/class-routine",
              label: "Routine",
              iconHref: "/student/class-routine",
              active: pathname.includes("/class-routine"),
            },
            {
              href: "/student/attendance",
              label: "Attendance",
              iconHref: "/student/attendance",
              active: pathname.includes("/attendance"),
            },
            {
              href: "/student/results",
              label: "Results",
              iconHref: "/student/results",
              active: pathname.includes("/results"),
            },
          ].map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={false}
              className={`flex flex-col items-center justify-center min-h-[48px] rounded-xl px-1 py-1 transition-all active:scale-95 ${
                tab.active
                  ? "text-[#101f32] bg-blue-50/90 font-extrabold"
                  : "text-slate-500 hover:text-slate-800 font-semibold"
              }`}
            >
              <StudentNavIcon
                href={tab.iconHref}
                className={`h-5 w-5 mb-0.5 ${tab.active ? "text-blue-700" : "text-slate-400"}`}
              />
              <span className="text-[10px] leading-tight truncate max-w-full">{tab.label}</span>
            </Link>
          ))}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`flex flex-col items-center justify-center min-h-[48px] rounded-xl px-1 py-1 transition-all active:scale-95 ${
              drawerOpen
                ? "text-[#101f32] bg-blue-50/90 font-extrabold"
                : "text-slate-500 hover:text-slate-800 font-semibold"
            }`}
          >
            <svg className="h-5 w-5 mb-0.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="text-[10px] leading-tight">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
