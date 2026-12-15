import { describe, expect, it } from "vitest";

import { parseSearchParams } from "./filters";

describe("parseSearchParams", () => {
  it("reads filters and sort from the URL", () => {
    const params = parseSearchParams({
      q: " java ",
      level: ["BEGINNER", "NOPE"],
      rating: "4.5",
      price: "free",
      sort: "price,asc",
      page: "2",
    });
    expect(params).toMatchObject({
      keyword: "java",
      levels: ["BEGINNER"],
      minRating: 4.5,
      priceType: "free",
      sort: "price-asc",
      page: 2,
    });
  });

  it("falls back to safe defaults", () => {
    const params = parseSearchParams({ sort: "nope,desc", price: "cheap", min: "-3", page: "0" });
    expect(params).toMatchObject({ sort: "relevance", page: 1, levels: [] });
    expect(params.priceType).toBeUndefined();
    expect(params.minPrice).toBeUndefined();
  });

  it("takes the category from the path first, then from the URL", () => {
    expect(parseSearchParams({ category: "design" }).categorySlug).toBe("design");
    expect(parseSearchParams({ category: "design" }, "business").categorySlug).toBe("business");
    expect(parseSearchParams({}).categorySlug).toBeUndefined();
  });
});
