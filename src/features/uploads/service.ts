import "server-only";

import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import type { Role } from "@/lib/roles";

import { createUploadTicket } from "./api";
import { uploadRules, type UploadKind } from "./rules";

export async function requestUpload(
  user: { id: string; roles: Role[] },
  kind: UploadKind,
  type: string,
  size: number,
): Promise<ActionResult<{ id: string; url: string }>> {
  const rules = uploadRules[kind];
  if (
    !rules ||
    !(rules.types as readonly string[]).includes(type) ||
    size <= 0 ||
    size > rules.maxBytes
  ) {
    return actionError(`Choose a file in this format: ${rules?.label ?? "unknown"}.`);
  }
  if (kind === "video" && !user.roles.includes("INSTRUCTOR"))
    return actionError("Only instructors can upload video.");
  return actionOk(await createUploadTicket(user.id, type, rules.maxBytes));
}
