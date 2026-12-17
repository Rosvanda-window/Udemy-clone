import "server-only";

import { env } from "@/config/env";
import * as admin from "@/mocks/backend/admin";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

import * as live from "./live";

export async function listApplications() {
  if (!env.useMocks) return live.listApplications();
  assertMocks();
  return db().applications.map((a) => {
    const user = db().users.find((u) => u.id === a.userId);
    return { ...a, name: user?.name ?? "Unknown", email: user?.email ?? "" };
  });
}

export async function listReviewCourses() {
  if (!env.useMocks) return live.listReviewCourses();
  assertMocks();
  const categories = new Map(db().categories.map((c) => [c.slug, c.name]));
  return db()
    .courses.filter((c) => c.status !== "DRAFT")
    .map((c) => ({ ...c, categoryName: categories.get(c.categorySlug) ?? c.categorySlug }));
}

export async function listAdminCategories() {
  if (!env.useMocks) return live.listAdminCategories();
  assertMocks();
  return db().categories.map((c) => ({
    ...c,
    courses: db().courses.filter((x) => x.categorySlug === c.slug).length,
  }));
}

export async function listUsers() {
  if (!env.useMocks) return live.listUsers();
  assertMocks();
  // Never pass password fields on to a page.
  return db().users.map(({ id, name, email, roles, headline, createdAt }) => ({
    id,
    name,
    email,
    roles: [...roles],
    headline,
    createdAt,
  }));
}

export async function listOrders() {
  if (!env.useMocks) return live.listOrders();
  assertMocks();
  return db().orders.map((o) => ({ ...o }));
}

/** The writes an admin page makes. Mock mode keeps working through src/mocks/. */
export const adminApi = {
  decideApplication: async (id: string, approve: boolean, reason: string) =>
    env.useMocks
      ? admin.decideApplication(id, approve, reason)
      : live.decideApplication(id, approve, reason),
  decideCourse: async (courseId: string, approve: boolean, reason: string) =>
    env.useMocks
      ? admin.decideCourse(courseId, approve, reason)
      : live.decideCourse(courseId, approve, reason),
  saveCategory: async (id: string | null, name: string) =>
    env.useMocks ? admin.saveCategory(id, name) : live.saveCategory(id, name),
  deleteCategory: async (id: string) =>
    env.useMocks ? admin.deleteCategory(id) : live.deleteCategory(id),
};

/** Enrollments for the overview: the total, and how many happened on each day (`yyyy-MM-dd`, UTC). */
function mockEnrollmentStats() {
  const perDay: Record<string, number> = {};
  for (const { createdAt } of db().enrollments) {
    const day = createdAt.slice(0, 10);
    perDay[day] = (perDay[day] ?? 0) + 1;
  }
  return { total: db().enrollments.length, perDay };
}

/** Everything the overview page counts. */
export async function getOverviewData() {
  const [applications, users, orders, courses, enrollments] = await Promise.all([
    listApplications(),
    listUsers(),
    listOrders(),
    env.useMocks ? Promise.resolve(null) : listReviewCourses(),
    env.useMocks ? Promise.resolve(mockEnrollmentStats()) : live.getEnrollmentStats(30),
  ]);
  return {
    applications,
    users,
    orders,
    courses: courses ?? db().courses.map((c) => ({ ...c })),
    enrollments,
  };
}
