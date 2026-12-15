import type { ReactNode } from "react";

import { PageTransition } from "@/components/common/motion";

/** Enter-only page transition (fade + 8px rise). See docs/ui-spec.md → Motion. */
export default function RootTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
