/** Filter and sort options, and how they are read from the URL. Safe for client and server. */
import { parseTableQuery, type SearchParamsRecord } from "@/lib/table-query";

import type { CourseLevel, CourseSearchParams } from "./types";

export const PAGE_SIZE = 8;

export const sortOptions: Array<{ value: CourseSearchParams["sort"]; label: string }> = [
  { value: "relevance", label: "Most relevant" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Highest rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

export const levelLabels: Record<CourseLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  ALL_LEVELS: "All levels",
};

export const ratingOptions = [4.5, 4, 3.5] as const;
export const languageOptions = ["English"] as const;

/** URL sort (`field,dir`) for each menu option. */
export const sortParams: Record<CourseSearchParams["sort"], string> = {
  relevance: "",
  newest: "createdAt,desc",
  rating: "rating,desc",
  "price-asc": "price,asc",
  "price-desc": "price,desc",
};

function toNumber(value: string | undefined): number | undefined {
  if (value === undefined || value === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

export function parseSearchParams(
  params: SearchParamsRecord,
  categorySlug?: string,
): CourseSearchParams {
  const query = parseTableQuery(params, { defaultSize: PAGE_SIZE, maxSize: 24 });
  const sortKey = query.sort ? `${query.sort.field},${query.sort.direction}` : "";
  const sort = sortOptions.find((o) => sortParams[o.value] === sortKey)?.value ?? "relevance";
  const price = query.filters.price?.[0];

  return {
    keyword: query.keyword,
    // A category page fixes the category in the path; search takes it from the URL.
    categorySlug: categorySlug ?? query.filters.category?.[0],
    minRating: toNumber(query.filters.rating?.[0]),
    levels: (query.filters.level ?? []).filter((l): l is CourseLevel => l in levelLabels),
    languages: query.filters.language ?? [],
    priceType: price === "free" || price === "paid" ? price : undefined,
    minPrice: toNumber(query.filters.min?.[0]),
    maxPrice: toNumber(query.filters.max?.[0]),
    sort,
    page: query.page,
    size: query.size,
  };
}
