import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, SearchX } from "lucide-react";

import { EmptyState } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tableQueryHref, updateTableQuery, type TableQuery } from "@/lib/table-query";

import type { TableView } from "../service";

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  sort?: string;
  /** Right-aligns the column, for row buttons at the table's edge. */
  alignEnd?: boolean;
}

/** Admin list: search, status filter, sorting and paging all live in the URL. */
export function AdminTable<T extends { id: string }>({
  path,
  view,
  columns,
  statuses,
  detail,
}: {
  path: string;
  view: TableView<T>;
  columns: Column<T>[];
  statuses?: Array<[value: string, label: string]>;
  detail?: { title: (row: T) => string; body: (row: T) => ReactNode };
}) {
  const { query, rows } = view;
  const options = { defaultSize: 10 };
  const href = (changes: Partial<TableQuery>) =>
    tableQueryHref(path, updateTableQuery(query, changes), options);

  return (
    <div className="space-y-4">
      <form action={path} className="flex gap-2">
        <Input
          name="q"
          defaultValue={query.keyword}
          key={query.keyword}
          placeholder="Search"
          aria-label="Search"
          className="h-10 w-72"
        />
        {statuses && (
          <select
            name="status"
            key={query.filters.status?.[0]}
            defaultValue={query.filters.status?.[0]}
            aria-label="Status"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {statuses.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
        <Button type="submit" variant="outline" className="h-10">
          Apply
        </Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Nothing here"
          text="No rows match this search or filter."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => {
                  const active = column.sort && query.sort?.field === column.sort;
                  const Arrow = query.sort?.direction === "asc" ? ArrowUp : ArrowDown;
                  return (
                    <TableHead
                      key={column.header}
                      className={column.alignEnd ? "text-right" : undefined}
                      aria-sort={
                        active
                          ? query.sort?.direction === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                    >
                      {column.sort ? (
                        <Link
                          href={href({
                            sort: {
                              field: column.sort,
                              direction: active && query.sort?.direction === "asc" ? "desc" : "asc",
                            },
                          })}
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          {column.header}
                          {active && <Arrow className="size-3.5" aria-hidden />}
                        </Link>
                      ) : (
                        column.header
                      )}
                    </TableHead>
                  );
                })}
                {detail && (
                  <TableHead>
                    <span className="sr-only">Details</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  {columns.map((column) => (
                    <TableCell
                      key={column.header}
                      className={column.alignEnd ? "text-right" : undefined}
                    >
                      {column.cell(row)}
                    </TableCell>
                  ))}
                  {detail && (
                    <TableCell className="text-right">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline">
                            View
                          </Button>
                        </DialogTrigger>
                        <DialogContent
                          className="max-h-[85vh] w-[680px] overflow-y-auto"
                          aria-describedby={undefined}
                        >
                          <DialogTitle className="pr-8 text-lg font-bold">
                            {detail.title(row)}
                          </DialogTitle>
                          {detail.body(row)}
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex items-center justify-between text-sm">
        <p className="text-muted-foreground">
          {view.total} {view.total === 1 ? "row" : "rows"}
        </p>
        <nav aria-label="Pages" className="flex items-center gap-3">
          {query.page > 1 && (
            <Link href={href({ page: query.page - 1 })} className="font-bold underline">
              Previous
            </Link>
          )}
          <span>
            Page {query.page} of {view.pages}
          </span>
          {query.page < view.pages && (
            <Link href={href({ page: query.page + 1 })} className="font-bold underline">
              Next
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
