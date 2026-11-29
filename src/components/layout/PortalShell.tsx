"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavNode } from "@/types/navigation";
import { logoutAction } from "@/features/auth/actions";
import PortalSidebar from "./PortalSidebar";

/** Shared responsive frame for Student / Teacher / Admin areas with full mobile screen optimization. */
export default function PortalShell({
  title,
  nav,
  userName,
  logoutAction: customLogoutAction,
  children,
}: {
  title: string;
  nav: NavNode[];
  userName?: string;
  /** Optional custom logout action. Defaults to the Supabase admin logout. */
  logoutAction?: () => Promise<void>;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const handleLogout = customLogoutAction ?? logoutAction;
  const pathname = usePathname();

  const isStudentPortal = pathname.startsWith("/student");
  const isTeacherPortal = pathname.startsWith("/teacher");

  return (
    <div className="flex min-h-screen flex-col bg-gray-50/50 w-full max-w-full overflow-x-hidden">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-2xs">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {/* Mobile hamburger menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-gray-700 hover:bg-gray-100 lg:hidden transition active:bg-gray-200 shrink-0"
            aria-label="Toggle navigation menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
          <span className="font-extrabold text-gray-900 text-sm sm:text-base truncate">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm shrink-0">
          {userName && (
            <span className="hidden md:inline font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full text-xs">
              👤 {userName}
            </span>
          )}
          <Link
            href="/"
            target="_blank"
            className="font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 text-xs sm:text-sm"
          >
            <span className="hidden xs:inline">Website</span>
            <span className="text-xs">↗</span>
          </Link>
          <form action={handleLogout}>
            <button
              type="submit"
              className="rounded-lg border border-gray-300 bg-white px-2.5 sm:px-3 py-1 text-xs font-bold text-gray-700 hover:bg-gray-50 transition shadow-2xs active:scale-95"
            >
              Logout
            </button>
          </form>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex flex-1 min-w-0 w-full">
        <PortalSidebar
          items={nav}
          portalTitle={title}
          userName={userName}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <main className={`flex-1 w-full min-w-0 max-w-full p-3 sm:p-5 lg:p-8 overflow-x-hidden ${isStudentPortal ? "pb-24 lg:pb-8" : "pb-8"}`}>
          {children}
        </main>
      </div>

      {/* Student Portal Mobile Bottom Navigation Bar */}
      {isStudentPortal && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur-md py-1 px-2 flex justify-around items-center shadow-lg lg:hidden"
          aria-label="Student Mobile Navigation"
        >
          <Link
            href="/student/dashboard"
            className={`flex flex-col items-center py-1 px-2.5 rounded-lg text-[10px] font-bold transition-colors ${
              pathname === "/student/dashboard" || pathname === "/student"
                ? "text-blue-700 font-extrabold"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            <span className="text-lg leading-none mb-0.5">🏠</span>
            <span>Home</span>
          </Link>

          <Link
            href="/student/class-routine"
            className={`flex flex-col items-center py-1 px-2.5 rounded-lg text-[10px] font-bold transition-colors ${
              pathname.includes("/class-routine")
                ? "text-blue-700 font-extrabold"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            <span className="text-lg leading-none mb-0.5">📅</span>
            <span>Routine</span>
          </Link>

          <Link
            href="/student/attendance"
            className={`flex flex-col items-center py-1 px-2.5 rounded-lg text-[10px] font-bold transition-colors ${
              pathname.includes("/attendance")
                ? "text-blue-700 font-extrabold"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            <span className="text-lg leading-none mb-0.5">🪪</span>
            <span>Attendance</span>
          </Link>

          <Link
            href="/student/results"
            className={`flex flex-col items-center py-1 px-2.5 rounded-lg text-[10px] font-bold transition-colors ${
              pathname.includes("/results")
                ? "text-blue-700 font-extrabold"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            <span className="text-lg leading-none mb-0.5">🏆</span>
            <span>Results</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center py-1 px-2.5 rounded-lg text-[10px] font-bold text-gray-500 hover:text-gray-900"
          >
            <span className="text-lg leading-none mb-0.5">☰</span>
            <span>Menu</span>
          </button>
        </nav>
      )}
    </div>
  );
}
