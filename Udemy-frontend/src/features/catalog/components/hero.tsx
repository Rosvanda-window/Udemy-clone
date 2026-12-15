import Link from "next/link";
import { CheckCircle2, Circle, PlayCircle } from "lucide-react";

import { FadeIn } from "@/components/common/motion";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { formatDuration } from "@/lib/format";

import type { CourseDetail } from "../types";

/** Home banner. The card shows a real free course the way learning it feels: lesson by lesson. */
export function Hero({ featured }: { featured: CourseDetail | null }) {
  const lectures = featured?.sections.flatMap((s) => s.lectures).slice(0, 4) ?? [];

  return (
    <section className="grid min-h-[380px] grid-cols-[1fr_440px] items-center gap-16 rounded-2xl bg-wine px-16 py-12 text-white">
      <FadeIn className="space-y-6">
        <h1 className="max-w-xl text-6xl leading-[1.02] font-extrabold">
          Learn one lesson at a time
        </h1>
        <p className="max-w-md text-lg text-white/80">
          Short lectures from independent instructors. Start with a free course, or choose the one
          that fits your goal.
        </p>
        <div className="flex gap-3">
          <Button asChild size="lg" className="h-12 px-7 text-base font-bold">
            <Link href={routes.search}>Browse courses</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="ghost"
            className="h-12 px-5 text-base font-bold text-white hover:bg-white/10 hover:text-white"
          >
            <Link href={`${routes.search}?price=free`}>See free courses</Link>
          </Button>
        </div>
      </FadeIn>

      {featured && (
        <FadeIn delay={0.12} className="rounded-xl bg-background p-6 text-foreground shadow-2xl">
          <p className="text-base font-bold">{featured.title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">Free, by {featured.instructorName}</p>
          <ol className="mt-4 space-y-1">
            {lectures.map((lecture, i) => {
              const Icon = i < 2 ? CheckCircle2 : i === 2 ? PlayCircle : Circle;
              return (
                <li
                  key={lecture.id}
                  className={`flex items-center gap-3 rounded-md px-2 py-2 text-sm ${i === 2 ? "bg-accent font-semibold" : ""}`}
                >
                  <Icon
                    aria-hidden
                    className={`size-5 shrink-0 ${i <= 2 ? "text-primary" : "text-input"}`}
                  />
                  <span className="flex-1 truncate">{lecture.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDuration(lecture.durationSeconds, "clock")}
                  </span>
                </li>
              );
            })}
          </ol>
          <Button asChild variant="outline" className="mt-4 h-11 w-full font-bold">
            <Link href={routes.course(featured.slug)}>View this course</Link>
          </Button>
        </FadeIn>
      )}
    </section>
  );
}
