"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { NavNode } from "@/types/navigation";
import { logoutAction } from "@/features/auth/actions";
import { ShinyText } from "@/components/ui/reactbits";

interface AdminPortalShellProps {
  nav: NavNode[];
  userName?: string;
  collegeName: string;
  shortName: string;
  logoUrl?: string | null;
  children: React.ReactNode;
}

interface FlatRoute {
  title: string;
  href: string;
  category: string;
  iconKey?: string;
}

function AdminNavIcon({
  iconKey,
  className = "h-[18px] w-[18px] shrink-0",
}: {
  iconKey?: string;
  className?: string;
}) {
  switch (iconKey) {
    case "dashboard":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10-3a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />
        </svg>
      );
    case "website":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
        </svg>
      );
    case "students":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
        </svg>
      );
    case "staff":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case "academic":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      );
    case "examinations":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      );
    case "attendance":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "admissions":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      );
    case "finance":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      );
    case "content":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
        </svg>
      );
    case "communication":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      );
    case "library":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
        </svg>
      );
    case "approvals":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      );
    case "reports":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      );
    case "users":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
        </svg>
      );
    case "settings":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
        </svg>
      );
  }
}

export default function AdminPortalShell({
  nav,
  userName = "Administrator",
  collegeName,
  shortName,
  logoUrl,
  children,
}: AdminPortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const cmdInputRef = useRef<HTMLInputElement | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [isNavigating, setIsNavigating] = useState(false);

  // Smooth mount/unmount mobile drawer state
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of nav) {
      if (
        pathname === item.href ||
        (item.href !== "/admin" && pathname.startsWith(item.href + "/")) ||
        item.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"))
      ) {
        initial[item.href] = true;
      }
    }
    return initial;
  });

  // Flatten all admin routes for Command Palette instant jump
  const flatRoutes = useMemo<FlatRoute[]>(() => {
    const list: FlatRoute[] = [];
    for (const item of nav) {
      list.push({
        title: item.title,
        href: item.href,
        category: "Module",
        iconKey: item.icon,
      });
      if (item.children) {
        for (const child of item.children) {
          list.push({
            title: child.title,
            href: child.href,
            category: item.title,
            iconKey: item.icon,
          });
        }
      }
    }
    return list;
  }, [nav]);

  const cmdMatches = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return flatRoutes.slice(0, 12);
    return flatRoutes
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.href.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [flatRoutes, cmdQuery]);

  // Filtered sidebar nav based on sidebar quick-search
  const filteredNav = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return nav;
    const out: NavNode[] = [];
    for (const item of nav) {
      const parentMatch = item.title.toLowerCase().includes(q);
      const matchingChildren = item.children?.filter((c) =>
        c.title.toLowerCase().includes(q)
      );
      if (parentMatch || (matchingChildren && matchingChildren.length > 0)) {
        out.push({
          ...item,
          children: parentMatch ? item.children : matchingChildren,
        });
      }
    }
    return out;
  }, [nav, sidebarSearch]);

  // Active breadcrumbs
  const breadcrumbs = useMemo(() => {
    for (const item of nav) {
      if (item.children) {
        for (const child of item.children) {
          if (pathname === child.href || pathname.startsWith(child.href + "/")) {
            return { parent: item, currentTitle: child.title };
          }
        }
      }
      if (pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"))) {
        return { parent: null, currentTitle: item.title };
      }
    }
    return { parent: null, currentTitle: "Admin Dashboard" };
  }, [nav, pathname]);

  const openDrawer = useCallback(() => {
    setDrawerMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setDrawerVisible(true));
    });
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerVisible(false);
  }, []);

  useEffect(() => {
    if (drawerVisible || !drawerMounted) return;
    const t = setTimeout(() => setDrawerMounted(false), 260);
    return () => clearTimeout(t);
  }, [drawerVisible, drawerMounted]);

  // Clear loading bar & close drawer on route change
  useEffect(() => {
    setIsNavigating(false);
    setDrawerVisible(false);
    setCmdOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isNavigating) return;
    const t = setTimeout(() => setIsNavigating(false), 6000);
    return () => clearTimeout(t);
  }, [isNavigating]);

  // Keyboard shortcuts: Ctrl+K / Cmd+K for Command Palette, Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        closeDrawer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeDrawer]);

  useEffect(() => {
    if (cmdOpen) {
      setTimeout(() => cmdInputRef.current?.focus(), 40);
    } else {
      setCmdQuery("");
    }
  }, [cmdOpen]);

  // Body scroll lock for mobile drawer
  useEffect(() => {
    if (!drawerVisible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerVisible]);

  const handleNavClick = useCallback(
    (href: string) => {
      closeDrawer();
      if (href !== pathname) {
        setIsNavigating(true);
      }
    },
    [closeDrawer, pathname]
  );

  const toggleGroup = (href: string) => {
    setOpenGroups((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  const renderNavItems = (isMobile = false, collapsed = false) => {
    const hasSearch = sidebarSearch.trim().length > 0;
    return (
      <ul className="space-y-1">
        {filteredNav.map((item) => {
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const isExactActive = pathname === item.href;
          const isChildActive = Boolean(
            hasChildren &&
              item.children!.some(
                (c) => pathname === c.href || pathname.startsWith(c.href + "/")
              )
          );
          const isActive = isExactActive || isChildActive;
          const isExpanded = (hasSearch || Boolean(openGroups[item.href])) && !collapsed;

          return (
            <li key={item.href}>
              <div className="flex items-center gap-1">
                <Link
                  href={item.href}
                  prefetch={false}
                  title={collapsed ? item.title : undefined}
                  onClick={() => handleNavClick(item.href)}
                  className={`group relative flex-1 flex items-center ${
                    collapsed ? "justify-center px-2" : "gap-3 px-3"
                  } rounded-xl ${
                    isMobile ? "py-2.5 text-sm" : "py-2 text-[13px]"
                  } font-semibold transition-all duration-200 active:scale-[0.98] ${
                    isExactActive
                      ? "bg-white/14 text-white shadow-sm ring-1 ring-white/10"
                      : isActive
                      ? "bg-white/8 text-[#f0d9ad] font-bold"
                      : "text-slate-300/90 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  {/* Animated active left gold indicator */}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 rounded-r-full bg-[#c5a46d] transition-all duration-300 ${
                      isActive ? "h-5 opacity-100" : "h-0 opacity-0"
                    }`}
                  />

                  <AdminNavIcon
                    iconKey={item.icon}
                    className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive
                        ? "text-[#dfc89f]"
                        : "text-slate-400 group-hover:text-[#dfc89f]"
                    }`}
                  />

                  {!collapsed && <span className="truncate">{item.title}</span>}
                </Link>

                {hasChildren && !collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.href)}
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? `Collapse ${item.title}` : `Expand ${item.title}`}
                    className={`flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white active:scale-90 transition-all cursor-pointer ${
                      isMobile ? "h-10 w-10" : "h-8 w-8"
                    }`}
                  >
                    <svg
                      className={`h-3.5 w-3.5 transition-transform duration-250 ease-out ${
                        isExpanded ? "rotate-90 text-[#dfc89f]" : ""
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

              {/* Smooth Accordion Submenu */}
              {hasChildren && !collapsed && (
                <div className="sp-accordion" data-open={isExpanded ? "true" : "false"}>
                  <div>
                    <ul className="mt-1 ml-5 pl-3 border-l border-white/15 space-y-0.5 pb-1">
                      {item.children!.map((child) => {
                        const childActive =
                          pathname === child.href || pathname.startsWith(child.href + "/");
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              prefetch={false}
                              onClick={() => handleNavClick(child.href)}
                              className={`block rounded-lg px-2.5 ${
                                isMobile ? "py-2 text-[13px]" : "py-1.5 text-xs"
                              } transition-all duration-150 active:scale-[0.98] truncate ${
                                childActive
                                  ? "bg-[#c5a46d] text-[#0c1829] font-extrabold shadow-xs"
                                  : "text-slate-300/85 hover:bg-white/8 hover:text-white font-medium"
                              }`}
                            >
                              {child.title}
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

        {filteredNav.length === 0 && !collapsed && (
          <li className="px-3 py-6 text-center text-xs text-slate-400">
            No menu items match &ldquo;{sidebarSearch}&rdquo;
          </li>
        )}
      </ul>
    );
  };

  return (
    <div className="student-portal-root rb-arch-grid flex min-h-[100dvh] w-full max-w-full bg-slate-50 text-slate-900 overflow-x-clip">
      {/* Top Route Transition Progress Bar */}
      {isNavigating && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-[70] h-[3px] bg-blue-100/80 overflow-hidden pointer-events-none"
        >
          <div className="sp-top-loader h-full w-1/2 bg-gradient-to-r from-[#c5a46d] via-blue-500 to-[#101f32] rounded-full" />
        </div>
      )}

      {/* ── EXECUTIVE DARK-NAVY COLLAPSIBLE DESKTOP SIDEBAR (>= 1024px) ── */}
      <aside
        className={`sp-sidebar-enter hidden lg:flex lg:flex-col ${
          sidebarCollapsed ? "lg:w-[78px]" : "lg:w-72"
        } lg:shrink-0 lg:sticky lg:top-0 lg:h-[100dvh] bg-gradient-to-b from-[#0b1626] via-[#101f32] to-[#0d1a2c] text-white border-r border-white/10 shadow-xl z-30 transition-[width] duration-300 ease-out`}
      >
        {/* Brand Header */}
        <div
          className={`flex items-center ${
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          } py-4 border-b border-white/10 gap-2`}
        >
          <Link
            href="/admin"
            prefetch={false}
            onClick={() => handleNavClick("/admin")}
            className={`flex items-center gap-3 min-w-0 ${sidebarCollapsed ? "hidden" : ""}`}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={shortName}
                className="h-10 w-10 rounded-full object-cover ring-2 ring-[#c5a46d]/75 shrink-0 bg-white"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-white/10 ring-1 ring-[#c5a46d]/60 text-[#dfc89f] flex items-center justify-center font-serif font-bold text-base shrink-0">
                {shortName.slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-extrabold text-white truncate">{shortName} Admin</p>
                <span className="rounded bg-[#c5a46d]/20 border border-[#c5a46d]/40 px-1.5 py-0.2">
                  <ShinyText text="PRO" tone="gold" className="text-[9px] font-black uppercase" />
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">{collegeName}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/8 border border-white/10 text-slate-300 hover:bg-white/15 hover:text-white active:scale-90 transition-all shrink-0 cursor-pointer"
          >
            <svg
              className={`h-4 w-4 transition-transform duration-300 ${
                sidebarCollapsed ? "rotate-180" : ""
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Sidebar Live Search Box */}
        {!sidebarCollapsed && (
          <div className="px-3 pt-3 pb-1">
            <div className="relative">
              <input
                type="search"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Filter menu..."
                className="admin-dark-input w-full h-9 rounded-xl border pl-8 pr-3 text-xs font-medium transition"
              />
              <svg
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        )}

        {/* Scrollable Navigation */}
        <nav
          className="flex-1 overflow-y-auto px-2.5 py-2.5 no-scrollbar"
          aria-label="Admin Desktop Navigation"
        >
          {renderNavItems(false, sidebarCollapsed)}
        </nav>

        {/* Admin Footer Card */}
        <div className="p-3 border-t border-white/10 bg-black/20">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5 mb-2.5 px-1">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#c5a46d] to-[#9a7b47] text-[#0c1829] flex items-center justify-center font-black text-xs shrink-0">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{userName}</p>
                <p className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Super Admin
                </p>
              </div>
            </div>
          )}

          <div className={`flex ${sidebarCollapsed ? "flex-col" : "items-center"} gap-2`}>
            <Link
              href="/"
              target="_blank"
              title="Open Public Website"
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-white/10 border border-white/10 px-2.5 py-2 text-[11px] font-bold text-slate-200 hover:bg-white/15 hover:text-white active:scale-95 transition-all"
            >
              {sidebarCollapsed ? "↗" : "Website ↗"}
            </Link>
            <form action={logoutAction} className="flex-1">
              <button
                type="submit"
                title="Sign Out"
                className="w-full inline-flex items-center justify-center gap-1 rounded-xl bg-rose-500/20 border border-rose-400/30 px-2.5 py-2 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30 hover:text-white active:scale-95 transition-all cursor-pointer"
              >
                {sidebarCollapsed ? "⏻" : "Logout"}
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE COLUMN ── */}
      <div className="flex flex-1 flex-col min-w-0 w-full">
        {/* Sticky Frosted Executive Topbar */}
        <header className="sticky top-0 z-30 pt-safe border-b border-slate-200/80 bg-white/85 backdrop-blur-md shadow-[0_1px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between h-14 sm:h-16 px-3 sm:px-6 lg:px-8 gap-2">
            {/* Left: Mobile Drawer Button + Breadcrumb */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={openDrawer}
                aria-label="Open admin menu"
                aria-expanded={drawerVisible}
                className="lg:hidden flex items-center justify-center h-10 w-10 -ml-1 rounded-xl text-slate-700 hover:bg-slate-100 active:scale-90 active:bg-slate-200 transition-all shrink-0 cursor-pointer"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <div className="min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                  <Link
                    href="/admin"
                    prefetch={false}
                    onClick={() => handleNavClick("/admin")}
                    className="hover:text-slate-700 transition-colors"
                  >
                    Admin
                  </Link>
                  {breadcrumbs.parent && (
                    <>
                      <span>/</span>
                      <Link
                        href={breadcrumbs.parent.href}
                        prefetch={false}
                        onClick={() => handleNavClick(breadcrumbs.parent!.href)}
                        className="hover:text-slate-700 transition-colors truncate max-w-[160px]"
                      >
                        {breadcrumbs.parent.title}
                      </Link>
                    </>
                  )}
                </div>
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate leading-tight">
                  {breadcrumbs.currentTitle}
                </h1>
              </div>
            </div>

            {/* Right: Command Palette Trigger + Quick Action Pills */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3.5 rounded-xl border border-slate-200 bg-slate-50/90 hover:bg-white hover:border-slate-300 text-xs font-semibold text-slate-500 active:scale-95 transition-all cursor-pointer"
                aria-label="Quick search admin tools"
              >
                <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span className="hidden md:inline">Quick jump...</span>
                <kbd className="hidden md:inline-flex items-center rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-500">
                  ⌘K
                </kbd>
              </button>

              <Link
                href="/admin/students/add"
                prefetch={false}
                onClick={() => handleNavClick("/admin/students/add")}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#101f32] text-white hover:bg-[#1a3354] text-xs font-bold shadow-2xs active:scale-95 transition-all"
              >
                <span>+</span>
                <span>Student</span>
              </Link>

              <Link
                href="/admin/communication/whatsapp"
                prefetch={false}
                onClick={() => handleNavClick("/admin/communication/whatsapp")}
                title="WhatsApp Center"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-bold active:scale-95 transition-all"
              >
                <span>💬</span>
                <span className="hidden xl:inline">WhatsApp</span>
              </Link>

              <form action={logoutAction} className="lg:hidden">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 active:scale-95 transition cursor-pointer"
                >
                  Exit
                </button>
              </form>
            </div>
          </div>
        </header>

        {/* Main Content Canvas with Smooth Route Transition */}
        <main className="flex-1 w-full min-w-0 max-w-full px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-portal-main">
          <div key={pathname} className="mx-auto w-full max-w-7xl profile-panel-switch">
            {children}
          </div>
        </main>
      </div>

      {/* ── ANIMATED MOBILE SLIDE-OVER DRAWER (< 1024px) ── */}
      {drawerMounted && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
        >
          <div
            onClick={closeDrawer}
            className={`fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity duration-250 ease-out ${
              drawerVisible ? "opacity-100" : "opacity-0"
            }`}
          />

          <div
            className={`relative z-10 flex flex-col w-[86vw] max-w-[330px] h-[100dvh] bg-gradient-to-b from-[#0b1626] via-[#101f32] to-[#0d1a2c] text-white shadow-2xl pt-safe pb-safe transition-transform duration-250 ease-out will-change-transform ${
              drawerVisible ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt={shortName}
                    className="h-9 w-9 rounded-full object-cover ring-2 ring-[#c5a46d]/70 shrink-0 bg-white"
                  />
                ) : (
                  <div className="h-9 w-9 rounded-xl bg-white/10 text-[#dfc89f] flex items-center justify-center font-serif font-bold text-sm shrink-0">
                    {shortName.slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white truncate">{shortName} Admin</p>
                  <p className="text-[10px] text-slate-400 truncate">{userName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close admin menu"
                className="flex items-center justify-center h-10 w-10 rounded-xl bg-white/10 text-slate-200 active:scale-90 transition shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Mobile Drawer Search */}
            <div className="px-3 pt-3 pb-1">
              <input
                type="search"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Search admin menu..."
                className="admin-dark-input w-full h-10 rounded-xl border px-3.5 text-base sm:text-xs font-medium"
              />
            </div>

            {/* Scrollable Nav */}
            <nav className="flex-1 overflow-y-auto px-3 py-2.5 no-scrollbar">
              {renderNavItems(true, false)}
            </nav>

            {/* Drawer Footer */}
            <div className="p-3 border-t border-white/10 bg-black/25 flex items-center gap-2">
              <Link
                href="/"
                target="_blank"
                className="flex-1 inline-flex items-center justify-center gap-1 h-11 rounded-xl bg-white/10 border border-white/10 text-xs font-bold text-white active:scale-95 transition"
              >
                Website ↗
              </Link>
              <form action={logoutAction} className="flex-1">
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-rose-500/25 border border-rose-400/35 text-xs font-bold text-rose-100 active:scale-95 transition cursor-pointer"
                >
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE BOTTOM QUICK-NAVIGATION BAR (< 1024px) ── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-safe-nav pt-1.5 px-1.5"
        aria-label="Admin Mobile Bottom Navigation"
      >
        <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
          {[
            { href: "/admin", label: "Home", iconKey: "dashboard", active: pathname === "/admin" },
            {
              href: "/admin/students/list",
              label: "Students",
              iconKey: "students",
              active: pathname.startsWith("/admin/students"),
            },
            {
              href: "/admin/attendance",
              label: "Attendance",
              iconKey: "attendance",
              active: pathname.startsWith("/admin/attendance"),
            },
            {
              href: "/admin/communication/whatsapp",
              label: "WhatsApp",
              iconKey: "communication",
              active: pathname.startsWith("/admin/communication"),
            },
          ].map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={false}
              onClick={() => handleNavClick(tab.href)}
              className={`relative flex flex-col items-center justify-center min-h-[48px] rounded-xl px-1 py-1 transition-all duration-200 active:scale-90 ${
                tab.active
                  ? "text-[#101f32] bg-blue-50/90 font-extrabold"
                  : "text-slate-500 hover:text-slate-800 font-semibold"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-[#c5a46d] transition-all duration-250 ${
                  tab.active ? "w-6 opacity-100" : "w-0 opacity-0"
                }`}
              />
              <AdminNavIcon
                iconKey={tab.iconKey}
                className={`h-5 w-5 mb-0.5 transition-transform duration-200 ${
                  tab.active ? "text-[#101f32] -translate-y-0.5 scale-105" : "text-slate-400"
                }`}
              />
              <span className="text-[10px] leading-tight truncate max-w-full">{tab.label}</span>
            </Link>
          ))}

          <button
            type="button"
            onClick={openDrawer}
            className={`relative flex flex-col items-center justify-center min-h-[48px] rounded-xl px-1 py-1 transition-all duration-200 active:scale-90 cursor-pointer ${
              drawerVisible
                ? "text-[#101f32] bg-blue-50/90 font-extrabold"
                : "text-slate-500 hover:text-slate-800 font-semibold"
            }`}
          >
            <svg className="h-5 w-5 mb-0.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="text-[10px] leading-tight">Menu</span>
          </button>
        </div>
      </nav>

      {/* ── GLOBAL COMMAND PALETTE (⌘K / Quick Jump) ── */}
      {cmdOpen && (
        <div
          className="sp-backdrop-in fixed inset-0 z-[60] flex items-start justify-center bg-slate-950/60 backdrop-blur-[2px] pt-[12vh] px-4"
          onClick={() => setCmdOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Admin Quick Command Search"
        >
          <div
            className="sp-modal-in w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100">
              <svg className="h-5 w-5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && cmdMatches.length > 0) {
                    const target = cmdMatches[0];
                    setCmdOpen(false);
                    setIsNavigating(true);
                    router.push(target.href);
                  }
                }}
                placeholder="Jump to any admin tool (e.g. WhatsApp, Students, Marks, Routine)..."
                className="flex-1 bg-transparent !border-0 !shadow-none text-base sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {cmdMatches.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No admin route found for &ldquo;{cmdQuery}&rdquo;
                </div>
              ) : (
                cmdMatches.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      if (item.href !== pathname) setIsNavigating(true);
                      router.push(item.href);
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-100 active:scale-[0.99] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#101f32]/8 text-[#101f32] shrink-0">
                        <AdminNavIcon iconKey={item.iconKey} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">{item.category}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-400 shrink-0">↵</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
