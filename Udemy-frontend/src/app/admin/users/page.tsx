import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-parts";
import { listUsers } from "@/features/admin/api";
import { AdminTable } from "@/features/admin/components/admin-table";
import { tableView } from "@/features/admin/service";
import { formatDate } from "@/lib/format";
import type { SearchParamsRecord } from "@/lib/table-query";

export const metadata: Metadata = { title: "Users" };

const roleNames = { LEARNER: "Learner", INSTRUCTOR: "Instructor", ADMIN: "Admin" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const view = tableView(await listUsers(), await searchParams, {
    text: (u) => `${u.name} ${u.email}`,
    sorts: { name: (u) => u.name, joined: (u) => u.createdAt },
    defaultSort: { field: "name", direction: "asc" },
  });
  const roles = (list: Array<keyof typeof roleNames>) => list.map((r) => roleNames[r]).join(", ");

  return (
    <>
      <PageHeader title="Users" />
      <AdminTable
        path="/admin/users"
        view={view}
        columns={[
          {
            header: "Name",
            sort: "name",
            cell: (u) => <span className="font-bold">{u.name}</span>,
          },
          { header: "Email", cell: (u) => u.email },
          { header: "Roles", cell: (u) => roles(u.roles) },
          { header: "Joined", sort: "joined", cell: (u) => formatDate(u.createdAt) },
        ]}
        detail={{
          title: (u) => u.name,
          body: (u) => (
            <dl className="grid grid-cols-[100px_1fr] gap-2 text-sm">
              <dt className="font-bold">Email</dt>
              <dd>{u.email}</dd>
              <dt className="font-bold">Roles</dt>
              <dd>{roles(u.roles)}</dd>
              <dt className="font-bold">Headline</dt>
              <dd>{u.headline || "None"}</dd>
              <dt className="font-bold">Joined</dt>
              <dd>{formatDate(u.createdAt)}</dd>
            </dl>
          ),
        }}
      />
    </>
  );
}
