import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const locales = ["en", "ar", "es", "fr", "it", "zh", "de", "pl", "cs"] as const;
type Locale = (typeof locales)[number];

function getLocale(pathname: string): Locale | null {
  const segment = pathname.split("/")[1];
  return locales.includes(segment as Locale) ? segment as Locale : null;
}

function removeLocale(pathname: string, locale: Locale) {
  const stripped = pathname.slice(locale.length + 1).replace(/^\/+/, "");
  return stripped ? `/${stripped}` : "/";
}

function shouldSkip(pathname: string) {
  return pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    /\/[^/]+\.[^/]+$/.test(pathname);
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (shouldSkip(pathname)) {
    return NextResponse.next();
  }

  const locale = getLocale(pathname);

  if (locale) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-alpnile-locale", locale);
    requestHeaders.set("x-alpnile-public-path", pathname);
    const rewrittenUrl = request.nextUrl.clone();
    rewrittenUrl.pathname = removeLocale(pathname, locale);
    const response = NextResponse.rewrite(rewrittenUrl, { request: { headers: requestHeaders } });
    response.cookies.set("alpnile-locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return response;
  }

  const savedLocale = request.cookies.get("alpnile-locale")?.value;
  if (savedLocale && locales.includes(savedLocale as Locale) && savedLocale !== "en") {
    const localizedUrl = request.nextUrl.clone();
    localizedUrl.pathname = `/${savedLocale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(localizedUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/:path*",
};
