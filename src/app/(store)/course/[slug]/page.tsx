import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { CourseDetail } from "@/features/catalog";
import { getCourseView } from "@/features/catalog/service";
import { isMockEnrolled } from "@/mocks/users";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = await getCourseView((await params).slug);
  return { title: view?.course.title ?? "Course not found" };
}

export default async function CoursePage({ params }: Props) {
  const [view, session] = await Promise.all([getCourseView((await params).slug), auth()]);
  if (!view) notFound();

  return (
    <CourseDetail {...view} enrolled={isMockEnrolled(session?.user?.email, view.course.slug)} />
  );
}
