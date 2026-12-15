import "server-only";

import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

export async function getInstructorSales(instructorId: string) {
  assertMocks();
  const courses = db().courses.filter((c) => c.instructorId === instructorId);
  const ids = new Set(courses.map((c) => c.id));
  const sales = db()
    .orders.filter((o) => o.status === "PAID")
    .flatMap((o) =>
      o.items
        .filter((i) => i.instructorId === instructorId)
        .map((i) => ({ ...i, date: o.createdAt.slice(0, 10) })),
    );
  const enrollments = db().enrollments.filter((e) => ids.has(e.courseId));
  const reviews = db().reviews.filter((r) => ids.has(r.courseId));
  return { courses, sales, enrollments, reviews };
}
