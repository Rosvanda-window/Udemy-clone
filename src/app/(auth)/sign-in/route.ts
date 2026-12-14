import { NextResponse, type NextRequest } from "next/server";

import { signIn } from "@/auth";
import { env } from "@/config/env";
import { safeCallbackPath } from "@/features/auth/callback-url";

/**
 * Single entry point for logging in. Auth.js redirects here too (pages.signIn).
 * AUTH_MODE=mock opens the local /login or /register page. Otherwise this starts the
 * Keycloak login; `?register=1` opens Keycloak's registration form (`prompt=create`).
 */
export async function GET(request: NextRequest) {
  const redirectTo = safeCallbackPath(request.nextUrl.searchParams.get("callbackUrl"));
  const register = request.nextUrl.searchParams.get("register") === "1";

  if (env.authMode === "mock") {
    const url = new URL(register ? "/register" : "/login", request.nextUrl.origin);
    url.searchParams.set("callbackUrl", redirectTo);
    return NextResponse.redirect(url);
  }

  // signIn throws a redirect to Keycloak. Roles are only known afterwards, so /signed-in
  // picks the landing page.
  await signIn(
    "keycloak",
    { redirectTo: `/signed-in?callbackUrl=${encodeURIComponent(redirectTo)}` },
    register ? { prompt: "create" } : undefined,
  );
  return new Response(null, { status: 204 });
}
