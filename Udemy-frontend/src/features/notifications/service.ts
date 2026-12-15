import "server-only";

import type { ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";

import { markAllRead } from "./api";

export const readAll = (userId: string): Promise<ActionResult> =>
  attempt(() => markAllRead(userId));
