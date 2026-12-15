import { describe, expect, it } from "vitest";

import {
  parseTableQuery,
  serializeTableQuery,
  tableQueryHref,
  toApiParams,
  updateTableQuery,
} from "@/lib/table-query";

describe("parseTableQuery", () => {
  it("uses defaults for an empty query", () => {
    expect(parseTableQuery(new URLSearchParams())).toEqual({
      page: 1,
      size: 12,
      sort: undefined,
      keyword: undefined,
      filters: {},
    });
  });

  it("reads page, size, sort, keyword and filters", () => {
    const query = parseTableQuery(
      new URLSearchParams(
        "page=3&size=24&sort=price,desc&q=%20java%20&level=BEGINNER&level=ADVANCED",
      ),
    );
    expect(query).toEqual({
      page: 3,
      size: 24,
      sort: { field: "price", direction: "desc" },
      keyword: "java",
      filters: { level: ["BEGINNER", "ADVANCED"] },
    });
  });

  it("accepts a Next.js searchParams record", () => {
    const query = parseTableQuery({ page: "2", category: ["design", "business"], empty: "" });
    expect(query.page).toBe(2);
    expect(query.filters).toEqual({ category: ["design", "business"] });
  });

  it("rejects invalid values and applies limits", () => {
    const query = parseTableQuery(new URLSearchParams("page=-1&size=999&sort=hack,asc"), {
      maxSize: 50,
      sortFields: ["price", "rating"],
      defaultSort: { field: "rating", direction: "desc" },
    });
    expect(query.page).toBe(1);
    expect(query.size).toBe(50);
    expect(query.sort).toEqual({ field: "rating", direction: "desc" });
  });

  it("only reads allowed filter keys", () => {
    const query = parseTableQuery(new URLSearchParams("level=BEGINNER&utm_source=x"), {
      filterKeys: ["level"],
    });
    expect(query.filters).toEqual({ level: ["BEGINNER"] });
  });
});

describe("serializeTableQuery", () => {
  it("leaves out defaults", () => {
    expect(serializeTableQuery({ page: 1, size: 12, filters: {} }).toString()).toBe("");
  });

  it("round-trips a parsed query", () => {
    const search = "q=java&level=BEGINNER&sort=price%2Casc&size=24&page=2";
    const parsed = parseTableQuery(new URLSearchParams(search));
    expect(serializeTableQuery(parsed).toString()).toBe(search);
  });

  it("builds hrefs", () => {
    expect(tableQueryHref("/search", { keyword: "sql", page: 2 })).toBe("/search?q=sql&page=2");
    expect(tableQueryHref("/search", {})).toBe("/search");
  });
});

describe("updateTableQuery", () => {
  const base = parseTableQuery(new URLSearchParams("page=4&q=java"));

  it("resets to page 1 when filters change", () => {
    expect(updateTableQuery(base, { keyword: "python" }).page).toBe(1);
  });

  it("keeps the requested page when only the page changes", () => {
    expect(updateTableQuery(base, { page: 5 }).page).toBe(5);
  });
});

describe("toApiParams", () => {
  it("converts to Spring's 0-based pages", () => {
    const query = parseTableQuery(new URLSearchParams("page=2&sort=price,asc&level=BEGINNER"));
    expect(toApiParams(query)).toEqual({
      page: "1",
      size: "12",
      sort: "price,asc",
      level: "BEGINNER",
    });
  });
});
