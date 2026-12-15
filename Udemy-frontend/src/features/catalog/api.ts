import "server-only";

import { env } from "@/config/env";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

import * as live from "./live";

import type {
  Category,
  CourseDetail,
  CourseRecord,
  CourseSearchParams,
  CourseSummary,
  PageResult,
} from "./types";

/** USE_MOCKS=true reads src/mocks/, otherwise every call goes to the gateway. */
function published() {
  return db().courses.filter((c) => c.status === "PUBLISHED");
}

export async function listCategories(): Promise<Category[]> {
  if (!env.useMocks) return live.listCategories();
  assertMocks();
  return db().categories;
}

export async function listCourses(): Promise<CourseRecord[]> {
  if (!env.useMocks) return live.listCourses();
  assertMocks();
  return published();
}

function toDetail(course: CourseRecord): CourseDetail {
  const teacher = db().users.find((u) => u.id === course.instructorId);
  const own = published().filter((c) => c.instructorId === course.instructorId);
  return {
    ...course,
    instructor: {
      name: course.instructorName,
      headline: teacher?.headline ?? "",
      bio: teacher?.bio ?? "",
      courseCount: own.length,
      studentCount: own.reduce((sum, c) => sum + c.studentCount, 0),
    },
    reviews: db().reviews.filter((r) => r.courseId === course.id),
  };
}

/** Any status: the caller decides who may see an unpublished course. */
export async function getCourse(slug: string): Promise<CourseDetail | null> {
  if (!env.useMocks) return live.getCourse(slug);
  assertMocks();
  const course = db().courses.find((c) => c.slug === slug);
  return course ? toDetail(course) : null;
}

/** Mock mode only: the public catalog has no "many courses by id" endpoint. */
export async function getCoursesByIds(ids: string[]): Promise<CourseSummary[]> {
  assertMocks();
  return ids.flatMap((id) => db().courses.find((c) => c.id === id) ?? []);
}

export async function searchCourses(
  params: CourseSearchParams,
): Promise<PageResult<CourseSummary>> {
  if (!env.useMocks) return live.searchCourses(params);
  assertMocks();
  const words = params.keyword?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
  const categoryName = (slug: string) => db().categories.find((c) => c.slug === slug)?.name ?? "";

  const matches = published().filter((course) => {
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
