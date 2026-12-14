import { routes } from "@/config/site";
import { hasRole, type Role } from "@/lib/roles";

/** Only same-site paths, to avoid open redirects. */
export function safeCallbackPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  try {
    const base = "http://local.invalid";
    const url = new URL(raw, base);
    if (url.origin !== base || url.pathname.startsWith("//")) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

/** Where to go after logging in. Admins start in the admin area. */
export function landingPath(roles: readonly Role[], callbackPath: string): string {
  if (!hasRole(roles, "ADMIN")) return callbackPath;
  const adminPage = /^\/admin($|[/?#])/.test(callbackPath);
  return adminPage ? callbackPath : routes.admin;
}
