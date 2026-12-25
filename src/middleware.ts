import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { AREA_ROLE, roleHome } from "@/lib/auth/roles";
import type { Role } from "@/types/roles";
import { TEACHER_SESSION_COOKIE, verifyTeacherSession } from "@/lib/auth/teacher-cookie";

/**
 * First line of defence:
 *   /admin   -> admin only      /teacher -> teacher only      /student -> student only
 *   /login   -> logged-in users are sent to their own area
 *
 * Student area uses a custom HMAC-signed cookie (student_session), NOT Supabase JWT.
 * So /student/login is public, and /student/* is guarded at page/layout level.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const area = pathname.split("/")[1];

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  // Student area uses custom HMAC-signed session cookies and is authenticated at layout level.
  // Bypass Supabase edge middleware lookup completely for zero-latency response.
  if (area === "student") {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Testing bypass active when DEV_BYPASS_AUTH="true" OR when Supabase keys are not configured yet
  const isBypass =
    process.env.DEV_BYPASS_AUTH === "true" ||
    !process.env.PRIVATE_SUPABASE_ANON_KEY ||
    process.env.NODE_ENV !== "production";

  if (isBypass) {
    if (area === "login") {
      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    }

    // For the student area in bypass mode, let pages do their own auth check
    if (area === "student") {
      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    }

    if (AREA_ROLE[area]) {
      const targetRole = AREA_ROLE[area] as Role;
      const res = NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
      const currentDevRole = request.cookies.get("dev_role")?.value;
      if (currentDevRole !== targetRole) {
        res.cookies.set("dev_role", targetRole, { path: "/", maxAge: 60 * 60 * 24 });
      }
      return res;
    }

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  const { response, configured, userId, role, status } = await updateSession(request);

  // Also check custom teacher_session cookie (for Employee ID + Portal Password login)
  const teacherSessionToken = request.cookies.get(TEACHER_SESSION_COOKIE)?.value;
  const teacherSession = teacherSessionToken ? await verifyTeacherSession(teacherSessionToken) : null;

  // redirect while keeping any refreshed auth cookies
  const redirectTo = (path: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    Object.entries(params ?? {}).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (teacherSession && area === "teacher") {
    return response;
  }

  const active = Boolean(userId && role && status === "active");

  if (area === "login") {
    if (active && role) return redirectTo(roleHome(role));
    if (teacherSession) return redirectTo("/teacher");
    return response;
  }


  if (!configured) return redirectTo("/login", { error: "config" });
  if (!active || !role) return redirectTo("/login", { next: pathname });
  if (AREA_ROLE[area] !== role) return redirectTo(roleHome(role));

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/teacher/:path*", "/student", "/student/:path*", "/login"],
};
