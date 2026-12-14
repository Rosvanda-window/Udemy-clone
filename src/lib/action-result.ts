import { isApiError, type FieldErrors } from "@/lib/api-error";

export type { FieldErrors } from "@/lib/api-error";

/**
 * Result of a server action. Forms show `fieldErrors` next to fields,
 * `message` as a toast, and re-fill inputs from `values` on error.
 */
export interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  message?: string;
  fieldErrors?: FieldErrors;
  values?: Record<string, string>;
}

/** Initial state for `useActionState`. */
export const initialActionResult: ActionResult<never> = { ok: false };

export function actionOk<T>(data?: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function actionError<T = undefined>(
  message: string,
  fieldErrors?: FieldErrors,
  values?: Record<string, string>,
): ActionResult<T> {
  return { ok: false, message, fieldErrors, values };
}

/** Plain string values of a FormData (files skipped), to re-fill a form after an error. */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) {
      values[key] = value;
    }
  }
  return values;
}

/**
 * Turn any thrown error into an ActionResult. `codeToField` maps backend error codes
 * to form fields (e.g. `{ COURSE_SLUG_TAKEN: "slug" }`), as WebBlock does.
 */
export function actionFromError<T = undefined>(
  error: unknown,
  options: { codeToField?: Record<string, string>; values?: Record<string, string> } = {},
): ActionResult<T> {
  if (isApiError(error)) {
    const fieldErrors: FieldErrors = { ...error.fieldErrors };
    const field = options.codeToField?.[error.code];
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = error.message;
    }
    return actionError<T>(
      error.message,
      Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      options.values,
    );
  }
  return actionError<T>("Something went wrong. Please try again.", undefined, options.values);
}
