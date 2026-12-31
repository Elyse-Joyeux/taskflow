import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PUBLIC_PATHS as PUBLIC_LIST } from "@/lib/routes";

// Routes that don't require authentication
const PUBLIC_PATHS = new Set(PUBLIC_LIST);
// Signed-in visitors skip these and land in the app instead
const GUEST_ONLY_PATHS = new Set(["/login", "/signup"]);

/**
 * The JWT lives in localStorage (client-side only), so the proxy cannot read
 * it. A cookie set at sign-in tells the proxy a session exists so it can
 * redirect before rendering. The API still verifies the token on every call,
 * and an expired token sends the user back to /login from the client.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get("bw_session")?.value);

  if (PUBLIC_PATHS.has(pathname)) {
    // Keep invite links working: they need the auth form even when signed in.
    const params = request.nextUrl.searchParams;
    if (hasSession && GUEST_ONLY_PATHS.has(pathname) && !params.has("invite") && !params.has("wsinvite")) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next internals, the favicon, and static image files
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
