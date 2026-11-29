"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavNode } from "@/types/navigation";

function getCategoryIconKey(item: NavNode): string {
  if (item.icon) return item.icon;
  const href = item.href.toLowerCase();
  const title = item.title.toLowerCase();

  if (href === "/admin" || title === "dashboard") return "dashboard";
  if (href.includes("/website") || title.includes("website")) return "website";
  if (href.includes("/students") || title.includes("student")) return "students";
  if (href.includes("/staff") || title.includes("teacher") || title.includes("staff")) return "staff";
  if (href.includes("/academic") || title.includes("academic")) return "academic";
  if (href.includes("/examinations") || title.includes("examination") || title.includes("result")) return "examinations";
  if (href.includes("/attendance") || title.includes("attendance")) return "attendance";
  if (href.includes("/admissions") || title.includes("admission")) return "admissions";
  if (href.includes("/finance") || title.includes("finance") || title.includes("fee")) return "finance";
  if (href.includes("/content") || title.includes("content") || title.includes("notice")) return "content";
  if (href.includes("/communication") || title.includes("communication") || title.includes("email")) return "communication";
  if (href.includes("/library") || title.includes("library") || title.includes("book")) return "library";
  if (href.includes("/approvals") || title.includes("approval") || title.includes("submission")) return "approvals";
  if (href.includes("/reports") || title.includes("report")) return "reports";
  if (href.includes("/users") || title.includes("user") || title.includes("role") || title.includes("permission")) return "users";
  if (href.includes("/settings") || href.includes("/security") || title.includes("setting") || title.includes("security")) return "settings";

  return "default";
}

function CategoryIcon({ iconKey, className = "h-4 w-4 shrink-0" }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case "dashboard":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      );
    case "website":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
        </svg>
      );
    case "students":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
        </svg>
      );
    case "staff":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      );
    case "academic":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      );
    case "examinations":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      );
    case "attendance":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    case "admissions":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      );
    case "finance":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      );
    case "content":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
        </svg>
      );
    case "communication":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      );
    case "library":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
        </svg>
      );
    case "approvals":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      );
    case "reports":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      );
    case "users":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      );
    case "settings":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
      );
  }
}

interface PortalSidebarProps {
  items: NavNode[];
  portalTitle?: string;
  userName?: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function PortalSidebar({
  items,
  portalTitle,
  userName,
  mobileOpen = false,
  onCloseMobile,
}: PortalSidebarProps) {
  const pathname = usePathname();

  // Determine initially expanded menus based on current pathname
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of items) {
      if (item.children && item.children.length > 0) {
        const matchesParent = pathname === item.href || pathname.startsWith(item.href + "/");
        const matchesChild = item.children.some(
          (c) => pathname === c.href || pathname.startsWith(c.href + "/")
        );
        if (matchesParent || matchesChild) {
          initial[item.href] = true;
        }
      }
    }
    return initial;
  });

  // Keep open menus synced when user navigates
  useEffect(() => {
    setOpenMenus((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (item.children && item.children.length > 0) {
          const matches =
            pathname === item.href ||
            pathname.startsWith(item.href + "/") ||
            item.children.some(
              (c) => pathname === c.href || pathname.startsWith(c.href + "/")
            );
          if (matches) {
            next[item.href] = true;
          }
        }
      }
      return next;
    });
  }, [pathname, items]);

  const toggleMenu = (href: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [href]: !prev[href],
    }));
  };

  const handleLinkClick = () => {
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const renderNavList = () => (
    <ul className="space-y-1">
      {items.map((item) => {
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const isExactActive = pathname === item.href;
        const isChildActive = Boolean(
          hasChildren &&
            item.children!.some(
              (c) => pathname === c.href || pathname.startsWith(c.href + "/")
            )
        );
        const isParentActive = isExactActive || isChildActive;
        const isOpen = Boolean(openMenus[item.href]);
        const iconKey = getCategoryIconKey(item);

        return (
          <li key={item.href} className="space-y-0.5">
            <div className="flex items-center group">
              <Link
                href={item.href}
                prefetch={false}
                onClick={handleLinkClick}
                className={`flex-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  isExactActive && !hasChildren
                    ? "bg-blue-600 text-white shadow-xs font-bold"
                    : isParentActive
                    ? "bg-blue-50 text-blue-900 font-bold"
                    : "text-gray-700 hover:bg-gray-200/60 hover:text-gray-900"
                }`}
              >
                <CategoryIcon
                  iconKey={iconKey}
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isExactActive && !hasChildren
                      ? "text-white"
                      : isParentActive
                      ? "text-blue-700"
                      : "text-gray-500 group-hover:text-gray-800"
                  }`}
                />
                <span className="truncate">{item.title}</span>
              </Link>

              {hasChildren && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleMenu(item.href);
                  }}
                  className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 ml-0.5 transition"
                  title={isOpen ? "Collapse submenu" : "Expand submenu"}
                  aria-label={isOpen ? "Collapse submenu" : "Expand submenu"}
                >
                  <svg
                    className={`h-3.5 w-3.5 transform transition-transform duration-200 ${
                      isOpen ? "rotate-90 text-gray-700" : "rotate-0 text-gray-400"
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              )}
            </div>

            {/* Sub-menu children */}
            {hasChildren && isOpen && (
              <ul className="pl-3 pr-1 py-1 space-y-0.5 border-l-2 border-blue-200/80 ml-4 mt-0.5">
                {item.children!.map((child) => {
                  const isChildCurrent =
                    pathname === child.href || pathname.startsWith(child.href + "/");
                  return (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        prefetch={false}
                        onClick={handleLinkClick}
                        className={`block rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                          isChildCurrent
                            ? "bg-blue-600 text-white font-bold shadow-xs"
                            : "text-gray-600 hover:bg-gray-200/60 hover:text-gray-900 font-medium"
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

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <nav className="hidden lg:block w-64 shrink-0 border-r border-gray-200 bg-gray-50/80 p-3 h-[calc(100vh-3.5rem)] sticky top-14 overflow-y-auto">
        {renderNavList()}
      </nav>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Panel */}
      <nav
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white border-r border-gray-200 p-4 shadow-2xl overflow-y-auto lg:hidden transform transition-transform duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-200">
          <div>
            <span className="font-bold text-sm text-gray-900 block">
              {portalTitle || "Navigation Menu"}
            </span>
            {userName && (
              <span className="text-[11px] text-gray-500 font-medium truncate block">
                👤 {userName}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-md transition"
            aria-label="Close menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {renderNavList()}
      </nav>
    </>
  );
}
