import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { JWT } from "next-auth/jwt";
import Keycloak from "next-auth/providers/keycloak";

import { env } from "@/config/env";
import { routes } from "@/config/site";
import { rolesFromAccessToken, type Role } from "@/lib/roles";
import { findDemoUser, findMockUser } from "@/mocks/users";

declare module "next-auth" {
  interface User {
    roles?: Role[];
  }
  interface Session {
    accessToken?: string;
    /** Access token expiry, epoch milliseconds. */
    accessTokenExpires?: number;
    /** Used only for Keycloak federated logout (`id_token_hint`). */
    idToken?: string;
    roles: Role[];
    error?: "RefreshTokenError";
    user: { id: string } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    accessTokenExpires?: number;
    refreshToken?: string;
    idToken?: string;
    roles?: Role[];
    error?: "RefreshTokenError";
    /** Set for AUTH_MODE=mock sessions, which have no tokens. */
    mock?: boolean;
  }
}

/** Refresh this many ms before the access token really expires. */
const EXPIRY_MARGIN_MS = 30_000;

interface KeycloakTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  id_token?: string;
}

async function refreshAccessToken(token: JWT): Promise<JWT> {
  if (!token.refreshToken) {
    return { ...token, error: "RefreshTokenError" };
  }
  try {
    const response = await fetch(`${env.keycloakIssuer}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: env.keycloakClientId,
        client_secret: env.keycloakClientSecret,
        refresh_token: token.refreshToken,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      return { ...token, error: "RefreshTokenError" };
    }
    const refreshed = (await response.json()) as KeycloakTokenResponse;
    return {
      ...token,
      accessToken: refreshed.access_token,
      accessTokenExpires: Date.now() + refreshed.expires_in * 1000,
      // Keycloak may rotate the refresh token; keep the old one if it doesn't.
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      idToken: refreshed.id_token ?? token.idToken,
      roles: rolesFromAccessToken(refreshed.access_token),
      error: undefined,
    };
  } catch {
    return { ...token, error: "RefreshTokenError" };
  }
}

/** AUTH_MODE=mock: test accounts from src/mocks/users.ts. Never use this on a deployed server. */
const mockProvider = Credentials({
  credentials: { email: {}, password: {}, demo: {} },
  authorize(credentials) {
    const demo = findDemoUser(String(credentials?.demo ?? ""));
    const user = demo ?? findMockUser(String(credentials?.email ?? ""));
    if (!user) return null;
    if (!demo && user.password !== credentials?.password) return null;
    return { id: user.id, name: user.name, email: user.email, roles: [...user.roles] };
  },
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  // AUTH_KEYCLOAK_ID, AUTH_KEYCLOAK_SECRET and AUTH_KEYCLOAK_ISSUER are read from the environment.
  providers: [env.authMode === "mock" ? mockProvider : Keycloak({ checks: ["pkce", "state"] })],
  session: { strategy: "jwt" },
  trustHost: true,
  pages: {
    signIn: routes.signIn,
  },
  events: {
    /**
     * The first call to /users/me creates the profile and writes the `user.registered` event
     * (the welcome notification). Do it right after sign-in, so it does not wait for a profile page visit.
     * It is safe to repeat: the event is written once per person.
     */
    async signIn({ account }) {
      if (env.useMocks || env.authMode === "mock" || !account?.access_token) return;
      try {
        await fetch(`${env.apiGatewayUrl}/api/v1/users/me`, {
          headers: { Authorization: `Bearer ${account.access_token}` },
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        // The profile is created on the next call to /users/me instead.
      }
    },
  },
  callbacks: {
    async jwt({ token, account, user }) {
      if (account?.provider === "credentials") {
        return { ...token, sub: user.id, roles: user.roles ?? [], mock: true };
      }
      if (token.mock) {
        // A mock session must stop working as soon as the app is switched to Keycloak.
        return env.authMode === "mock"
          ? token
          : { ...token, roles: [], error: "RefreshTokenError" };
      }
      // First sign-in: copy tokens from the Keycloak response.
      if (account) {
        const expiresAt = account.expires_at
          ? account.expires_at * 1000
          : Date.now() + (account.expires_in ?? 300) * 1000;
        return {
          ...token,
          // Auth.js makes up a new user id on every OAuth login. Keep Keycloak's own id (`sub`).
          sub: account.providerAccountId,
          accessToken: account.access_token,
          accessTokenExpires: expiresAt,
          refreshToken: account.refresh_token,
          idToken: account.id_token,
          roles: rolesFromAccessToken(account.access_token),
          error: undefined,
        };
      }
      if (token.accessTokenExpires && Date.now() < token.accessTokenExpires - EXPIRY_MARGIN_MS) {
        return token;
      }
      return refreshAccessToken(token);
    },
    async session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.accessToken = token.accessToken;
      session.accessTokenExpires = token.accessTokenExpires;
      session.idToken = token.idToken;
      session.roles = token.roles ?? [];
      session.error = token.error;
      return session;
    },
  },
});
