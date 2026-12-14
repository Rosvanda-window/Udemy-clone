import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";

import { EmptyState, PageHeader } from "@/components/common/page-parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { routes } from "@/config/site";
import { SalesChart } from "@/features/instructor-dashboard/components/sales-chart";
import { getPerformanceView } from "@/features/instructor-dashboard/service";
import { formatMoney, formatNumber } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Performance" };

export default async function PerformancePage() {
  const user = await requireRole("INSTRUCTOR", routes.performance);
  const view = await getPerformanceView(user.id);
  const cards = [
    { label: "Total students", value: formatNumber(view.students) },
    { label: "Revenue", value: formatMoney(view.revenue) },
    { label: `Your earnings (${view.sharePercent}%)`, value: formatMoney(view.earnings) },
  ];

  return (
    <div className="max-w-6xl">
      <PageHeader title="Performance" />
      {view.courses.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Nothing to show yet"
          text="Numbers appear once you have a course."
        />
      ) : (
        <div className="space-y-8">
          <dl className="grid grid-cols-3 gap-4">
            {cards.map((card) => (
              <div key={card.label} className="rounded-lg border p-5">
                <dt className="text-sm text-muted-foreground">{card.label}</dt>
                <dd className="mt-1 font-display text-4xl font-extrabold">{card.value}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="sales-heading" className="rounded-lg border p-5">
            <h2 id="sales-heading" className="mb-4 font-bold">
              Sales in the last 30 days (USD)
            </h2>
            <SalesChart data={view.daily} />
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-bold">Show as a table</summary>
              <table className="mt-2 w-64">
                <tbody>
                  {view.daily
                    .filter((d) => d.revenue > 0)
                    .map((d) => (
                      <tr key={d.date}>
                        <td className="py-0.5">{d.date}</td>
                        <td className="text-right">{formatMoney(d.revenue)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </details>
          </section>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  {["Course", "Students", "Revenue", "Earnings"].map((h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {view.courses.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell className="font-bold">{course.title}</TableCell>
                    <TableCell>{formatNumber(course.students)}</TableCell>
                    <TableCell>{formatMoney(course.revenue)}</TableCell>
                    <TableCell>{formatMoney(course.earnings)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
