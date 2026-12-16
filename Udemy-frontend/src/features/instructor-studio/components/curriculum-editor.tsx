"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FileText, GripVertical, ListPlus, PlayCircle } from "lucide-react";
import { toast } from "sonner";

import { DialogForm, FieldError, TextAreaField, TextField } from "@/components/common/action-form";
import { EmptyState } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import type { Lecture, Section } from "@/features/catalog/types";
import { usePolling } from "@/hooks/usePolling";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
  addSectionAction,
  deleteLectureAction,
  deleteSectionAction,
  processingCountAction,
  renameSectionAction,
  reorderAction,
  saveLectureAction,
} from "../actions";
import { VideoUpload } from "./video-upload";

export function CurriculumEditor({
  courseId,
  sections: saved,
}: {
  courseId: string;
  sections: Section[];
}) {
  const router = useRouter();
  const [sections, setSections] = useState(saved);
  const [, startTransition] = useTransition();
  // Take the server's copy again when it changes.
  const [seen, setSeen] = useState(saved);
  if (seen !== saved) {
    setSeen(saved);
    setSections(saved);
  }

  const processing = saved.some((s) =>
    s.lectures.some(
      (l) =>
        l.status === "PROCESSING" ||
        // Live mode: an upload was started and Mux has not finished yet.
        (l.type === "VIDEO" && l.status === "UPLOADING" && Boolean(l.videoName)),
    ),
  );
  const { data: left } = usePolling(() => processingCountAction(courseId), {
    intervalMs: 3000,
    until: (count) => count === 0,
    enabled: processing,
  });
  useEffect(() => {
    if (processing && left === 0) router.refresh();
  }, [processing, left, router]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const save = (next: Section[]) => {
    setSections(next);
    startTransition(async () => {
      const result = await reorderAction(
        courseId,
        next.map((s) => ({ id: s.id, lectures: s.lectures.map((l) => l.id) })),
      );
      if (!result.ok) {
        setSections(saved);
        toast.error(result.message ?? "Couldn't save the new order.");
      }
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = sections.findIndex((s) => s.id === active.id);
    if (from >= 0) {
      const to = sections.findIndex(
        (s) => s.id === over.id || s.lectures.some((l) => l.id === over.id),
      );
      if (to >= 0 && to !== from) save(arrayMove(sections, from, to));
      return;
    }
    const source = sections.find((s) => s.lectures.some((l) => l.id === active.id));
    const target = sections.find(
      (s) => s.id === over.id || s.lectures.some((l) => l.id === over.id),
    );
    if (!source || !target) return;
    const moving = source.lectures.find((l) => l.id === active.id)!;
    const at = target.lectures.findIndex((l) => l.id === over.id);
    save(
      sections.map((section) => {
        if (section === source && section === target) {
          const old = section.lectures.indexOf(moving);
          return { ...section, lectures: arrayMove(section.lectures, old, at < 0 ? old : at) };
        }
        if (section === source)
          return { ...section, lectures: section.lectures.filter((l) => l !== moving) };
        if (section === target) {
          const lectures = [...section.lectures];
          lectures.splice(at < 0 ? lectures.length : at, 0, moving);
          return { ...section, lectures };
        }
        return section;
      }),
    );
  };

  return (
    <div className="space-y-4">
      {sections.length === 0 && (
        <EmptyState
          icon={ListPlus}
          title="No sections yet"
          text="A course is made of sections, and each section holds lectures."
        />
      )}
      <DndContext
        id="curriculum"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          {sections.map((section) => (
            <Sortable
              key={section.id}
              id={section.id}
              label={`section ${section.title}`}
              className="rounded-lg border bg-secondary p-3"
            >
              {(handle) => (
                <div>
                  <div className="flex items-center gap-2">
                    {handle}
                    <h3 className="flex-1 font-bold">{section.title}</h3>
                    <DialogForm
                      trigger={
                        <Button size="sm" variant="ghost">
                          Rename
                        </Button>
                      }
                      title="Rename section"
                      submitLabel="Save"
                      action={renameSectionAction.bind(null, courseId, section.id)}
                    >
                      <TextField name="title" label="Section title" defaultValue={section.title} />
                    </DialogForm>
                    <DialogForm
                      trigger={
                        <Button size="sm" variant="ghost">
                          Delete
                        </Button>
                      }
                      title="Delete this section?"
                      description={`"${section.title}" and its ${section.lectures.length} lectures will be removed.`}
                      submitLabel="Delete section"
                      destructive
                      action={() => deleteSectionAction(courseId, section.id)}
                    />
                  </div>
                  <SortableContext
                    items={section.lectures.map((l) => l.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <ul className="mt-2 space-y-2">
                      {section.lectures.map((lecture) => (
                        <Sortable
                          key={lecture.id}
                          id={lecture.id}
                          label={`lecture ${lecture.title}`}
                          as="li"
                          className="rounded-md border bg-background p-3"
                        >
                          {(lectureHandle) => (
                            <LectureRow
                              courseId={courseId}
                              sectionId={section.id}
                              lecture={lecture}
                              handle={lectureHandle}
                            />
                          )}
                        </Sortable>
                      ))}
                    </ul>
                  </SortableContext>
                  <DialogForm
                    trigger={
                      <Button size="sm" variant="outline" className="mt-2">
                        Add lecture
                      </Button>
                    }
                    title="Add lecture"
                    submitLabel="Add lecture"
                    action={saveLectureAction.bind(null, courseId, section.id, null)}
                  >
                    <LectureFields />
                  </DialogForm>
                </div>
              )}
            </Sortable>
          ))}
        </SortableContext>
      </DndContext>
      <DialogForm
        trigger={<Button className="font-bold">Add section</Button>}
        title="Add section"
        submitLabel="Add section"
        action={addSectionAction.bind(null, courseId)}
      >
        <TextField name="title" label="Section title" />
      </DialogForm>
    </div>
  );
}

function Sortable({
  id,
  label,
  as: Tag = "div",
  className,
  children,
}: {
  id: string;
  label: string;
  as?: "div" | "li";
  className?: string;
  children: (handle: ReactNode) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <Tag
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(className, isDragging && "relative z-10 shadow-lg")}
    >
      {children(
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${label}`}
          className="cursor-grab rounded p-1 text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <GripVertical className="size-4" aria-hidden />
        </button>,
      )}
    </Tag>
  );
}

const videoState = {
  UPLOADING: "No video yet",
  PROCESSING: "Processing…",
  READY: "Ready",
  ERROR: "Processing failed",
} as const;

function LectureRow({
  courseId,
  sectionId,
  lecture,
  handle,
}: {
  courseId: string;
  sectionId: string;
  lecture: Lecture;
  handle: ReactNode;
}) {
  const Icon = lecture.type === "VIDEO" ? PlayCircle : FileText;
  const status = lecture.status ?? "READY";
  const stateText = status === "UPLOADING" && lecture.videoName ? "Uploading…" : videoState[status];
  return (
    <div className="flex items-center gap-3">
      {handle}
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{lecture.title}</p>
        <p className="flex gap-3 text-xs text-muted-foreground">
          <span className={cn(status !== "READY" && "font-bold text-rating")}>{stateText}</span>
          {lecture.durationSeconds > 0 && (
            <span>{formatDuration(lecture.durationSeconds, "clock")}</span>
          )}
          {lecture.freePreview && <span>Free preview</span>}
          {lecture.videoName && <span className="truncate">{lecture.videoName}</span>}
        </p>
      </div>
      {lecture.type === "VIDEO" && (
        <VideoUpload
          courseId={courseId}
          lectureId={lecture.id}
          replace={status !== "UPLOADING" || Boolean(lecture.videoName)}
        />
      )}
      <DialogForm
        trigger={
          <Button size="sm" variant="ghost">
            Edit
          </Button>
        }
        title="Edit lecture"
        submitLabel="Save lecture"
        action={saveLectureAction.bind(null, courseId, sectionId, lecture.id)}
      >
        <LectureFields lecture={lecture} />
      </DialogForm>
      <DialogForm
        trigger={
          <Button size="sm" variant="ghost">
            Delete
          </Button>
        }
        title="Delete this lecture?"
        description={`"${lecture.title}" will be removed.`}
        submitLabel="Delete lecture"
        destructive
        action={() => deleteLectureAction(courseId, lecture.id)}
      />
    </div>
  );
}

function LectureFields({ lecture }: { lecture?: Lecture }) {
  const [type, setType] = useState<Lecture["type"]>(lecture?.type ?? "VIDEO");
  return (
    <>
      <TextField name="title" label="Lecture title" defaultValue={lecture?.title} />
      <fieldset className="flex gap-6 text-sm">
        <legend className="mb-1.5 font-medium">Type</legend>
        {(["VIDEO", "ARTICLE"] as const).map((value) => (
          <label key={value} className="flex items-center gap-2">
            <input
              type="radio"
              name="type"
              value={value}
              checked={type === value}
              onChange={() => setType(value)}
              className="accent-primary"
            />
            {value === "VIDEO" ? "Video" : "Article"}
          </label>
        ))}
      </fieldset>
      {type === "ARTICLE" ? (
        <TextAreaField
          name="article"
          label="Article text"
          rows={8}
          defaultValue={lecture?.article}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Save the lecture, then upload its video from the list.
        </p>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="freePreview"
          defaultChecked={lecture?.freePreview}
          className="size-4 accent-primary"
        />
        Free preview: anyone can watch this lecture
      </label>
      <FieldError name="freePreview" />
    </>
  );
}
