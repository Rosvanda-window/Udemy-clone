import "server-only";

import { env } from "@/config/env";
import { mockCategories, mockCourseDetail, mockCourses } from "@/mocks/catalog";

import type {
  Category,
  CourseDetail,
  CourseSearchParams,
  CourseSummary,
  PageResult,
} from "./types";

/** The gateway calls arrive with ticket T3.4; until then only mock mode works. */
function assertMocks(): void {
  if (!env.useMocks) {
    throw new Error("The catalog API is not connected yet. Set USE_MOCKS=true in .env.local.");
  }
}

export async function listCategories(): Promise<Category[]> {
  assertMocks();
  return mockCategories;
}

export async function listCourses(): Promise<CourseSummary[]> {
  assertMocks();
  return mockCourses;
}

export async function getCourse(slug: string): Promise<CourseDetail | null> {
  assertMocks();
  const course = mockCourses.find((c) => c.slug === slug);
  return course ? mockCourseDetail(course) : null;
}

export async function searchCourses(
  params: CourseSearchParams,
): Promise<PageResult<CourseSummary>> {
  assertMocks();
  const words = params.keyword?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
  const categoryName = (slug: string) => mockCategories.find((c) => c.slug === slug)?.name ?? "";

  const matches = mockCourses.filter((course) => {
    const haystack =
      `${course.title} ${course.subtitle} ${course.instructorName} ${categoryName(course.categorySlug)}`.toLowerCase();
    return (
      words.every((word) => haystack.includes(word)) &&
      (!params.categorySlug || course.categorySlug === params.categorySlug) &&
      (params.minRating === undefined || course.rating >= params.minRating) &&
      (params.levels.length === 0 || params.levels.includes(course.level)) &&
      (params.languages.length === 0 || params.languages.includes(course.language)) &&
      (params.priceType !== "free" || course.price === 0) &&
      (params.priceType !== "paid" || course.price > 0) &&
      (params.minPrice === undefined || course.price >= params.minPrice) &&
      (params.maxPrice === undefined || course.price <= params.maxPrice)
    );
  });

  const compare: Record<
    CourseSearchParams["sort"],
    (a: CourseSummary, b: CourseSummary) => number
  > = {
    relevance: (a, b) => b.studentCount - a.studentCount,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
  };
  matches.sort(compare[params.sort]);

  const totalPages = Math.max(1, Math.ceil(matches.length / params.size));
  const page = Math.min(params.page, totalPages);
  return {
    items: matches.slice((page - 1) * params.size, page * params.size),
    total: matches.length,
    page,
    totalPages,
  };
}
