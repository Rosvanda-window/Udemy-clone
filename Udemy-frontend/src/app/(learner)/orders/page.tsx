import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";

import { EmptyState, PageHeader, StatusBadge } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { routes } from "@/config/site";
import { getOrders } from "@/features/checkout/api";
import { formatDate, formatPrice } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Purchase history" };

export default async function OrdersPage() {
  const user = await requireUser(routes.orders);
  const orders = await getOrders(user.id);

  return (
    <div className="mx-auto max-w-[1340px] px-6 py-8">
      <PageHeader title="Purchase history" />
      {orders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No orders yet"
          text="Your purchases and free enrolments will be listed here."
        >
          <Button asChild className="font-bold">
            <Link href={routes.search}>Browse courses</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                {["Date", "Courses", "Total", "Status", "Order number"].map((h) => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{formatDate(order.createdAt)}</TableCell>
                  <TableCell>{order.items.map((i) => i.courseTitle).join(", ")}</TableCell>
                  <TableCell className="font-bold">{formatPrice(order.total)}</TableCell>
                  <TableCell>
                    <StatusBadge status={order.status} />
                  </TableCell>
                  <TableCell>
                    {order.status === "PENDING_PAYMENT" && order.paymentId ? (
                      <Link
                        href={routes.payment(order.paymentId)}
                        className="text-primary underline"
                      >
                        {order.orderNumber}
                      </Link>
                    ) : (
                      order.orderNumber
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
