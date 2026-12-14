import { describe, expect, it } from "vitest";

import { formatDuration, formatPrice, formatRating, formatReviewCount } from "@/lib/format";

describe("formatPrice", () => {
  it("formats USD with two decimals", () => {
    expect(formatPrice(12.99)).toBe("$12.99");
    expect(formatPrice(10)).toBe("$10.00");
    expect(formatPrice(1234.5)).toBe("$1,234.50");
  });

  it("shows Free for 0", () => {
    expect(formatPrice(0)).toBe("Free");
    expect(formatPrice("0.00")).toBe("Free");
  });

  it("returns an empty string for missing values", () => {
    expect(formatPrice(null)).toBe("");
    expect(formatPrice(undefined)).toBe("");
    expect(formatPrice("abc")).toBe("");
  });
});

describe("formatRating", () => {
  it("always shows one decimal", () => {
    expect(formatRating(4.567)).toBe("4.6");
    expect(formatRating(4)).toBe("4.0");
    expect(formatRating(null)).toBe("0.0");
  });

  it("clamps to 0..5", () => {
    expect(formatRating(7)).toBe("5.0");
    expect(formatRating(-1)).toBe("0.0");
  });

  it("formats the review count", () => {
    expect(formatReviewCount(1203)).toBe("(1,203)");
  });
});

describe("formatDuration", () => {
  it("uses the short style by default", () => {
    expect(formatDuration(2 * 3600 + 15 * 60)).toBe("2h 15m");
    expect(formatDuration(3600)).toBe("1h");
    expect(formatDuration(45 * 60)).toBe("45m");
    expect(formatDuration(30)).toBe("30s");
  });

  it("supports the clock style", () => {
    expect(formatDuration(245, "clock")).toBe("4:05");
    expect(formatDuration(3725, "clock")).toBe("1:02:05");
  });

  it("treats invalid input as zero", () => {
    expect(formatDuration(-5)).toBe("0s");
    expect(formatDuration(Number.NaN, "clock")).toBe("0:00");
  });
});
