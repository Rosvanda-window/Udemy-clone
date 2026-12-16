"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  FileText,
  PanelRightClose,
  PanelRightOpen,
  PlayCircle,
  Star,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";

import { Logo } from "@/components/layout/logo";
import { VideoPlayer } from "@/components/common/video-player";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { routes } from "@/config/site";
import type { Lecture, Section } from "@/features/catalog/types";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

import { setLectureDoneAction } from "../actions";

interface PlayerViewProps {
  courseId: string;
  courseSlug: string;
  title: string;
  sections: Section[];
  lecture: Lecture;
  completed: string[];
  percent: number;
  finished: boolean;
  overview: ReactNode;
  reviews: ReactNode;
  ratingForm: ReactNode;
  /** Changes when the learner saves a review, which closes the rating dialog. */
  reviewStamp: string;
}

export function PlayerView(props: PlayerViewProps) {
  const { courseId, courseSlug, title, sections, lecture, completed, percent, finished } = props;
  const router = useRouter();
  const [sidebar, setSidebar] = useState(true);
  const [celebrate, setCelebrate] = useState(false);
  const [rating, setRating] = useState(false);
  const [done, setDone] = useState(() => new Set(completed));
  const [, startTransition] = useTransition();
  // Take the server's list again when it changes.
  const [seen, setSeen] = useState(completed);
  if (seen !== completed) {
    setSeen(completed);
    setDone(new Set(completed));
  }

  const [stamp, setStamp] = useState(props.reviewStamp);
  if (stamp !== props.reviewStamp) {
    setStamp(props.reviewStamp);
    setRating(false);
  }

  const all = sections.flatMap((s) => s.lectures);
  const index = all.findIndex((l) => l.id === lecture.id);
  const previous = all[index - 1];
  const next = all[index + 1];
  const currentSection = sections.find((s) => s.lectures.some((l) => l.id === lecture.id));

  const toggle = (lectureId: string, value: boolean) => {
    setDone((old) => {
      const copy = new Set(old);
      if (value) copy.add(lectureId);
      else copy.delete(lectureId);
      return copy;
    });
    startTransition(async () => {
      const result = await setLectureDoneAction(courseId, lectureId, value);
      if (!result.ok) {
        setDone(new Set(completed));
        toast.error(result.message ?? "Couldn't save your progress.");
      } else if (result.data?.completedNow) {
        setCelebrate(true);
      }
    });
  };

  // Shortcuts: N next lecture, P previous lecture (not while typing in a field).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (target.closest("input, textarea, select, [contenteditable], mux-player")) return;
      const key = event.key.toLowerCase();
      if (key === "n" && next) router.push(routes.lecture(courseId, next.id));
      if (key === "p" && previous) router.push(routes.lecture(courseId, previous.id));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [courseId, next, previous, router]);

  const certificate = `${routes.learn(courseId)}/certificate`;

  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-16 shrink-0 items-center gap-4 bg-wine px-5 text-white">
        <Logo className="rounded bg-white px-2 py-1 text-foreground" />
        <h1 className="truncate border-l border-white/20 pl-4 text-sm font-bold">{title}</h1>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Dialog open={rating} onOpenChange={setRating}>
            <DialogTrigger asChild>
              <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white">
                <Star aria-hidden /> Leave a rating
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[520px]" aria-describedby={undefined}>
              <DialogTitle className="sr-only">Rate this course</DialogTitle>
              <div className="pt-4">{props.ratingForm}</div>
            </DialogContent>
          </Dialog>
          <Popover>
            <PopoverTrigger className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-bold outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <ProgressRing percent={percent} />
              Your progress
            </PopoverTrigger>
            <PopoverContent align="end" className="space-y-3">
              <p className="font-bold">
                {all.filter((l) => done.has(l.id)).length} of {all.length} lectures done
              </p>
              <Progress value={percent} aria-label={`${percent}% complete`} />
              {finished ? (
                <Button asChild className="w-full font-bold">
                  <a href={certificate} download>
                    <Award aria-hidden /> Download certificate
                  </a>
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Finish every lecture to get your certificate.
                </p>
              )}
            </PopoverContent>
          </Popover>
          <Button asChild variant="ghost" className="text-white hover:bg-white/10 hover:text-white">
            <Link href={routes.course(courseSlug)}>
              <ArrowLeft aria-hidden /> Back to course
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 hover:text-white"
            aria-label={sidebar ? "Hide course content" : "Show course content"}
            aria-expanded={sidebar}
            onClick={() => setSidebar(!sidebar)}
          >
            {sidebar ? <PanelRightClose aria-hidden /> : <PanelRightOpen aria-hidden />}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1 overflow-y-auto">
          {lecture.type === "VIDEO" ? (
            <div className="flex justify-center bg-black">
              <div className="w-full" style={{ maxWidth: "calc((100vh - 220px) * 16 / 9)" }}>
                <VideoPlayer
                  key={lecture.id}
                  lectureId={lecture.id}
                  src={lecture.videoUrl}
                  title={lecture.title}
                  resumeKey={`${courseId}:${lecture.id}`}
                  onEnded={() => {
                    toggle(lecture.id, true);
                    if (next) {
                      toast("Lecture complete", {
                        duration: 10_000,
                        action: {
                          label: "Play next",
                          onClick: () => router.push(routes.lecture(courseId, next.id)),
                        },
                      });
                    }
                  }}
                />
              </div>
            </div>
          ) : (
            <article className="mx-auto max-w-3xl px-8 py-10">
              <h2 className="mb-4 text-2xl font-bold">{lecture.title}</h2>
              <p className="leading-relaxed whitespace-pre-line">
                {lecture.article ?? "This sample article has no text yet."}
              </p>
            </article>
          )}

          <div className="flex items-center justify-between border-b px-8 py-3">
            {previous ? (
              <Button
                variant="outline"
                onClick={() => router.push(routes.lecture(courseId, previous.id))}
              >
                <ChevronLeft aria-hidden /> Previous
                <kbd className="ml-1 rounded border px-1 text-xs text-muted-foreground">P</kbd>
              </Button>
            ) : (
              <span />
            )}
            <Button
              variant={done.has(lecture.id) ? "ghost" : "default"}
              onClick={() => toggle(lecture.id, !done.has(lecture.id))}
            >
              {done.has(lecture.id) ? "Mark as not done" : "Mark as done"}
            </Button>
            {next ? (
              <Button
                variant="outline"
                onClick={() => router.push(routes.lecture(courseId, next.id))}
              >
                Next
                <kbd className="ml-1 rounded border px-1 text-xs text-muted-foreground">N</kbd>
                <ChevronRight aria-hidden />
              </Button>
            ) : (
              <span />
            )}
          </div>

          <Tabs defaultValue="overview" className="mx-auto max-w-4xl px-8 py-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="py-6">
              {props.overview}
            </TabsContent>
            <TabsContent value="reviews" className="py-2">
              {props.reviews}
            </TabsContent>
          </Tabs>
        </main>

        <AnimatePresence initial={false}>
          {sidebar && (
            <motion.aside
              aria-label="Course content"
              initial={{ width: 0 }}
              animate={{ width: 360 }}
              exit={{ width: 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0 overflow-x-hidden overflow-y-auto border-l"
            >
              <div className="w-[360px]">
                <h2 className="border-b px-4 py-3 font-bold">Course content</h2>
                <Accordion type="multiple" defaultValue={currentSection ? [currentSection.id] : []}>
                  {sections.map((section) => (
                    <AccordionItem key={section.id} value={section.id}>
                      <AccordionTrigger className="bg-secondary">
                        <span className="flex-1">{section.title}</span>
                        <span className="text-xs font-normal text-muted-foreground">
                          {section.lectures.filter((l) => done.has(l.id)).length}/
                          {section.lectures.length}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="p-0">
                        <ul>
                          {section.lectures.map((item) => {
                            const Icon = item.type === "VIDEO" ? PlayCircle : FileText;
                            return (
                              <li
                                key={item.id}
                                className={cn(
                                  "flex items-start gap-3 px-4 py-3",
                                  item.id === lecture.id && "bg-accent",
                                )}
                              >
                                <Checkbox
                                  checked={done.has(item.id)}
                                  onCheckedChange={(value) => toggle(item.id, value === true)}
                                  aria-label={`Done: ${item.title}`}
                                  className="mt-0.5"
                                />
                                <Link
                                  href={routes.lecture(courseId, item.id)}
                                  aria-current={item.id === lecture.id ? "page" : undefined}
                                  className="flex-1 text-sm"
                                >
                                  {item.title}
                                  <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                    <Icon className="size-3.5" aria-hidden />
                                    {formatDuration(item.durationSeconds, "clock")}
                                  </span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <Dialog open={celebrate} onOpenChange={setCelebrate}>
        <DialogContent className="w-[440px] text-center">
          <Award className="mx-auto size-16 text-primary" aria-hidden />
          <DialogTitle className="text-2xl font-bold">You completed the course</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Your certificate for {title} is ready.
          </DialogDescription>
          <Button asChild className="h-12 font-bold">
            <a href={certificate} download>
              Download certificate
            </a>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setCelebrate(false);
              setRating(true);
            }}
          >
            Rate this course
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProgressRing({ percent }: { percent: number }) {
  const length = 2 * Math.PI * 15;
  return (
    <svg
      viewBox="0 0 36 36"
      className="size-9 -rotate-90"
      role="img"
      aria-label={`${percent}% complete`}
    >
      <circle
        cx="18"
        cy="18"
        r="15"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <circle
        cx="18"
        cy="18"
        r="15"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - percent / 100)}
        className="transition-[stroke-dashoffset] duration-300"
      />
      <text
        x="18"
        y="18"
        textAnchor="middle"
        dominantBaseline="central"
        transform="rotate(90 18 18)"
        fill="currentColor"
        fontSize="9"
        fontWeight="700"
      >
        {percent}%
      </text>
    </svg>
  );
}
