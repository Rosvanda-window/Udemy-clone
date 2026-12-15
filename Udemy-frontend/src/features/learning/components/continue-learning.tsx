import Link from "next/link";
import { FileText, Play } from "lucide-react";

import { CourseThumbnail } from "@/components/common/course-cover";
import { Carousel, CarouselItem } from "@/components/ui/carousel";
import { routes } from "@/config/site";
import { formatDuration } from "@/lib/format";

import type { ResumeItem } from "../service";

export function ContinueLearning({ items }: { items: ResumeItem[] }) {
  return (
    <section className="mt-10" aria-labelledby="continue-learning">
      <div className="mb-5 flex items-end justify-between">
        <h2 id="continue-learning" className="text-3xl font-bold">
          Let&apos;s start learning
        </h2>
        <Link href={routes.myLearning} className="text-sm font-bold text-primary underline">
          My learning
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="text-muted-foreground">
          Courses you enroll in show up here.{" "}
          <Link href={routes.search} className="font-bold text-primary underline">
            Browse courses
          </Link>
        </p>
      ) : (
        <Carousel label="Continue learning" arrowClassName="top-1/2 -translate-y-1/2">
          {items.map(({ course, lecture, percent }) => {
            const Icon = lecture.type === "VIDEO" ? Play : FileText;
            return (
              <CarouselItem key={course.id} className="basis-1/3">
                <Link
                  href={routes.lecture(course.id, lecture.id)}
                  className="group flex h-[152px] overflow-hidden border bg-background outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <div className="relative w-[120px] shrink-0">
                    <CourseThumbnail course={course} />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="flex size-12 items-center justify-center rounded-full bg-background text-foreground">
                        <Icon className="size-5" aria-hidden />
                      </span>
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col p-4">
                    <p className="truncate text-xs font-semibold text-muted-foreground">
                      {course.title}
                    </p>
                    <p className="mt-2 line-clamp-2 leading-snug group-hover:underline">
                      {lecture.title}
                    </p>
                    <p className="mt-auto text-xs text-muted-foreground">
                      {lecture.type === "VIDEO" ? "Lecture" : "Article"} •{" "}
                      {formatDuration(lecture.durationSeconds)} • {percent}% complete
                    </p>
                    <div className="mt-2 h-1 bg-muted" aria-hidden>
                      <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                </Link>
              </CarouselItem>
            );
          })}
        </Carousel>
      )}
    </section>
  );
}
