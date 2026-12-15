import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";

import { EmptyState, PageHeader } from "@/components/common/page-parts";
import { RatingStars } from "@/components/common/rating-stars";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { routes } from "@/config/site";
import { SalesChart } from "@/features/instructor-dashboard/components/lazy-sales-chart";
import { getPerformanceView } from "@/features/instructor-dashboard/service";
import { formatDate, formatMoney, formatNumber, formatRating } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-3xl font-bold">{value}</dd>
      <dd className="text-xs text-muted-foreground">{note}</dd>
    </div>
  );
}

const panel = "space-y-6 pt-6";

export default async function PerformancePage() {
  const user = await requireRole("INSTRUCTOR", routes.performance);
  const view = await getPerformanceView(user.id);

  if (view.courses.length === 0) {
    return (
      <>
        <PageHeader title="Overview" />
        <EmptyState
          icon={BarChart3}
          title="Nothing to show yet"
          text="Numbers appear once you have a course."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Overview">
        <p className="text-sm text-muted-foreground">Charts show the last 30 days</p>
      </PageHeader>

      <div className="border p-6 shadow-sm">
        <Tabs defaultValue="revenue">
          <TabsList aria-label="Dashboard sections">
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="students">Students</TabsTrigger>
            <TabsTrigger value="rating">Rating</TabsTrigger>
          </TabsList>

          <TabsContent value="revenue" className={panel}>
            <dl className="grid grid-cols-3 gap-6">
              <Stat
                label="Your earnings"
                value={formatMoney(view.earnings)}
                note={`${view.sharePercent}% of sales, all time`}
              />
              <Stat
                label="Earnings, last 30 days"
                value={formatMoney(view.recentEarnings)}
                note="Your share"
              />
              <Stat label="Sales" value={formatMoney(view.revenue)} note="Gross, all time" />
            </dl>
            <SalesChart data={view.daily} label="Earnings" money />
          </TabsContent>

          <TabsContent value="students" className={panel}>
            <dl className="grid grid-cols-3 gap-6">
              <Stat label="Total students" value={formatNumber(view.students)} note="All time" />
              <Stat
                label="New enrollments"
                value={formatNumber(view.recentEnrollments)}
                note="Last 30 days"
              />
              <Stat
                label="Courses"
                value={formatNumber(view.courses.length)}
                note="Including drafts"
              />
            </dl>
            <SalesChart data={view.dailyStudents} label="Enrollments" />
          </TabsContent>

          <TabsContent value="rating" className={panel}>
            <dl className="grid grid-cols-3 gap-6">
              <Stat
                label="Instructor rating"
                value={view.reviewCount ? formatRating(view.rating) : "—"}
                note="Average over your courses"
              />
              <Stat label="Reviews" value={formatNumber(view.reviewCount)} note="All time" />
            </dl>
            {view.reviews.length === 0 ? (
              <p className="text-muted-foreground">No reviews yet.</p>
            ) : (
              <ul className="divide-y border-t">
                {view.reviews.map((review) => (
                  <li key={review.id} className="space-y-1 py-4">
                    <div className="flex items-center gap-3">
                      <span className="font-bold">{review.authorName}</span>
                      <RatingStars rating={review.rating} />
                      <span className="text-xs text-muted-foreground">
                        {formatDate(review.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{review.courseTitle}</p>
                    <p className="text-sm">{review.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <h2 className="mt-10 mb-4 text-xl font-bold">Courses</h2>
      <div className="border">
        <Table>
          <TableHeader>
            <TableRow>
              {["Course", "Students", "Sales", "Earnings"].map((h) => (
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
    </>
  );
}
