import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { env } from "@/config/env";
import { routes } from "@/config/site";
import { AuthShell, LoginForm } from "@/features/auth";
import { safeCallbackPath } from "@/features/auth/callback-url";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  // These pages exist only for mock mode. With Keycloak, its hosted page is used.
  if (env.authMode !== "mock") redirect(routes.signIn);

  const callbackUrl = safeCallbackPath((await searchParams).callbackUrl);
  const session = await auth();
  if (session?.user && !session.error) redirect(callbackUrl);

  return (
    <AuthShell title="Log in">
      <LoginForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
