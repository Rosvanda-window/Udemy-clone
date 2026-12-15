import "server-only";

import { actionError, type ActionResult } from "@/lib/action-result";
import { roundMoney } from "@/lib/format";
import { attempt } from "@/lib/run-action";
import { parseTableQuery, type SearchParamsRecord, type TableQuery } from "@/lib/table-query";
import { getString } from "@/lib/validation";

import { adminApi, getOverviewData } from "./api";

export interface TableView<T> {
  rows: T[];
  query: TableQuery;
  total: number;
  pages: number;
}

/** Search, filter, sort and page a list the way the gateway's list endpoints will. */
export function tableView<T>(
  items: T[],
  searchParams: SearchParamsRecord,
  options: {
    text: (item: T) => string;
    sorts: Record<string, (item: T) => string | number>;
    defaultSort: { field: string; direction: "asc" | "desc" };
    status?: { value: (item: T) => string; fallback: string };
  },
): TableView<T> {
  const query = parseTableQuery(searchParams, {
    defaultSize: 10,
    defaultSort: options.defaultSort,
    sortFields: Object.keys(options.sorts),
    filterKeys: ["status"],
  });
  if (options.status && !query.filters.status) query.filters.status = [options.status.fallback];
  const status = query.filters.status?.[0];
  const keyword = query.keyword?.toLowerCase();

  const found = items.filter(
    (item) =>
      (!keyword || options.text(item).toLowerCase().includes(keyword)) &&
      (!options.status || status === "ALL" || options.status.value(item) === status),
  );
  const { field, direction } = query.sort ?? options.defaultSort;
  const by = options.sorts[field]!;
  found.sort((a, b) => {
    const x = by(a);
    const y = by(b);
    const order =
      typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return direction === "asc" ? order : -order;
  });

  const pages = Math.max(1, Math.ceil(found.length / query.size));
  query.page = Math.min(query.page, pages);
  return {
    rows: found.slice((query.page - 1) * query.size, query.page * query.size),
    query,
    total: found.length,
    pages,
  };
}

function reasonFrom(formData: FormData): { reason: string; error?: ActionResult } {
  const reason = getString(formData, "reason");
  if (reason.length < 5 || reason.length > 500) {
    return {
      reason,
      error: actionError("Give a reason.", { reason: "Write 5 to 500 characters." }),
    };
  }
  return { reason };
}

export const approveApplication = (id: string) =>
  attempt(() => adminApi.decideApplication(id, true, ""), "Application approved");

export async function rejectApplication(id: string, formData: FormData): Promise<ActionResult> {
  const { reason, error } = reasonFrom(formData);
  return (
    error ?? attempt(() => adminApi.decideApplication(id, false, reason), "Application rejected")
  );
}

export const approveCourse = (id: string) =>
  attempt(() => adminApi.decideCourse(id, true, ""), "Course published");

export async function rejectCourse(id: string, formData: FormData): Promise<ActionResult> {
  const { reason, error } = reasonFrom(formData);
  return error ?? attempt(() => adminApi.decideCourse(id, false, reason), "Course rejected");
}

export async function saveCategory(id: string | null, formData: FormData): Promise<ActionResult> {
  const name = getString(formData, "name");
  if (name.length < 2 || name.length > 60)
    return actionError("Check the name.", { name: "Use 2 to 60 characters." });
  return attempt(() => adminApi.saveCategory(id, name), "Category saved");
}

export const removeCategory = (id: string) =>
  attempt(() => adminApi.deleteCategory(id), "Category deleted");

export async function getQueueSummary() {
  const { applications, courses } = await getOverviewData();
  return {
    applications: applications.filter((a) => a.status === "PENDING").length,
    courses: courses.filter((c) => c.status === "IN_REVIEW").length,
    published: courses.filter((c) => c.status === "PUBLISHED").length,
    totalCourses: courses.length,
  };
}

export const overviewRanges = [7, 14, 30] as const;

const DAY = 86_400_000;

export async function getOverviewView(searchParams: SearchParamsRecord) {
  const range = overviewRanges.find((r) => String(r) === searchParams.range) ?? 30;
  const { applications, users, orders, courses, enrollments } = await getOverviewData();
  const now = Date.now();
  const days = Array.from({ length: range }, (_, i) =>
    new Date(now - (range - 1 - i) * DAY).toISOString().slice(0, 10),
  );
  const sum = (values: number[]) => roundMoney(values.reduce((total, v) => total + v, 0));
  const share = (list: typeof orders) =>
    sum(list.flatMap((o) => o.items.map((i) => i.price - i.instructorEarning)));

  const paid = orders.filter((o) => o.status === "PAID");
  const recent = paid.filter((o) => o.createdAt.slice(0, 10) >= days[0]!);
  const waiting = (createdAt: string) =>
    Math.max(0, Math.floor((now - Date.parse(createdAt)) / DAY));
  const queue = [
    ...applications
      .filter((a) => a.status === "PENDING")
      .map((a) => ({
        id: a.id,
        kind: "application" as const,
        name: a.name,
        detail: a.expertise,
        days: waiting(a.createdAt),
        href: "/admin/applications",
      })),
    ...courses
      .filter((c) => c.status === "IN_REVIEW")
      .map((c) => ({
        id: c.id,
        kind: "course" as const,
        name: c.instructorName,
        detail: c.title,
        days: waiting(c.updatedAt),
        href: "/admin/courses",
      })),
  ].sort((a, b) => b.days - a.days);

  return {
    range,
    users: users.length,
    instructors: users.filter((u) => u.roles.includes("INSTRUCTOR")).length,
    enrollments: enrollments.length,
    recentEnrollments: enrollments.filter((e) => e.createdAt.slice(0, 10) >= days[0]!).length,
    paidOrders: paid.length,
    pendingOrders: orders.filter((o) => o.status === "PENDING_PAYMENT").length,
    cancelledOrders: orders.filter((o) => o.status === "CANCELLED").length,
    totalOrders: orders.length,
    platformRevenue: share(paid),
    totalSales: sum(paid.map((o) => o.total)),
    recent: {
      sales: sum(recent.map((o) => o.total)),
      earnings: sum(recent.flatMap((o) => o.items.map((i) => i.instructorEarning))),
      platform: share(recent),
    },
    daily: days.map((date) => {
      const own = recent.filter((o) => o.createdAt.slice(0, 10) === date);
      return {
        date,
        sales: sum(own.map((o) => o.total)),
        platform: share(own),
        enrollments: enrollments.filter((e) => e.createdAt.slice(0, 10) === date).length,
      };
    }),
    statuses: (["DRAFT", "IN_REVIEW", "PUBLISHED", "REJECTED", "UNPUBLISHED"] as const).map(
      (status) => ({ status, count: courses.filter((c) => c.status === status).length }),
    ),
    queue,
  };
}

export type OverviewView = Awaited<ReturnType<typeof getOverviewView>>;
