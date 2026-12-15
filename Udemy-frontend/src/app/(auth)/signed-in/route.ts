import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/auth";
import { landingPath, safeCallbackPath } from "@/features/auth/callback-url";

/** Where Keycloak logins return to: sends each role to its landing page. */
export async function GET(request: NextRequest) {
  const session = await auth();
  const path = safeCallbackPath(request.nextUrl.searchParams.get("callbackUrl"));
  const target = landingPath(session?.roles ?? [], path);
  return NextResponse.redirect(new URL(target, request.nextUrl.origin));
}
