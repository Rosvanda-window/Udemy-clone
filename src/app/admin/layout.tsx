import type { ReactNode } from "react";
import { cookies } from "next/headers";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DashboardTopBar } from "@/components/layout/dashboard-top-bar";
import { routes } from "@/config/site";
import { getQueueSummary } from "@/features/admin/service";
import { requireRole } from "@/lib/session";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("ADMIN", routes.admin);
  const queue = await getQueueSummary();
  const dark = (await cookies()).get("admin-theme")?.value === "dark";

  return (
    <DashboardShell
      area="Admin"
      initialDark={dark}
      topRight={<DashboardTopBar user={user} />}
      search={{ action: "/admin/orders", placeholder: "Search orders, names or emails" }}
      groups={[
        {
          title: "Main",
          items: [
            { href: "/admin", label: "Overview", icon: "overview", exact: true },
            {
              href: "/admin/applications",
              label: "Instructor applications",
              icon: "applications",
              count: queue.applications,
            },
            {
              href: "/admin/courses",
              label: "Course reviews",
              icon: "reviews",
              count: queue.courses,
            },
          ],
        },
        {
          title: "Manage",
          items: [
            { href: "/admin/categories", label: "Categories", icon: "categories" },
            { href: "/admin/users", label: "Users", icon: "users" },
            { href: "/admin/orders", label: "Orders", icon: "orders" },
          ],
        },
      ]}
      sidebarFooter={
        <div className="text-xs">
          <p className="flex justify-between">
            <span className="text-muted-foreground">Courses published</span>
            <span className="font-bold">
              {queue.published} / {queue.totalCourses}
            </span>
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className="h-full bg-primary"
              style={{ width: `${(queue.published / Math.max(1, queue.totalCourses)) * 100}%` }}
            />
          </div>
        </div>
      }
    >
      {children}
    </DashboardShell>
  );
}
