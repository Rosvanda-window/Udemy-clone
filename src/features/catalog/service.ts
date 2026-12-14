import "server-only";

import { getCart } from "@/features/cart/api";
import { getResumeList } from "@/features/learning/service";
import { getWishlist } from "@/features/wishlist/api";
import type { SearchParamsRecord } from "@/lib/table-query";

import { getCourse, listCategories, listCourses, searchCourses } from "./api";
import { parseSearchParams } from "./filters";
import type { CourseSummary } from "./types";

/** What a signed-in learner sees on top of the home page. */
async function getLearnerHome(userId: string, courses: Awaited<ReturnType<typeof listCourses>>) {
  const [resume, cart, wishlist] = await Promise.all([
    getResumeList(userId),
    getCart(userId),
    getWishlist(userId),
  ]);
  const enrolled = new Set(resume.map((item) => item.course.id));
  const interests = new Set(resume.map((item) => item.course.categorySlug));
  const inCart = new Set(cart.map((c) => c.id));
  const wished = new Set(wishlist.map((c) => c.id));
  // Subjects the learner already studies come first, then the best rated.
  const recommended = courses
    .filter((c) => !enrolled.has(c.id) && c.instructorId !== userId)
    .sort(
      (a, b) =>
        Number(interests.has(b.categorySlug)) - Number(interests.has(a.categorySlug)) ||
        b.rating - a.rating ||
        b.reviewCount - a.reviewCount,
    )
    .slice(0, 12);
  return { resume, recommended, enrolled, inCart, wished };
}

export async function getHomeView(userId?: string) {
  const [categories, courses] = await Promise.all([listCategories(), listCourses()]);
  const newest = [...courses].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
  const topRated = [...courses]
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    .slice(0, 12);
  const byCategory = categories
    .map((category) => ({
      category,
      courses: courses.filter((c: CourseSummary) => c.categorySlug === category.slug),
    }))
    .filter((row) => row.courses.length > 0);
  const sample = courses.find((c) => c.price === 0);

  return {
    learner: userId ? await getLearnerHome(userId, courses) : null,
    categories: categories.map((category) => ({
      ...category,
      courseCount: courses.filter((c) => c.categorySlug === category.slug).length,
    })),
    newest,
    topRated,
    byCategory,
    featured: sample ? await getCourse(sample.slug) : null,
  };
}

export async function getSearchView(searchParams: SearchParamsRecord, categorySlug?: string) {
  const params = parseSearchParams(searchParams, categorySlug);
  const [categories, result] = await Promise.all([listCategories(), searchCourses(params)]);
  const category = categories.find((c) => c.slug === params.categorySlug) ?? null;
  return { params, result, category, categories };
}

export async function getCourseView(slug: string) {
  const found = await getCourse(slug);
  if (!found) return null;
  // The public page gets ready lectures only, and content only for free previews.
  const course = {
    ...found,
    sections: found.sections.map((section) => ({
      ...section,
      lectures: section.lectures
        .filter((l) => (l.status ?? "READY") === "READY")
        .map((l) => (l.freePreview ? l : { ...l, article: undefined, videoUrl: undefined })),
    })),
  };
  const categories = await listCategories();
  const lectures = course.sections.flatMap((s) => s.lectures);
  return {
    course,
    category: categories.find((c) => c.slug === course.categorySlug) ?? null,
    videoSeconds: lectures
      .filter((l) => l.type === "VIDEO")
      .reduce((sum, l) => sum + l.durationSeconds, 0),
    articleCount: lectures.filter((l) => l.type === "ARTICLE").length,
    lectureCount: lectures.length,
  };
}
