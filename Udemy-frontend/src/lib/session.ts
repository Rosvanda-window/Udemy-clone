import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { env } from "@/config/env";
import { routes } from "@/config/site";
import { getProfile as getLiveProfile } from "@/features/account/live";
import type { Role } from "@/lib/roles";
import { findUserById, syncKeycloakUser } from "@/mocks/users";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  image: string | null;
}

/** Live mode: the saved profile photo (a temporary link). Read once per request; null on any failure. */
const liveAvatarUrl = cache(async (): Promise<string | null> => {
  try {
    return (await getLiveProfile()).avatarUrl;
  } catch {
    return null;
  }
});

/** The signed-in user, or null. Roles come from the session, as they would from Keycloak. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  if (!session?.user || session.error === "RefreshTokenError") return null;
  let profile = env.useMocks ? findUserById(session.user.id) : undefined;
  // A mock account created before a server restart no longer exists.
  if (env.authMode === "mock" && !profile) return null;
  if (env.useMocks && env.authMode === "keycloak") {
    profile = syncKeycloakUser({
      id: session.user.id,
      name: session.user.name ?? session.user.email ?? "Learner",
      email: session.user.email ?? "",
      roles: session.roles,
    });
  }
  const savedPhoto = env.useMocks ? null : await liveAvatarUrl();
  return {
    id: session.user.id,
    name: profile?.name ?? session.user.name ?? session.user.email ?? "Learner",
    email: profile?.email ?? session.user.email ?? "",
    roles: session.roles,
    image: profile?.avatarUrl ?? savedPhoto ?? session.user.image ?? null,
  };
}

export async function requireUser(callbackUrl = "/"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`${routes.signIn}?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

/** For buying and learning writes: admin accounts can't do these. */
export async function requireLearner(callbackUrl = "/"): Promise<CurrentUser> {
  const user = await requireUser(callbackUrl);
  if (user.roles.includes("ADMIN")) redirect(routes.admin);
  return user;
}

export async function requireRole(role: Role, callbackUrl = "/"): Promise<CurrentUser> {
  const user = await requireUser(callbackUrl);
  // Admins don't teach, even if the account also has the instructor role.
  if (role === "INSTRUCTOR" && user.roles.includes("ADMIN")) redirect(routes.admin);
  if (!user.roles.includes(role)) redirect(routes.home);
  return user;
}
