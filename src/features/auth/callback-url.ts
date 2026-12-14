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
