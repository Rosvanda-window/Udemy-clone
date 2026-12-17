import "server-only";

import {
  type ApiCourseDetail,
  type ApiCourseSummary,
  summaryAsRecord,
  toRecord,
} from "@/features/catalog/live";
import type { CourseStatus } from "@/features/catalog/types";
import { env } from "@/config/env";
import { api } from "@/lib/api-client";
import { type BackendPage, readAllPages } from "@/lib/api-page";
import { roundMoney } from "@/lib/format";
import { isRole, type Role } from "@/lib/roles";

import { type ApiApplication, toApplication } from "@/features/account/live";

/** user-service `UserSummaryResponse`. */
interface ApiUserSummary {
  id: string;
  name: string;
  email: string;
  headline: string | null;
  createdAt: string;
  /** From Keycloak. Empty if Keycloak did not answer. */
  roles?: string[];
}

/** learning-service `AdminEnrollmentController.Stats`. */
interface ApiEnrollmentStats {
  total: number;
  perDay: Array<{ date: string; count: number }>;
}

/** order-service `OrderResponse`. */
export interface ApiOrder {
  id: string;
  orderNumber: string;
  status: "PENDING_PAYMENT" | "PAID" | "CANCELLED";
  total: number;
  paymentId: string | null;
  userId: string;
  buyerName: string | null;
  buyerEmail: string | null;
  createdAt: string;
  paidAt: string | null;
  items: Array<{ courseId: string; title: string; price: number }>;
}

export async function listApplications() {
  const items = await readAllPages<ApiApplication>((page, size) =>
    api.get<BackendPage<ApiApplication>>("/api/v1/instructor-applications", {
      query: { page, size },
    }),
  );
  return items.map((application) => ({
    ...toApplication(application),
    name: application.name ?? "Unknown",
    email: application.email ?? "",
  }));
}

/** Everything an admin reviews. DRAFT courses are the instructor's private work. */
const REVIEWABLE: CourseStatus[] = ["IN_REVIEW", "PUBLISHED", "REJECTED", "UNPUBLISHED"];

export async function listReviewCourses() {
  const lists = await Promise.all(
    REVIEWABLE.map((status) =>
      readAllPages<ApiCourseSummary>((page, size) =>
        api.get<BackendPage<ApiCourseSummary>>("/api/v1/admin/courses", {
          query: { status, page, size },
        }),
      ),
    ),
  );
  return lists.flat().map((course) => ({
    ...summaryAsRecord(course),
    categoryName: course.categoryName ?? course.categorySlug ?? "",
  }));
}

/** The review page opens one course with its whole curriculum. */
export async function getReviewCourse(courseId: string) {
  const course = await api.get<ApiCourseDetail>(`/api/v1/admin/courses/${courseId}`);
  return toRecord(course);
}

export async function listAdminCategories() {
  const categories = await api.get<Array<{ id: string; slug: string; name: string }>>(
    "/api/v1/categories",
    { authenticated: false },
  );
  // course-service has no per-category count, so this counts published courses.
  const counts = await Promise.all(
    categories.map((category) =>
      api
        .get<BackendPage<ApiCourseSummary>>("/api/v1/catalog/courses", {
          authenticated: false,
          query: { category: category.slug, size: 1 },
        })
        .then((page) => page.totalItems)
        .catch(() => 0),
    ),
  );
  return categories.map((category, index) => ({ ...category, courses: counts[index] ?? 0 }));
}

/** Enrollments for the admin overview. A day with no enrollments is missing from `perDay`. */
export async function getEnrollmentStats(days: number) {
  try {
    const stats = await api.get<ApiEnrollmentStats>("/api/v1/admin/enrollments/stats", {
      query: { days },
    });
    return {
      total: stats.total,
      perDay: Object.fromEntries(stats.perDay.map((day) => [day.date, day.count])),
    };
  } catch {
    // The overview still opens if learning-service is down.
    return { total: 0, perDay: {} as Record<string, number> };
  }
}

export async function listUsers() {
  const items = await readAllPages<ApiUserSummary>((page, size) =>
    api.get<BackendPage<ApiUserSummary>>("/api/v1/users", { query: { page, size } }),
  );
  return items.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    roles: (user.roles ?? []).filter(isRole) as Role[],
    headline: user.headline ?? "",
    createdAt: user.createdAt,
  }));
}

/** The instructor's share is not stored per order item, so it is worked out here. */
function earning(price: number): number {
  return roundMoney((price * env.instructorSharePercent) / 100);
}

export function toOrderRecord(order: ApiOrder) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    email: order.buyerEmail ?? "",
    name: order.buyerName ?? "",
    status: order.status,
    total: Number(order.total ?? 0),
    items: order.items.map((item) => ({
      courseId: item.courseId,
      courseTitle: item.title,
      // order-service does not send the instructor id in the order item.
      instructorId: "",
      price: Number(item.price ?? 0),
      instructorEarning: earning(Number(item.price ?? 0)),
    })),
    createdAt: order.createdAt,
    paymentId: order.paymentId ?? undefined,
  };
}

export async function listOrders() {
  const items = await readAllPages<ApiOrder>((page, size) =>
    api.get<BackendPage<ApiOrder>>("/api/v1/admin/orders", { query: { page, size } }),
  );
  return items.map(toOrderRecord);
}

export async function decideApplication(id: string, approve: boolean, reason: string) {
  const path = `/api/v1/instructor-applications/${id}/${approve ? "approve" : "reject"}`;
  await api.post(path, approve ? undefined : { reason });
}

export async function decideCourse(courseId: string, approve: boolean, reason: string) {
  const path = `/api/v1/admin/courses/${courseId}/${approve ? "approve" : "reject"}`;
  await api.post(path, approve ? undefined : { reason });
}

export async function saveCategory(id: string | null, name: string) {
  if (id) await api.put(`/api/v1/admin/categories/${id}`, { name });
  else await api.post("/api/v1/admin/categories", { name });
}

export async function deleteCategory(id: string) {
  await api.delete(`/api/v1/admin/categories/${id}`);
}
