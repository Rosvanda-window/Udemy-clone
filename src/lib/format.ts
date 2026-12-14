const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** `12.99` → `$12.99`; `0` → `Free`. Prices are USD only. */
export function formatPrice(amount: number | string | null | undefined): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (value === null || value === undefined || !Number.isFinite(value)) return "";
  if (value === 0) return "Free";
  return usd.format(value);
}

/** Amounts of money that are not prices: 0 is "$0.00", not "Free". */
export function formatMoney(amount: number): string {
  return usd.format(amount);
}

/** `1 lecture`, `1,200 lectures`. */
export function plural(count: number, word: string): string {
  return `${formatNumber(count)} ${word}${count === 1 ? "" : "s"}`;
}

/** USD amounts are kept to 2 decimals, half-up. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** `4.567` → `4.6` (always one decimal). */
export function formatRating(rating: number | null | undefined): string {
  if (rating === null || rating === undefined || !Number.isFinite(rating)) return "0.0";
  const clamped = Math.min(5, Math.max(0, rating));
  return (Math.round(clamped * 10) / 10).toFixed(1);
}

/** `1203` → `(1,203)` — the review count shown after the stars. */
export function formatReviewCount(count: number): string {
  return `(${integer.format(Math.max(0, Math.round(count)))})`;
}

/** `1203` → `1,203`. */
export function formatNumber(value: number): string {
  return integer.format(value);
}

/**
 * Format a duration given in seconds.
 * - `"short"` (default): `2h 15m`, `45m`, `30s` — course and section lengths.
 * - `"clock"`: `1:02:05`, `4:05` — lecture lengths and the player.
 */
export function formatDuration(totalSeconds: number, style: "short" | "clock" = "short"): string {
  const seconds = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (style === "clock") {
    const ss = String(s).padStart(2, "0");
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${ss}`;
    return `${m}:${ss}`;
  }

  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

/** ISO date → `Dec 10, 2026`. */
export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(date);
}
