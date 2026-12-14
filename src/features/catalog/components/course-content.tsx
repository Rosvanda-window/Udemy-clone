"use client";

import { useState } from "react";
import { FileText, PlayCircle } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { formatDuration, plural } from "@/lib/format";

import type { Section } from "../types";
import { PreviewDialog } from "./preview-dialog";

export function CourseContent({ sections, summary }: { sections: Section[]; summary: string }) {
  const [open, setOpen] = useState<string[]>(sections[0] ? [sections[0].id] : []);
  const allOpen = open.length === sections.length;

  return (
    <section aria-labelledby="content-heading">
      <h2 id="content-heading" className="text-2xl font-bold">
        Course content
      </h2>
      <div className="mt-2 mb-2 flex items-center justify-between">
        <p className="text-sm">{summary}</p>
        <Button
          variant="link"
          className="h-auto p-0 font-bold"
          onClick={() => setOpen(allOpen ? [] : sections.map((s) => s.id))}
        >
          {allOpen ? "Collapse all" : "Expand all"}
        </Button>
      </div>
      <Accordion type="multiple" value={open} onValueChange={setOpen} className="rounded-lg border">
        {sections.map((section) => (
          <AccordionItem key={section.id} value={section.id}>
            <AccordionTrigger className="bg-secondary">
              <span className="flex-1">{section.title}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {plural(section.lectures.length, "lecture")},{" "}
                {formatDuration(section.lectures.reduce((sum, l) => sum + l.durationSeconds, 0))}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ul>
                {section.lectures.map((lecture) => {
                  const Icon = lecture.type === "VIDEO" ? PlayCircle : FileText;
                  return (
                    <li key={lecture.id} className="flex items-center gap-3 pt-3">
                      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="flex-1">{lecture.title}</span>
                      {lecture.freePreview && (
                        <PreviewDialog title={lecture.title} lecture={lecture}>
                          <button type="button" className="font-semibold text-primary underline">
                            Preview
                          </button>
                        </PreviewDialog>
                      )}
                      <span className="w-14 text-right text-muted-foreground">
                        {formatDuration(lecture.durationSeconds, "clock")}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
