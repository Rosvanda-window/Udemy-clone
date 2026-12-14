import "server-only";

import { revalidatePath } from "next/cache";

import { actionFromError, actionOk, type ActionResult } from "@/lib/action-result";

/** For service.ts: run a write and turn backend errors into an ActionResult. */
export async function attempt(
  write: () => unknown | Promise<unknown>,
  message?: string,
): Promise<ActionResult> {
  try {
    await write();
  } catch (error) {
    return actionFromError(error);
  }
  return actionOk(undefined, message);
}

/** For actions.ts: show the new data after a successful write. */
export function refresh<T>(result: ActionResult<T>): ActionResult<T> {
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
