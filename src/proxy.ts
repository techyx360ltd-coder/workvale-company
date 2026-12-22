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
  "/careers",
];

/**
 * Hosts serving only the public careers site, where `/{slug}/{vacancyId}`
 * maps to this app's `/careers/{slug}/{vacancyId}`. Comma-separated.
 */
const CAREERS_HOSTS = (process.env.CAREERS_HOSTS ?? "careers.workvalehq.com")
  .split(",")
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean);

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/** Public host as the visitor typed it (nginx forwards it; nextUrl may be 127.0.0.1). */
function requestHost(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();
}

function isCareersHost(request: NextRequest) {
  const host = requestHost(request).split(":")[0];
  return CAREERS_HOSTS.includes(host) || host === "careers.localhost";
}

function careersHost(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/_next/")) return NextResponse.next();

  // Canonical links on this host have no /careers prefix.
  if (pathname === "/careers" || pathname.startsWith("/careers/")) {
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
      request.nextUrl.protocol.replace(":", "");
    const target = new URL(
      `${pathname.slice("/careers".length) || "/"}${search}`,
      `${proto}://${requestHost(request)}`,
    );
    return NextResponse.redirect(target, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/careers" : `/careers${pathname}`;
  url.search = search;
  return NextResponse.rewrite(url);
}

export function proxy(request: NextRequest) {
  if (isCareersHost(request)) return careersHost(request);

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
