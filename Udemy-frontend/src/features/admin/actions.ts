"use server";

import { routes } from "@/config/site";
import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireRole } from "@/lib/session";

import * as service from "./service";

const admin = () => requireRole("ADMIN", routes.admin);

export async function approveApplicationAction(id: string): Promise<ActionResult> {
  await admin();
  return refresh(await service.approveApplication(id));
}

export async function rejectApplicationAction(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  await admin();
  return refresh(await service.rejectApplication(id, formData));
}

export async function approveCourseAction(id: string): Promise<ActionResult> {
  await admin();
  return refresh(await service.approveCourse(id));
}

export async function rejectCourseAction(id: string, formData: FormData): Promise<ActionResult> {
  await admin();
  return refresh(await service.rejectCourse(id, formData));
}

export async function saveCategoryAction(
  id: string | null,
  formData: FormData,
): Promise<ActionResult> {
  await admin();
  return refresh(await service.saveCategory(id, formData));
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  await admin();
  return refresh(await service.removeCategory(id));
}
