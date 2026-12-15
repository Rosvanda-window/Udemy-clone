"use client";

import dynamic from "next/dynamic";

import { Bone } from "@/components/common/skeletons";

/** Drag-and-drop code loads only when the instructor opens the editor. */
export const CurriculumEditor = dynamic(
  () => import("./curriculum-editor").then((m) => m.CurriculumEditor),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-2">
        <Bone className="h-12" />
        <Bone className="h-12" />
        <Bone className="h-12" />
      </div>
    ),
  },
);
