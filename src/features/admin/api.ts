import "server-only";

import * as admin from "@/mocks/backend/admin";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

export async function listApplications() {
  assertMocks();
  return db().applications.map((a) => {
    const user = db().users.find((u) => u.id === a.userId);
    return { ...a, name: user?.name ?? "Unknown", email: user?.email ?? "" };
  });
}

export async function listReviewCourses() {
  assertMocks();
  const categories = new Map(db().categories.map((c) => [c.slug, c.name]));
  return db()
    .courses.filter((c) => c.status !== "DRAFT")
    .map((c) => ({ ...c, categoryName: categories.get(c.categorySlug) ?? c.categorySlug }));
}

export async function listAdminCategories() {
  assertMocks();
  return db().categories.map((c) => ({
    ...c,
    courses: db().courses.filter((x) => x.categorySlug === c.slug).length,
  }));
}

export async function listUsers() {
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
  assertMocks();
  return db().orders.map((o) => ({ ...o }));
}

export const adminApi = admin;

/** Everything the overview page counts. */
export async function getOverviewData() {
  const [applications, users, orders] = await Promise.all([
    listApplications(),
    listUsers(),
    listOrders(),
  ]);
  return {
    applications,
    users,
    orders,
    courses: db().courses.map((c) => ({ ...c })),
    enrollments: db().enrollments.map(({ createdAt }) => ({ createdAt })),
  };
}
