import type { Metadata } from "next";

import { DialogForm, TextField } from "@/components/common/action-form";
import { PageHeader } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import { deleteCategoryAction, saveCategoryAction } from "@/features/admin/actions";
import { listAdminCategories } from "@/features/admin/api";
import { AdminTable } from "@/features/admin/components/admin-table";
import { tableView } from "@/features/admin/service";
import type { SearchParamsRecord } from "@/lib/table-query";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const view = tableView(await listAdminCategories(), await searchParams, {
    text: (c) => c.name,
    sorts: { name: (c) => c.name, courses: (c) => c.courses },
    defaultSort: { field: "name", direction: "asc" },
  });

  return (
    <>
      <PageHeader title="Categories">
        <DialogForm
          trigger={<Button className="font-bold">New category</Button>}
          title="New category"
          submitLabel="Create"
          action={saveCategoryAction.bind(null, null)}
        >
          <TextField name="name" label="Name" />
        </DialogForm>
      </PageHeader>
      <AdminTable
        path="/admin/categories"
        view={view}
        columns={[
          {
            header: "Name",
            sort: "name",
            cell: (c) => <span className="font-bold">{c.name}</span>,
          },
          { header: "Courses", sort: "courses", cell: (c) => c.courses },
          {
            header: "Actions",
            alignEnd: true,
            cell: (c) => (
              <div className="flex justify-end gap-2">
                <DialogForm
                  trigger={
                    <Button size="sm" variant="outline">
                      Rename
                    </Button>
                  }
                  title="Rename category"
                  submitLabel="Save"
                  action={saveCategoryAction.bind(null, c.id)}
                >
                  <TextField name="name" label="Name" defaultValue={c.name} />
                </DialogForm>
                <DialogForm
                  trigger={
                    <Button size="sm" variant="ghost">
                      Delete
                    </Button>
                  }
                  title={`Delete "${c.name}"?`}
                  description={
                    c.courses > 0
                      ? "A category with courses can't be deleted."
                      : "This can't be undone."
                  }
                  submitLabel="Delete"
                  destructive
                  action={deleteCategoryAction.bind(null, c.id)}
                />
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
