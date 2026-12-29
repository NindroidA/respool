import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isShortId, labelPath, shortIdFromPath } from "@/lib/spool-labels";

const AUTH_PAGES = ["/login", "/register"];
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/spools",
  "/boxes",
  "/prints",
  "/calculator",
  "/settings",
  "/admin",
  "/profile",
  "/presets",
  "/labels",
  "/reorder",
  "/s/",
];

// Remembers which label was scanned while someone signs in
const SCANNED_LABEL_COOKIE = "respool.scanned-label";

export function proxy(request: NextRequest) {
  const sessionCookie =
    request.cookies.get("better-auth.session_token") ||
    request.cookies.get("Secure-better-auth.session_token") ||
    request.cookies.get("__Secure-better-auth.session_token");
  const { pathname } = request.nextUrl;

  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  if (isProtected && !sessionCookie) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    const shortId = shortIdFromPath(pathname);
    if (shortId) {
      response.cookies.set(SCANNED_LABEL_COOKIE, shortId, {
        httpOnly: true,
        sameSite: "lax",
        secure: request.nextUrl.protocol === "https:",
        path: "/",
        maxAge: 10 * 60,
      });
    }
    return response;
  }

  // Every way of signing in ends on /dashboard, so continue to the label here
  const scannedLabel = request.cookies.get(SCANNED_LABEL_COOKIE)?.value;
  if (pathname === "/dashboard" && scannedLabel && isShortId(scannedLabel)) {
    const response = NextResponse.redirect(
      new URL(labelPath(scannedLabel), request.url),
    );
    response.cookies.delete(SCANNED_LABEL_COOKIE);
    return response;
  }

  if (isAuthPage && sessionCookie) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|public).*)"],
};
