import type { Metadata } from "next";

import { AdminOverview } from "@/features/admin/components/overview";
import { getOverviewView } from "@/features/admin/service";
import { routes } from "@/config/site";
import { requireRole } from "@/lib/session";
import type { SearchParamsRecord } from "@/lib/table-query";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const user = await requireRole("ADMIN", routes.admin);
  const view = await getOverviewView(await searchParams);

  return <AdminOverview view={view} name={user.name.split(" ")[0]!} />;
}
