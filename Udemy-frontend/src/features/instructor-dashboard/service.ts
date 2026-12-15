import "server-only";

import { env } from "@/config/env";
import { roundMoney } from "@/lib/format";

import { getInstructorSales } from "./api";
import * as live from "./live";

export async function getPerformanceView(instructorId: string) {
  // Live mode reads the numbers order-service has already added up.
  if (!env.useMocks) return live.getPerformanceView();
  const { courses, sales, enrollments, reviews } = await getInstructorSales(instructorId);
  const sum = (values: number[]) => roundMoney(values.reduce((total, v) => total + v, 0));
  const days = Array.from({ length: 30 }, (_, i) =>
    new Date(Date.now() - (29 - i) * 86_400_000).toISOString().slice(0, 10),
  );

  const recent = sales.filter((s) => s.date >= days[0]!);
  const reviewCount = courses.reduce((total, c) => total + c.reviewCount, 0);

  return {
    recentEarnings: sum(recent.map((s) => s.instructorEarning)),
    recentEnrollments: enrollments.filter((e) => e.createdAt.slice(0, 10) >= days[0]!).length,
    reviewCount,
    rating: courses.reduce((t, c) => t + c.rating * c.reviewCount, 0) / Math.max(1, reviewCount),
    reviews: [...reviews]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((r) => ({ ...r, courseTitle: courses.find((c) => c.id === r.courseId)?.title ?? "" })),
    dailyStudents: days.map((date) => ({
      date,
      value: enrollments.filter((e) => e.createdAt.slice(0, 10) === date).length,
    })),
    sharePercent: env.instructorSharePercent,
    students: new Set(enrollments.map((e) => e.userId)).size,
    revenue: sum(sales.map((s) => s.price)),
    earnings: sum(sales.map((s) => s.instructorEarning)),
    daily: days.map((date) => ({
      date,
      value: sum(sales.filter((s) => s.date === date).map((s) => s.instructorEarning)),
    })),
    courses: courses
      .map((course) => {
        const own = sales.filter((s) => s.courseId === course.id);
        return {
          id: course.id,
          title: course.title,
          students: enrollments.filter((e) => e.courseId === course.id).length,
          revenue: sum(own.map((s) => s.price)),
          earnings: sum(own.map((s) => s.instructorEarning)),
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.students - a.students),
  };
}
