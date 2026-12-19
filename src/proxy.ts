import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Non-secret marker the API sets next to the httpOnly session cookies. It only
 * decides redirects; the API still authenticates every request. The API must
 * set COOKIE_DOMAIN when it runs on a different subdomain from this app, or
 * the marker is invisible here.
 */
const SESSION_MARKER = "wv_company_session";

const PUBLIC_PATHS = [
  "/login",
  "/set-password",
  "/forgot-password",
  "/reset-password",
  "/onboarding",
];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_MARKER);

  if (pathname === "/") {
    return NextResponse.redirect(
      new URL(hasSession ? "/dashboard" : "/login", request.url),
    );
  }

  if (isPublic(pathname) || hasSession) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|gif|txt|xml|woff2?)$).*)",
  ],
};
