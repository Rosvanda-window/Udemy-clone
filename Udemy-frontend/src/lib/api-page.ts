import "server-only";

/**
 * A list page exactly as the backend sends it
 * (`com.elearning.common.web.PageResponse`). `page` is zero-based.
 */
export interface BackendPage<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

/** The pages in this app are 1-based, the backend's are 0-based. */
export function toPageResult<T>(page: BackendPage<T>) {
  return {
    items: page.items,
    total: page.totalItems,
    page: page.page + 1,
    totalPages: Math.max(1, page.totalPages),
  };
}

/**
 * Read every page of a list endpoint. Admin tables filter and sort in the
 * browser, so they need the whole list. `stop` guards against a runaway loop.
 */
export async function readAllPages<T>(
  fetchPage: (page: number, size: number) => Promise<BackendPage<T>>,
  size = 100,
  stop = 20,
): Promise<T[]> {
  const first = await fetchPage(0, size);
  const items = [...first.items];
  const pages = Math.min(first.totalPages, stop);
  if (pages > 1) {
    const rest = await Promise.all(
      Array.from({ length: pages - 1 }, (_, i) => fetchPage(i + 1, size)),
    );
    for (const page of rest) items.push(...page.items);
  }
  return items;
}

/** `null` instead of a throw when the backend answers 404. */
export async function orNull<T>(call: Promise<T>): Promise<T | null> {
  try {
    return await call;
  } catch (error) {
    if (error && typeof error === "object" && "status" in error && error.status === 404) return null;
    throw error;
  }
}
