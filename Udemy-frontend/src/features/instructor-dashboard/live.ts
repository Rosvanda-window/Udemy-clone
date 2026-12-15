import "server-only";

import { type ApiReview } from "@/features/catalog/live";
import { getTaughtCourses } from "@/features/instructor-studio/live";
import { env } from "@/config/env";
import { api } from "@/lib/api-client";
import type { BackendPage } from "@/lib/api-page";
import { roundMoney } from "@/lib/format";

/** order-service `DashboardService.Summary`. */
interface ApiSummary {
  totalStudents: number;
  totalSales: number;
  totalRevenue: number;
  totalEarnings: number;
}

/** order-service `DashboardService.CourseSales`. */
interface ApiCourseSales {
  courseId: string;
  title: string;
  students: number;
  sales: number;
  revenue: number;
  earnings: number;
}

/** order-service `DashboardService.DailySales`. */
interface ApiDailySales {
  date: string;
  sales: number;
  revenue: number;
  earnings: number;
}

const DAYS = 30;

/**
 * order-service already adds the sales up, so the live dashboard uses its
 * numbers instead of counting single orders.
 */
export async function getPerformanceView() {
  const [summary, perCourse, overTime, courses] = await Promise.all([
    api.get<ApiSummary>("/api/v1/instructor/dashboard/summary"),
    api.get<ApiCourseSales[]>("/api/v1/instructor/dashboard/courses"),
    api.get<ApiDailySales[]>("/api/v1/instructor/dashboard/sales-over-time", {
      query: { days: DAYS },
    }),
    getTaughtCourses(),
  ]);

  const days = Array.from({ length: DAYS }, (_, i) =>
    new Date(Date.now() - (DAYS - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  );
  const byDate = new Map(overTime.map((row) => [row.date, row]));
  const sum = (values: number[]) => roundMoney(values.reduce((total, value) => total + value, 0));

  const reviewCount = courses.reduce((total, course) => total + course.reviewCount, 0);
  const titleOf = new Map(courses.map((course) => [course.id, course.title]));

  // learning-service keeps the reviews, one call per course.
  const reviewLists = await Promise.all(
    courses.map((course) =>
      api
        .get<BackendPage<ApiReview>>(`/api/v1/courses/${course.id}/reviews`, {
          authenticated: false,
          query: { size: 5 },
        })
        .then((page) =>
          page.items.map((review) => ({
            id: review.id,
            authorName: review.authorName,
            rating: review.rating,
            text: review.text ?? "",
            createdAt: review.createdAt,
            courseId: course.id,
          })),
        )
        .catch(() => []),
    ),
  );

  return {
    recentEarnings: sum(overTime.map((row) => Number(row.earnings ?? 0))),
    // A paid sale is one new student; free enrolments are not counted here yet.
    recentEnrollments: overTime.reduce((total, row) => total + Number(row.sales ?? 0), 0),
    reviewCount,
    rating:
      courses.reduce((total, course) => total + course.rating * course.reviewCount, 0) /
      Math.max(1, reviewCount),
    reviews: reviewLists
      .flat()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((review) => ({ ...review, courseTitle: titleOf.get(review.courseId) ?? "" })),
    dailyStudents: days.map((date) => ({
      date,
      value: Number(byDate.get(date)?.sales ?? 0),
    })),
    sharePercent: env.instructorSharePercent,
    students: Number(summary.totalStudents ?? 0),
    revenue: Number(summary.totalRevenue ?? 0),
    earnings: Number(summary.totalEarnings ?? 0),
    daily: days.map((date) => ({
      date,
      value: Number(byDate.get(date)?.earnings ?? 0),
    })),
    courses: perCourse
      .map((row) => ({
        id: row.courseId,
        title: row.title,
        students: Number(row.students ?? 0),
        revenue: Number(row.revenue ?? 0),
        earnings: Number(row.earnings ?? 0),
      }))
      .sort((a, b) => b.revenue - a.revenue || b.students - a.students),
  };
}
