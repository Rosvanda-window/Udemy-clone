import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";

import { EmptyState, PageHeader } from "@/components/common/page-parts";

export const metadata: Metadata = { title: "Admin" };

/** Placeholder: the dashboard design waits for the reference (AGENTS.md, T6.4). */
export default function AdminOverviewPage() {
  return (
    <>
      <PageHeader title="Overview" />
      <EmptyState
        icon={LayoutDashboard}
        title="Dashboard not designed yet"
        text="This page is waiting for the admin design reference. Use the menu for the other admin pages."
      />
    </>
  );
}
