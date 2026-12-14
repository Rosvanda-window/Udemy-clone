import type { ReactNode } from "react";

import { DashboardTopBar } from "@/components/layout/dashboard-top-bar";
import { InstructorShell } from "@/components/layout/instructor-shell";
import { routes } from "@/config/site";
import { requireRole } from "@/lib/session";

export default async function InstructorLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("INSTRUCTOR", routes.instructor);

  return <InstructorShell topRight={<DashboardTopBar user={user} />}>{children}</InstructorShell>;
}
