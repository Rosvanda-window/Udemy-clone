import "server-only";

import { actionError, type ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";
import { parseTableQuery, type SearchParamsRecord, type TableQuery } from "@/lib/table-query";
import { getString } from "@/lib/validation";

import { adminApi } from "./api";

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
