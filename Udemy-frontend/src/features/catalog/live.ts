import "server-only";

import { api } from "@/lib/api-client";
import { type BackendPage, orNull, toPageResult } from "@/lib/api-page";

import type {
  Category,
  CourseDetail,
  CourseLevel,
  CourseRecord,
  CourseSearchParams,
  CourseSummary,
  PageResult,
  Review,
  Section,
} from "./types";

/** course-service `CourseSummaryResponse`. */
export interface ApiCourseSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  instructorId: string;
  instructorName: string;
  categorySlug: string | null;
  categoryName: string | null;
  price: number;
  rating: number;
  reviewCount: number;
  studentCount: number;
  durationSeconds: number;
  lectureCount: number;
  level: CourseLevel;
  language: string;
  thumbnailUrl: string | null;
  status: CourseRecord["status"];
  createdAt: string;
  updatedAt: string;
}

/** course-service `LectureResponse`. */
export interface ApiLecture {
  id: string;
  title: string;
  type: "VIDEO" | "ARTICLE";
  durationSeconds: number;
  freePreview: boolean;
  status: "UPLOADING" | "PROCESSING" | "READY" | "ERROR";
  article: string | null;
  videoName: string | null;
}

/** course-service `SectionResponse`. */
export interface ApiSection {
  id: string;
  title: string;
  lectures: ApiLecture[];
}

/** course-service `CourseDetailResponse`. */
export interface ApiCourseDetail extends ApiCourseSummary {
  description: string | null;
  thumbnailKey: string | null;
  rejectionReason: string | null;
  whatYouWillLearn: string[] | null;
  requirements: string[] | null;
  sections: ApiSection[] | null;
  instructor: {
    name: string;
    headline: string | null;
    bio: string | null;
    avatarUrl: string | null;
    courseCount: number;
    studentCount: number;
  } | null;
  ratingBreakdown: number[] | null;
}

/** learning-service `ReviewResponse`. */
export interface ApiReview {
  id: string;
  authorName: string;
  rating: number;
  text: string | null;
  createdAt: string;
}

/** One description text from the backend becomes the paragraphs the page shows. */
export function paragraphs(text: string | null | undefined): string[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function toSummary(course: ApiCourseSummary): CourseSummary {
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle ?? "",
    instructorName: course.instructorName,
    categorySlug: course.categorySlug ?? "",
    price: Number(course.price ?? 0),
    rating: Number(course.rating ?? 0),
    reviewCount: course.reviewCount ?? 0,
    studentCount: course.studentCount ?? 0,
    durationSeconds: course.durationSeconds ?? 0,
    lectureCount: course.lectureCount ?? 0,
    level: course.level ?? "ALL_LEVELS",
    language: course.language ?? "English",
    thumbnailUrl: course.thumbnailUrl,
    // The backend has no bestseller flag yet.
    bestseller: false,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  };
}

export function toSections(sections: ApiSection[] | null | undefined): Section[] {
  return (sections ?? []).map((section) => ({
    id: section.id,
    title: section.title,
    lectures: section.lectures.map((lecture) => ({
      id: lecture.id,
      title: lecture.title,
      type: lecture.type,
      durationSeconds: lecture.durationSeconds ?? 0,
      freePreview: lecture.freePreview,
      status: lecture.status ?? "READY",
      article: lecture.article ?? undefined,
      videoName: lecture.videoName ?? undefined,
    })),
  }));
}

export function toReview(review: ApiReview): Review {
  return {
    id: review.id,
    authorName: review.authorName,
    rating: review.rating,
    text: review.text ?? "",
    createdAt: review.createdAt,
  };
}

/** A course the instructor or an admin opens: every field the editor needs. */
export function toRecord(course: ApiCourseDetail): CourseRecord {
  return {
    ...toSummary(course),
    instructorId: course.instructorId,
    status: course.status,
    rejectionReason: course.rejectionReason ?? undefined,
    whatYouWillLearn: course.whatYouWillLearn ?? [],
    requirements: course.requirements ?? [],
    description: paragraphs(course.description),
    sections: toSections(course.sections),
    ratingBreakdown: course.ratingBreakdown ?? [0, 0, 0, 0, 0],
  };
}

/** A summary row shown where the page type wants a whole course. */
export function summaryAsRecord(course: ApiCourseSummary): CourseRecord {
  return {
    ...toSummary(course),
    instructorId: course.instructorId,
    status: course.status,
    whatYouWillLearn: [],
    requirements: [],
    description: [],
    sections: [],
    ratingBreakdown: [0, 0, 0, 0, 0],
  };
}

export async function listCategories(): Promise<Category[]> {
  return api.get<Category[]>("/api/v1/categories", { authenticated: false });
}

const HOME_COURSES = 48;

export async function listCourses(): Promise<CourseRecord[]> {
  const page = await api.get<BackendPage<ApiCourseSummary>>("/api/v1/catalog/courses", {
    authenticated: false,
    query: { size: HOME_COURSES, sort: "RELEVANCE" },
  });
  return page.items.map(summaryAsRecord);
}

const REVIEWS_ON_COURSE_PAGE = 10;

async function reviewsOf(courseId: string): Promise<Review[]> {
  try {
    const page = await api.get<BackendPage<ApiReview>>(
      `/api/v1/courses/${courseId}/reviews`,
      { authenticated: false, query: { size: REVIEWS_ON_COURSE_PAGE } },
    );
    return page.items.map(toReview);
  } catch {
    // learning-service being down must not hide the course page.
    return [];
  }
}

export async function getCourse(slug: string): Promise<CourseDetail | null> {
  const course = await orNull(
    api.get<ApiCourseDetail>(`/api/v1/catalog/courses/${encodeURIComponent(slug)}`, {
      authenticated: false,
    }),
  );
  if (!course) return null;
  const record = toRecord(course);
  return {
    ...record,
    instructor: {
      name: course.instructor?.name ?? course.instructorName,
      headline: course.instructor?.headline ?? "",
      bio: course.instructor?.bio ?? "",
      courseCount: Number(course.instructor?.courseCount ?? 0),
      studentCount: Number(course.instructor?.studentCount ?? 0),
    },
    reviews: await reviewsOf(course.id),
  };
}

/** Cart, wishlist and My learning know the slug, so each course is read once. */
export async function getCoursesBySlugs(slugs: string[]): Promise<CourseSummary[]> {
  const found = await Promise.all(
    slugs.map((slug) =>
      orNull(
        api.get<ApiCourseDetail>(`/api/v1/catalog/courses/${encodeURIComponent(slug)}`, {
          authenticated: false,
        }),
      ),
    ),
  );
  return found.flatMap((course) => (course ? [toSummary(course)] : []));
}

const SORTS: Record<CourseSearchParams["sort"], string> = {
  relevance: "RELEVANCE",
  newest: "NEWEST",
  rating: "RATING",
  "price-asc": "PRICE_ASC",
  "price-desc": "PRICE_DESC",
};

export async function searchCourses(
  params: CourseSearchParams,
): Promise<PageResult<CourseSummary>> {
  const page = await api.get<BackendPage<ApiCourseSummary>>("/api/v1/catalog/courses", {
    authenticated: false,
    query: {
      keyword: params.keyword,
      category: params.categorySlug,
      // The backend takes one level and one language, so extra ticks are ignored.
      level: params.levels[0],
      language: params.languages[0],
      priceType: params.priceType ? params.priceType.toUpperCase() : undefined,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      minRating: params.minRating,
      sort: SORTS[params.sort],
      page: Math.max(0, params.page - 1),
      size: params.size,
    },
  });
  const result = toPageResult(page);
  return { ...result, items: result.items.map(toSummary) };
}
