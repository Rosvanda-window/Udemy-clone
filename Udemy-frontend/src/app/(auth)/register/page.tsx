import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { env } from "@/config/env";
import { routes } from "@/config/site";
import { AuthShell, RegisterForm } from "@/features/auth";
import { safeCallbackPath } from "@/features/auth/callback-url";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create your account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  // These pages exist only for mock mode. With Keycloak, its hosted page is used.
  if (env.authMode !== "mock") redirect(routes.signIn);

  const callbackUrl = safeCallbackPath((await searchParams).callbackUrl);
  if (await getCurrentUser()) redirect(callbackUrl);

  return (
    <AuthShell title="Create your account">
      <RegisterForm callbackUrl={callbackUrl} />
    </AuthShell>
  );
}
