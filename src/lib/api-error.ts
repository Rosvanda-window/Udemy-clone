/** Field name → message, as shown next to form fields. */
export type FieldErrors = Record<string, string>;

/**
 * Body of a backend error: Spring `ProblemDetail` plus `code` and `fieldErrors`.
 * `fieldErrors` is accepted either as a map or as a list of `{ field, message }`.
 */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  fieldErrors?: FieldErrors | Array<{ field: string; message: string }>;
}

/** Error thrown by the API client for any non-2xx response or network failure. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldErrors;

  constructor(options: {
    status: number;
    code: string;
    message: string;
    fieldErrors?: FieldErrors;
  }) {
    super(options.message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code;
    this.fieldErrors = options.fieldErrors ?? {};
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }

  static fromProblemDetail(status: number, body: unknown): ApiError {
    const problem = isRecord(body) ? (body as ProblemDetail) : {};
    return new ApiError({
      status,
      code: typeof problem.code === "string" ? problem.code : defaultCode(status),
      message: problem.detail || problem.title || defaultMessage(status),
      fieldErrors: normalizeFieldErrors(problem.fieldErrors),
    });
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeFieldErrors(value: ProblemDetail["fieldErrors"]): FieldErrors {
  if (!value) return {};
  if (Array.isArray(value)) {
    const result: FieldErrors = {};
    for (const item of value) {
      if (item && typeof item.field === "string" && !(item.field in result)) {
        result[item.field] = String(item.message ?? "Invalid value");
      }
    }
    return result;
  }
  const result: FieldErrors = {};
  for (const [field, message] of Object.entries(value)) {
    result[field] = String(message);
  }
  return result;
}

function defaultCode(status: number): string {
  if (status === 0) return "NETWORK_ERROR";
  if (status === 400) return "BAD_REQUEST";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN_ERROR";
}

function defaultMessage(status: number): string {
  if (status === 0) return "We couldn't reach the server. Check your connection and try again.";
  if (status === 401) return "Your session has ended. Please log in again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find what you were looking for.";
  if (status >= 500) return "Something went wrong on our side. Please try again in a moment.";
  return "The request could not be completed. Please check your input and try again.";
}
