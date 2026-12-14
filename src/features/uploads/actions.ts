"use server";

import type { ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/session";

import type { UploadKind } from "./rules";
import { requestUpload } from "./service";

export async function createUploadAction(
  kind: UploadKind,
  type: string,
  size: number,
): Promise<ActionResult<{ id: string; url: string }>> {
  return requestUpload(await requireUser(), kind, type, size);
}
