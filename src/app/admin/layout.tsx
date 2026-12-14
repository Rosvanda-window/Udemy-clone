import type { ReactNode } from "react";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DashboardTopBar } from "@/components/layout/dashboard-top-bar";
import { routes } from "@/config/site";
import { requireRole } from "@/lib/session";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("ADMIN", routes.admin);

  return (
    <DashboardShell
      area="Admin"
      topRight={<DashboardTopBar user={user} />}
      items={[
        { href: "/admin", label: "Overview", icon: "overview", exact: true },
        { href: "/admin/applications", label: "Instructor applications", icon: "applications" },
        { href: "/admin/courses", label: "Course reviews", icon: "reviews" },
        { href: "/admin/categories", label: "Categories", icon: "categories" },
        { href: "/admin/users", label: "Users", icon: "users" },
        { href: "/admin/orders", label: "Orders", icon: "orders" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
