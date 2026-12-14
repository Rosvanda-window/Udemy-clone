"use server";

import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireLearner, requireUser } from "@/lib/session";

import { applyAsInstructor, saveProfile } from "./service";

export async function saveProfileAction(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  return refresh(await saveProfile(user.id, formData));
}

export async function applyInstructorAction(formData: FormData): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await applyAsInstructor(user.id, formData));
}
