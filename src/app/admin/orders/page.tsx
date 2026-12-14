import type { Metadata } from "next";

import { PageHeader, StatusBadge } from "@/components/common/page-parts";
import { listOrders } from "@/features/admin/api";
import { AdminTable } from "@/features/admin/components/admin-table";
import { tableView } from "@/features/admin/service";
import { formatDate, formatMoney } from "@/lib/format";
import type { SearchParamsRecord } from "@/lib/table-query";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const view = tableView(await listOrders(), await searchParams, {
    text: (o) => `${o.orderNumber} ${o.name} ${o.email}`,
    sorts: { date: (o) => o.createdAt, total: (o) => o.total },
    defaultSort: { field: "date", direction: "desc" },
    status: { value: (o) => o.status, fallback: "ALL" },
  });

  return (
    <>
      <PageHeader title="Orders" />
      <AdminTable
        path="/admin/orders"
        view={view}
        statuses={[
          ["ALL", "All"],
          ["PAID", "Paid"],
          ["PENDING_PAYMENT", "Pending payment"],
          ["CANCELLED", "Cancelled"],
        ]}
        columns={[
          {
            header: "Order number",
            cell: (o) => <span className="font-bold">{o.orderNumber}</span>,
          },
          { header: "Buyer", cell: (o) => o.name },
          { header: "Date", sort: "date", cell: (o) => formatDate(o.createdAt) },
          { header: "Total", sort: "total", cell: (o) => formatMoney(o.total) },
          { header: "Status", cell: (o) => <StatusBadge status={o.status} /> },
        ]}
        detail={{
          title: (o) => o.orderNumber,
          body: (o) => (
            <div className="space-y-2 text-sm">
              <p>
                {o.name}, {o.email}
              </p>
              <ul className="rounded-md border">
                {o.items.map((item) => (
                  <li
                    key={item.courseId}
                    className="flex justify-between gap-4 border-b px-3 py-2 last:border-b-0"
                  >
                    <span>{item.courseTitle}</span>
                    <span className="font-bold">{formatMoney(item.price)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-right font-bold">Total {formatMoney(o.total)}</p>
            </div>
          ),
        }}
      />
    </>
  );
}
