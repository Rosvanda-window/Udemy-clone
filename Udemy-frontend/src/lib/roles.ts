/** Keycloak realm roles (realm `elearning`). */
export const ROLES = ["LEARNER", "INSTRUCTOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function hasRole(roles: readonly Role[] | undefined | null, role: Role): boolean {
  return Array.isArray(roles) && roles.includes(role);
}

/** Decode a JWT payload without verifying it (the gateway verifies tokens). */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const json: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return typeof json === "object" && json !== null ? (json as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Realm roles from `realm_access.roles` in a Keycloak access token (unknown roles dropped). */
export function rolesFromAccessToken(accessToken: string | undefined): Role[] {
  if (!accessToken) return [];
  const payload = decodeJwtPayload(accessToken);
  const realmAccess = payload?.realm_access;
  if (typeof realmAccess !== "object" || realmAccess === null) return [];
  const roles = (realmAccess as { roles?: unknown }).roles;
  return Array.isArray(roles) ? roles.filter(isRole) : [];
}
