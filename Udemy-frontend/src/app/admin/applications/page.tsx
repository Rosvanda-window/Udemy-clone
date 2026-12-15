import type { Metadata } from "next";

import { PageHeader, StatusBadge } from "@/components/common/page-parts";
import { approveApplicationAction, rejectApplicationAction } from "@/features/admin/actions";
import { listApplications } from "@/features/admin/api";
import { AdminTable } from "@/features/admin/components/admin-table";
import { DecisionButtons } from "@/features/admin/components/decision-buttons";
import { tableView } from "@/features/admin/service";
import { formatDate } from "@/lib/format";
import type { SearchParamsRecord } from "@/lib/table-query";

export const metadata: Metadata = { title: "Instructor applications" };

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const view = tableView(await listApplications(), await searchParams, {
    text: (a) => `${a.name} ${a.email} ${a.expertise}`,
    sorts: { name: (a) => a.name, date: (a) => a.createdAt },
    defaultSort: { field: "date", direction: "desc" },
    status: { value: (a) => a.status, fallback: "PENDING" },
  });

  return (
    <>
      <PageHeader title="Instructor applications" />
      <AdminTable
        path="/admin/applications"
        view={view}
        statuses={[
          ["PENDING", "Pending"],
          ["APPROVED", "Approved"],
          ["REJECTED", "Rejected"],
          ["ALL", "All"],
        ]}
        columns={[
          {
            header: "Name",
            sort: "name",
            cell: (a) => <span className="font-bold">{a.name}</span>,
          },
          { header: "Topic", cell: (a) => a.expertise },
          { header: "Applied", sort: "date", cell: (a) => formatDate(a.createdAt) },
          { header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
        ]}
        detail={{
          title: (a) => a.name,
          body: (a) => (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">{a.email}</p>
              <p className="font-bold">{a.headline}</p>
              <p>Wants to teach: {a.expertise}</p>
              <p className="whitespace-pre-line">{a.bio}</p>
              {a.reason && <p>Rejected because: {a.reason}</p>}
              {a.status === "PENDING" && (
                <DecisionButtons
                  approve={approveApplicationAction.bind(null, a.id)}
                  reject={rejectApplicationAction.bind(null, a.id)}
                />
              )}
            </div>
          ),
        }}
      />
    </>
  );
}
