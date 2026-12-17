import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { env } from "@/config/env";
import {
  adminBlockedPrefixes,
  protectedPrefixes,
  roleProtectedPrefixes,
  routes,
} from "@/config/site";

function matches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Route protection (Next.js 16 proxy, formerly middleware).
 * Signed-in pages and role pages redirect to Keycloak sign-in when there is no valid session;
 * a signed-in user without the role is sent home.
 */
export const proxy = auth((request) => {
  const { pathname, search } = request.nextUrl;
  // AUTH_URL, not request.nextUrl.origin: inside Docker the server sees its own address (0.0.0.0), not the browser's.
  const origin = env.authUrl;
  const session = request.auth;

  const roleRule = roleProtectedPrefixes.find((rule) => matches(pathname, rule.prefix));
  const needsSession =
    roleRule !== undefined || protectedPrefixes.some((p) => matches(pathname, p));
  if (!needsSession) {
    return NextResponse.next();
  }

  const signedIn = Boolean(session?.user) && session?.error !== "RefreshTokenError";
  if (!signedIn) {
    const signInUrl = new URL(routes.signIn, origin);
    signInUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  const roles = session?.roles ?? [];
  if (roles.includes("ADMIN") && adminBlockedPrefixes.some((p) => matches(pathname, p))) {
    return NextResponse.redirect(new URL(routes.admin, origin));
  }

  if (roleRule && !roles.includes(roleRule.role)) {
    return NextResponse.redirect(new URL(routes.home, origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/my-learning/:path*",
    "/cart/:path*",
    "/checkout/:path*",
    "/payment/:path*",
    "/orders/:path*",
    "/account/:path*",
    "/learn/:path*",
    "/instructor/:path*",
    "/admin/:path*",
  ],
};
