import { ViewTransition, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, Check, FileText, Infinity as InfinityIcon, PlayCircle, Video } from "lucide-react";

import { CourseCover } from "@/components/common/course-cover";
import { RatingStars } from "@/components/common/rating-stars";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { routes } from "@/config/site";
import { formatDate, formatDuration, plural } from "@/lib/format";

import { levelLabels } from "../filters";
import type { Category, CourseDetail as Course } from "../types";
import { CourseContent } from "./course-content";
import { Expandable } from "./expandable";
import { PreviewDialog } from "./preview-dialog";
import { Reviews } from "./reviews";

interface CourseDetailProps {
  course: Course;
  category: Category | null;
  videoSeconds: number;
  articleCount: number;
  lectureCount: number;
  priceLabel: string;
  /** Buy buttons and the review form come from other features, composed by the page. */
  purchase: ReactNode;
  reviewForm: ReactNode;
}

export function CourseDetail({
  course,
  category,
  videoSeconds,
  articleCount,
  lectureCount,
  priceLabel,
  purchase,
  reviewForm,
}: CourseDetailProps) {
  const includes = [
    { Icon: Video, text: `${formatDuration(videoSeconds)} of video` },
    ...(articleCount
      ? [{ Icon: FileText, text: `${articleCount} ${articleCount === 1 ? "article" : "articles"}` }]
      : []),
    { Icon: Award, text: "Certificate of completion" },
    { Icon: InfinityIcon, text: "Lifetime access" },
  ];
  const summary = `${plural(course.sections.length, "section")}, ${plural(lectureCount, "lecture")}, ${formatDuration(course.durationSeconds)} total`;

  return (
    <>
      <div className="bg-wine text-white">
        <div className="mx-auto grid max-w-[1340px] grid-cols-[1fr_360px] gap-12 px-6 py-10">
          <div className="space-y-3">
            <nav aria-label="Breadcrumb" className="flex gap-2 text-sm font-bold text-white/80">
              {category && (
                <>
                  <Link href={routes.category(category.slug)} className="hover:underline">
                    {category.name}
                  </Link>
                  <span aria-hidden>/</span>
                </>
              )}
              <span aria-current="page" className="truncate font-normal">
                {course.title}
              </span>
            </nav>
            <h1 className="text-4xl leading-tight font-extrabold">{course.title}</h1>
            <p className="max-w-2xl text-lg text-white/90">{course.subtitle}</p>
            <div className="flex items-center gap-3 text-sm">
              {course.bestseller && (
                <span className="rounded-sm bg-highlight px-2 py-0.5 text-xs font-bold text-foreground">
                  Bestseller
                </span>
              )}
              <RatingStars
                rating={course.rating}
                reviewCount={course.reviewCount}
                className="[&_span]:text-highlight"
              />
              <span>{plural(course.studentCount, "student")}</span>
            </div>
            <p className="text-sm">
              Created by{" "}
              <a href="#instructor" className="font-bold underline">
                {course.instructorName}
              </a>
            </p>
            <p className="flex gap-6 text-sm text-white/80">
              <span>Last updated {formatDate(course.updatedAt)}</span>
              <span>{course.language}</span>
              <span>{levelLabels[course.level]}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1340px] grid-cols-[1fr_360px] gap-12 px-6">
        <div className="space-y-10 py-8">
          <section aria-labelledby="learn-heading" className="rounded-lg border p-6">
            <h2 id="learn-heading" className="mb-4 text-2xl font-bold">
              What you&apos;ll learn
            </h2>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-3">
              {course.whatYouWillLearn.map((item) => (
                <li key={item} className="flex gap-3 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <CourseContent sections={course.sections} summary={summary} />

          <section aria-labelledby="requirements-heading">
            <h2 id="requirements-heading" className="mb-3 text-2xl font-bold">
              Requirements
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {course.requirements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="description-heading">
            <h2 id="description-heading" className="mb-3 text-2xl font-bold">
              Description
            </h2>
            <Expandable>
              <div className="space-y-3 text-sm leading-relaxed">
                {course.description.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </Expandable>
          </section>

          <section id="instructor" aria-labelledby="instructor-heading" className="scroll-mt-24">
            <h2 id="instructor-heading" className="mb-3 text-2xl font-bold">
              Instructor
            </h2>
            <p className="text-lg font-bold">{course.instructor.name}</p>
            <p className="text-sm text-muted-foreground">{course.instructor.headline}</p>
            <div className="mt-3 flex items-center gap-5">
              <Avatar className="size-24">
                <AvatarFallback className="bg-wine text-2xl font-bold text-white">
                  {course.instructor.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <ul className="space-y-1 text-sm">
                <li>{plural(course.instructor.courseCount, "course")}</li>
                <li>{plural(course.instructor.studentCount, "student")}</li>
              </ul>
            </div>
            <p className="mt-3 text-sm leading-relaxed">{course.instructor.bio}</p>
          </section>

          <Reviews
            rating={course.rating}
            reviewCount={course.reviewCount}
            breakdown={course.ratingBreakdown}
            reviews={course.reviews}
          />
          {reviewForm}
        </div>

        {/* Pulled up over the dark banner; stays visible while scrolling. */}
        <aside aria-label="Buy this course" className="-mt-64">
          <div className="sticky top-24 overflow-hidden rounded-xl border bg-card shadow-xl">
            <PreviewDialog
              title={`Preview: ${course.title}`}
              lecture={course.sections.flatMap((s) => s.lectures).find((l) => l.freePreview)}
            >
              <button
                type="button"
                className="group relative block aspect-video w-full"
                aria-label="Play the free preview"
              >
                <ViewTransition name={`course-thumb-${course.slug}`} share="morph" default="none">
                  <span className="absolute inset-0 block">
                    {course.thumbnailUrl ? (
                      <Image
                        src={course.thumbnailUrl}
                        alt=""
                        fill
                        sizes="360px"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <CourseCover slug={course.slug} categorySlug={course.categorySlug} />
                    )}
                  </span>
                </ViewTransition>
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                  <PlayCircle
                    className="size-16 transition-transform group-hover:scale-110"
                    strokeWidth={1.4}
                    aria-hidden
                  />
                </span>
              </button>
            </PreviewDialog>
            <div className="space-y-4 p-6">
              <p className="font-display text-3xl font-extrabold">{priceLabel}</p>
              {purchase}
              <div>
                <p className="mb-2 font-bold">This course includes</p>
                <ul className="space-y-2 text-sm">
                  {includes.map(({ Icon, text }) => (
                    <li key={text} className="flex items-center gap-3">
                      <Icon className="size-4" aria-hidden />
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
