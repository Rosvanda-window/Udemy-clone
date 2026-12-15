"use client";

import dynamic from "next/dynamic";

import { Bone } from "@/components/common/skeletons";

/** The chart library is big and only needed on the performance page: load it on demand. */
export const SalesChart = dynamic(() => import("./sales-chart").then((m) => m.SalesChart), {
  ssr: false,
  loading: () => <Bone className="h-64 w-full" />,
});
