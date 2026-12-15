"use client";

import dynamic from "next/dynamic";

import { Bone } from "@/components/common/skeletons";

/** The chart library is big and only needed on the overview: load it on demand. */
export const OverviewChart = dynamic(
  () => import("./overview-chart").then((m) => m.OverviewChart),
  {
    ssr: false,
    loading: () => <Bone className="h-64 w-full" />,
  },
);
