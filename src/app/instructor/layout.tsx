import type { ReactNode } from "react";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DashboardTopBar } from "@/components/layout/dashboard-top-bar";
import { routes } from "@/config/site";
import { requireRole } from "@/lib/session";

export default async function InstructorLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("INSTRUCTOR", routes.instructor);

  return (
    <DashboardShell
      area="Instructor"
      collapsible
      topRight={<DashboardTopBar user={user} />}
      items={[
        { href: routes.instructor, label: "Courses", icon: "courses", exact: true },
        { href: routes.performance, label: "Performance", icon: "performance" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
