import type { Metadata } from "next";

import { ActionForm, SelectField, SubmitButton, TextField } from "@/components/common/action-form";
import { PageHeader } from "@/components/common/page-parts";
import { createCourseAction } from "@/features/instructor-studio/actions";
import { listStudioCategories } from "@/features/instructor-studio/api";

export const metadata: Metadata = { title: "New course" };

export default async function NewCoursePage() {
  const categories = await listStudioCategories();

  return (
    <div className="max-w-xl">
      <PageHeader title="New course" />
      <ActionForm action={createCourseAction} className="space-y-5">
        <TextField name="title" label="Title" hint="You can change it later." />
        <SelectField name="categorySlug" label="Category" defaultValue="">
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </SelectField>
        <SubmitButton pendingLabel="Creating…">Create course</SubmitButton>
      </ActionForm>
    </div>
  );
}
