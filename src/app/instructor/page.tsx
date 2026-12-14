import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { ActionButton } from "@/components/common/action-form";
import { EmptyState, PageHeader, StatusBadge } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { routes } from "@/config/site";
import { setPublishedAction } from "@/features/instructor-studio/actions";
import { getTaughtCourses } from "@/features/instructor-studio/api";
import { formatNumber, formatPrice, formatRating } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Your courses" };

export default async function InstructorCoursesPage() {
  const user = await requireRole("INSTRUCTOR", routes.instructor);
  const courses = [...(await getTaughtCourses(user.id))].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  const newCourse = (
    <Button asChild className="font-bold">
      <Link href={routes.studioNewCourse}>New course</Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Courses">{newCourse}</PageHeader>
      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Create your first course"
          text="Add a title, build the curriculum, then send it for review."
        >
          {newCourse}
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                {["Course", "Status", "Price", "Students", "Rating", "Actions"].map((h) => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.map((course) => (
                <TableRow key={course.id}>
                  <TableCell className="font-bold">{course.title}</TableCell>
                  <TableCell>
                    <StatusBadge status={course.status} />
                  </TableCell>
                  <TableCell>{formatPrice(course.price)}</TableCell>
                  <TableCell>{formatNumber(course.studentCount)}</TableCell>
                  <TableCell>
                    {course.reviewCount ? formatRating(course.rating) : "No ratings"}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={routes.studioCourse(course.id)}>Edit</Link>
                      </Button>
                      {course.status === "PUBLISHED" && (
                        <ActionButton
                          size="sm"
                          variant="ghost"
                          action={setPublishedAction.bind(null, course.id, false)}
                        >
                          Unpublish
                        </ActionButton>
                      )}
                      {course.status === "UNPUBLISHED" && (
                        <ActionButton
                          size="sm"
                          variant="ghost"
                          action={setPublishedAction.bind(null, course.id, true)}
                        >
                          Publish
                        </ActionButton>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
