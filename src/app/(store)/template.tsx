import type { ReactNode } from "react";

import { PageTransition } from "@/components/common/motion";

/**
 * Page transition for store pages. The root template only re-mounts when the top-level
 * segment changes, so each route group with a shared header needs its own template.
 */
export default function StoreTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
