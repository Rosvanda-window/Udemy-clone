"use server";

import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireUser } from "@/lib/session";

import { readAll } from "./service";

export async function markNotificationsReadAction(): Promise<ActionResult> {
  const user = await requireUser();
  return refresh(await readAll(user.id));
}
