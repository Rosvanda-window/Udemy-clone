import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/auth";
import { env } from "@/config/env";
import { landingPath, safeCallbackPath } from "@/features/auth/callback-url";

/** Where Keycloak logins return to: sends each role to its landing page. */
export async function GET(request: NextRequest) {
  const session = await auth();
  const path = safeCallbackPath(request.nextUrl.searchParams.get("callbackUrl"));
  const target = landingPath(session?.roles ?? [], path);
  // AUTH_URL, not request.nextUrl.origin: inside Docker the server sees its own address (0.0.0.0), not the browser's.
  return NextResponse.redirect(new URL(target, env.authUrl));
}
