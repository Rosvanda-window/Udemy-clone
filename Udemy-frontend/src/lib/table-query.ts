/**
 * List/table state in the URL: page, size, sort, keyword and filters.
 * URL pages are 1-based (`?page=2`); `toApiParams` converts to Spring's 0-based pages.
 * Sort uses Spring's format: `?sort=price,asc`.
 */

export type SortDirection = "asc" | "desc";

export interface SortState {
  field: string;
  direction: SortDirection;
}

export interface TableQuery {
  page: number;
  size: number;
  sort?: SortState;
  keyword?: string;
  filters: Record<string, string[]>;
}

export interface TableQueryOptions {
  defaultSize?: number;
  maxSize?: number;
  defaultSort?: SortState;
  /** Sort fields that may be used; others are ignored. Omit to allow any. */
  sortFields?: readonly string[];
  /** Filter keys to read; omit to read every non-reserved key. */
  filterKeys?: readonly string[];
}

/** What Next.js gives a page as (awaited) `searchParams`. */
export type SearchParamsRecord = Record<string, string | string[] | undefined>;

const RESERVED = new Set(["page", "size", "sort", "q"]);
const DEFAULT_SIZE = 12;
const MAX_SIZE = 100;

function toEntries(params: URLSearchParams | SearchParamsRecord): Array<[string, string]> {
  if (params instanceof URLSearchParams) return Array.from(params.entries());
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) entries.push([key, item]);
  }
  return entries;
}

function firstValue(entries: Array<[string, string]>, key: string): string | undefined {
  return entries.find(([k]) => k === key)?.[1];
}

function positiveInt(raw: string | undefined): number | undefined {
  if (raw === undefined || !/^\d+$/.test(raw)) return undefined;
  const value = Number.parseInt(raw, 10);
  return value > 0 ? value : undefined;
}

export function parseSort(
  raw: string | undefined,
  allowed?: readonly string[],
): SortState | undefined {
  if (!raw) return undefined;
  const [field, dir] = raw.split(",");
  if (!field) return undefined;
  if (allowed && !allowed.includes(field)) return undefined;
  const direction: SortDirection = dir?.toLowerCase() === "desc" ? "desc" : "asc";
  return { field, direction };
}

export function parseTableQuery(
  params: URLSearchParams | SearchParamsRecord,
  options: TableQueryOptions = {},
): TableQuery {
  const entries = toEntries(params);
  const maxSize = options.maxSize ?? MAX_SIZE;
  const defaultSize = options.defaultSize ?? DEFAULT_SIZE;

  const page = positiveInt(firstValue(entries, "page")) ?? 1;
  const size = Math.min(positiveInt(firstValue(entries, "size")) ?? defaultSize, maxSize);
  const sort = parseSort(firstValue(entries, "sort"), options.sortFields) ?? options.defaultSort;
  const keyword = firstValue(entries, "q")?.trim() || undefined;

  const filters: Record<string, string[]> = {};
  for (const [key, value] of entries) {
    if (RESERVED.has(key)) continue;
    if (options.filterKeys && !options.filterKeys.includes(key)) continue;
    const trimmed = value.trim();
    if (trimmed === "") continue;
    const list = (filters[key] ??= []);
    if (!list.includes(trimmed)) list.push(trimmed);
  }

  return { page, size, sort, keyword, filters };
}

/** Build URL search params, leaving out values equal to the defaults. */
export function serializeTableQuery(
  query: Partial<TableQuery>,
  options: TableQueryOptions = {},
): URLSearchParams {
  const params = new URLSearchParams();
  const defaultSize = options.defaultSize ?? DEFAULT_SIZE;

  if (query.keyword) params.set("q", query.keyword);
  if (query.filters) {
    for (const key of Object.keys(query.filters).sort()) {
      for (const value of query.filters[key] ?? []) params.append(key, value);
    }
  }
  const sort = query.sort;
  const defaultSort = options.defaultSort;
  if (
    sort &&
    !(defaultSort && sort.field === defaultSort.field && sort.direction === defaultSort.direction)
  ) {
    params.set("sort", `${sort.field},${sort.direction}`);
  }
  if (query.size !== undefined && query.size !== defaultSize)
    params.set("size", String(query.size));
  if (query.page !== undefined && query.page > 1) params.set("page", String(query.page));
  return params;
}

/** `?q=java&page=2` style href for links and router.push. */
export function tableQueryHref(
  pathname: string,
  query: Partial<TableQuery>,
  options?: TableQueryOptions,
): string {
  const search = serializeTableQuery(query, options).toString();
  return search ? `${pathname}?${search}` : pathname;
}

/** Same query with changes applied; changing anything but the page resets to page 1. */
export function updateTableQuery(current: TableQuery, changes: Partial<TableQuery>): TableQuery {
  const resetsPage = Object.keys(changes).some((key) => key !== "page");
  return { ...current, ...changes, page: changes.page ?? (resetsPage ? 1 : current.page) };
}

/** Params for a Spring list endpoint (0-based page). */
export function toApiParams(query: TableQuery): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {
    page: String(query.page - 1),
    size: String(query.size),
  };
  if (query.sort) params.sort = `${query.sort.field},${query.sort.direction}`;
  if (query.keyword) params.q = query.keyword;
  for (const [key, values] of Object.entries(query.filters)) {
    params[key] = values.length === 1 ? (values[0] as string) : values;
  }
  return params;
}
