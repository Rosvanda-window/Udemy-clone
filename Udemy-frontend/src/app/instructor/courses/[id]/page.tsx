import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleAlert, CircleCheck } from "lucide-react";

import {
  ActionButton,
  ActionForm,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/common/action-form";
import { ImageUpload } from "@/components/common/image-upload";
import { PageHeader, StatusBadge } from "@/components/common/page-parts";
import { routes } from "@/config/site";
import {
  saveBasicsAction,
  submitForReviewAction,
  uploadThumbnailAction,
} from "@/features/instructor-studio/actions";
import { CurriculumEditor } from "@/features/instructor-studio/components/lazy-curriculum-editor";
import { PricingForm } from "@/features/instructor-studio/components/pricing-form";
import { getEditorView } from "@/features/instructor-studio/service";
import { requireRole } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Course editor" };

const steps = [
  { id: "basics", label: "Basics" },
  { id: "curriculum", label: "Curriculum" },
  { id: "pricing", label: "Pricing" },
  { id: "submit", label: "Submit for review" },
] as const;

const levels = [
  ["BEGINNER", "Beginner"],
  ["INTERMEDIATE", "Intermediate"],
  ["ADVANCED", "Advanced"],
  ["ALL_LEVELS", "All levels"],
];

export default async function CourseEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("INSTRUCTOR", routes.studioCourse(id));
  const view = await getEditorView(user.id, id);
  if (!view) notFound();
  const { course, categories, missing } = view;
  const wanted = (await searchParams).step;
  const step = steps.find((s) => s.id === wanted)?.id ?? "basics";

  return (
    <>
      <PageHeader title={course.title}>
        <div className="flex shrink-0 items-center gap-4">
          <StatusBadge status={course.status} />
          {course.status === "PUBLISHED" && (
            <Link
              href={routes.course(course.slug)}
              className="text-sm font-bold text-primary underline"
            >
              View course page
            </Link>
          )}
        </div>
      </PageHeader>

      {course.status === "REJECTED" && (
        <p className="mb-6 rounded-lg bg-accent p-4 text-sm">
          <span className="font-bold">The reviewer asked for changes: </span>
          {course.rejectionReason}
        </p>
      )}

      <div className="grid grid-cols-[200px_minmax(0,760px)] gap-10">
        <nav aria-label="Course steps" className="space-y-1">
          {steps.map((s) => (
            <Link
              key={s.id}
              href={`${routes.studioCourse(course.id)}?step=${s.id}`}
              aria-current={step === s.id ? "page" : undefined}
              className={cn(
                "block border-l-4 px-3 py-2 text-sm font-bold",
                step === s.id
                  ? "border-primary bg-accent"
                  : "border-transparent hover:bg-secondary",
              )}
            >
              {s.label}
            </Link>
          ))}
        </nav>

        <section aria-label={steps.find((s) => s.id === step)!.label}>
          {step === "basics" && (
            <ActionForm
              key={course.updatedAt}
              action={saveBasicsAction.bind(null, course.id)}
              className="space-y-5"
            >
              <TextField name="title" label="Title" defaultValue={course.title} />
              <TextField name="subtitle" label="Subtitle" defaultValue={course.subtitle} />
              <TextAreaField
                name="description"
                label="Description"
                rows={5}
                defaultValue={course.description.join("\n")}
              />
              <div className="grid grid-cols-3 gap-4">
                <SelectField
                  name="categorySlug"
                  label="Category"
                  defaultValue={course.categorySlug}
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </SelectField>
                <SelectField name="level" label="Level" defaultValue={course.level}>
                  {levels.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </SelectField>
                <SelectField name="language" label="Language" defaultValue="English">
                  <option>English</option>
                </SelectField>
              </div>
              <TextAreaField
                name="whatYouWillLearn"
                label="What learners will learn"
                hint="One point per line."
                defaultValue={course.whatYouWillLearn.join("\n")}
              />
              <TextAreaField
                name="requirements"
                label="Requirements"
                hint="One point per line."
                defaultValue={course.requirements.join("\n")}
              />
              <ImageUpload
                name="thumbnailUrl"
                label="Thumbnail"
                current={course.thumbnailUrl}
                upload={uploadThumbnailAction.bind(null, course.id)}
              />
              <SubmitButton>Save basics</SubmitButton>
            </ActionForm>
          )}

          {step === "curriculum" && (
            <CurriculumEditor courseId={course.id} sections={course.sections} />
          )}

          {step === "pricing" && (
            <PricingForm key={course.price} courseId={course.id} price={course.price} />
          )}

          {step === "submit" && (
            <div className="space-y-5">
              {course.status === "IN_REVIEW" && (
                <p className="font-bold">Waiting for an admin to review this course.</p>
              )}
              {(course.status === "PUBLISHED" || course.status === "UNPUBLISHED") && (
                <p className="font-bold">
                  This course has been approved. Publish or unpublish it from the Courses list.
                </p>
              )}
              {(course.status === "DRAFT" || course.status === "REJECTED") && (
                <>
                  {missing.length === 0 ? (
                    <p className="flex items-center gap-2 font-bold">
                      <CircleCheck className="size-5 text-emerald-700" aria-hidden />
                      Everything needed is here.
                    </p>
                  ) : (
                    <div>
                      <p className="mb-2 font-bold">Before you submit:</p>
                      <ul className="space-y-2 text-sm">
                        {missing.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <CircleAlert className="size-4 text-primary" aria-hidden />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <ActionButton
                    className="font-bold"
                    disabled={missing.length > 0}
                    action={submitForReviewAction.bind(null, course.id)}
                  >
                    Submit for review
                  </ActionButton>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
