import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { env } from "@/config/env";
import { routes } from "@/config/site";
import { AuthShell, LoginForm } from "@/features/auth";
import { landingPath, safeCallbackPath } from "@/features/auth/callback-url";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  // These pages exist only for mock mode. With Keycloak, its hosted page is used.
  if (env.authMode !== "mock") redirect(routes.signIn);

  const callbackUrl = safeCallbackPath((await searchParams).callbackUrl);
  const user = await getCurrentUser();
  if (user) redirect(landingPath(user.roles, callbackUrl));

  return (
    <AuthShell title="Log in">
      <LoginForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
