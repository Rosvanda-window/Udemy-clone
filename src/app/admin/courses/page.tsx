import type { Metadata } from "next";

import { PageHeader, StatusBadge } from "@/components/common/page-parts";
import { approveCourseAction, rejectCourseAction } from "@/features/admin/actions";
import { listReviewCourses } from "@/features/admin/api";
import { AdminTable } from "@/features/admin/components/admin-table";
import { DecisionButtons } from "@/features/admin/components/decision-buttons";
import { tableView } from "@/features/admin/service";
import { formatDate, formatDuration, formatPrice } from "@/lib/format";
import type { SearchParamsRecord } from "@/lib/table-query";

export const metadata: Metadata = { title: "Course reviews" };

export default async function CourseReviewsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const view = tableView(await listReviewCourses(), await searchParams, {
    text: (c) => `${c.title} ${c.instructorName}`,
    sorts: { title: (c) => c.title, updated: (c) => c.updatedAt },
    defaultSort: { field: "updated", direction: "desc" },
    status: { value: (c) => c.status, fallback: "IN_REVIEW" },
  });

  return (
    <>
      <PageHeader title="Course reviews" />
      <AdminTable
        path="/admin/courses"
        view={view}
        statuses={[
          ["IN_REVIEW", "In review"],
          ["PUBLISHED", "Published"],
          ["REJECTED", "Rejected"],
          ["UNPUBLISHED", "Unpublished"],
          ["ALL", "All"],
        ]}
        columns={[
          {
            header: "Course",
            sort: "title",
            cell: (c) => <span className="font-bold">{c.title}</span>,
          },
          { header: "Instructor", cell: (c) => c.instructorName },
          { header: "Price", cell: (c) => formatPrice(c.price) },
          { header: "Updated", sort: "updated", cell: (c) => formatDate(c.updatedAt) },
          { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
        ]}
        detail={{
          title: (c) => c.title,
          body: (c) => (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                {c.instructorName}, {c.categoryName}, {formatPrice(c.price)}
              </p>
              <p className="font-bold">{c.subtitle}</p>
              {c.description.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <ul className="list-disc pl-5">
                {c.whatYouWillLearn.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {c.sections.map((section) => (
                <div key={section.id}>
                  <h3 className="font-bold">{section.title}</h3>
                  <ul>
                    {section.lectures.map((lecture) => (
                      <li key={lecture.id} className="border-b py-1.5">
                        <details>
                          <summary className="cursor-pointer">
                            {lecture.title} ({lecture.type === "VIDEO" ? "video" : "article"},{" "}
                            {formatDuration(lecture.durationSeconds, "clock")})
                          </summary>
                          {lecture.type === "VIDEO" ? (
                            <video
                              controls
                              preload="none"
                              src={lecture.videoUrl ?? "/mock/sample-lecture.mp4"}
                              className="mt-2 w-full rounded-md"
                            />
                          ) : (
                            <p className="mt-2 whitespace-pre-line">
                              {lecture.article ?? "This sample article has no text yet."}
                            </p>
                          )}
                        </details>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {c.rejectionReason && <p>Rejected because: {c.rejectionReason}</p>}
              {c.status === "IN_REVIEW" && (
                <DecisionButtons
                  approve={approveCourseAction.bind(null, c.id)}
                  reject={rejectCourseAction.bind(null, c.id)}
                />
              )}
            </div>
          ),
        }}
      />
    </>
  );
}
