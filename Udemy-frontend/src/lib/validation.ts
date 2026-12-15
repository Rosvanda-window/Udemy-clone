import type { FieldErrors } from "@/lib/api-error";

/** Read a trimmed string from FormData ("" when missing or a file). */
export function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Read a number from FormData (undefined when empty or not a number). */
export function getNumber(formData: FormData, key: string): number | undefined {
  const raw = getString(formData, key);
  if (raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

/** Read a checkbox value from FormData. */
export function getBoolean(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

/** Read a File from FormData (undefined when missing or empty). */
export function getFile(formData: FormData, key: string): File | undefined {
  const value = formData.get(key);
  return value instanceof File && value.size > 0 ? value : undefined;
}

export interface FieldRules {
  label?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  patternMessage?: string;
  /** Extra check: return an error message, or undefined when valid. */
  custom?: (value: string) => string | undefined;
}

export const patterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  url: /^https?:\/\/[^\s]+$/i,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  price: /^\d+(\.\d{1,2})?$/,
} as const;

/** Check one value against its rules; returns the first error message or undefined. */
export function validateField(value: string, rules: FieldRules): string | undefined {
  const label = rules.label ?? "This field";
  const trimmed = value.trim();

  if (trimmed === "") {
    return rules.required ? `${label} is required.` : undefined;
  }
  if (rules.minLength !== undefined && trimmed.length < rules.minLength) {
    return `${label} must be at least ${rules.minLength} characters.`;
  }
  if (rules.maxLength !== undefined && trimmed.length > rules.maxLength) {
    return `${label} must be at most ${rules.maxLength} characters.`;
  }
  if (rules.min !== undefined || rules.max !== undefined) {
    const number = Number(trimmed);
    if (!Number.isFinite(number)) return `${label} must be a number.`;
    if (rules.min !== undefined && number < rules.min)
      return `${label} must be at least ${rules.min}.`;
    if (rules.max !== undefined && number > rules.max)
      return `${label} must be at most ${rules.max}.`;
  }
  if (rules.pattern && !rules.pattern.test(trimmed)) {
    return rules.patternMessage ?? `${label} has an invalid format.`;
  }
  return rules.custom?.(trimmed);
}

/**
 * Validate FormData against a schema of field rules.
 * Returns the trimmed values and the field errors (empty object when valid).
 */
export function validateForm<K extends string>(
  formData: FormData,
  schema: Record<K, FieldRules>,
): { values: Record<K, string>; fieldErrors: FieldErrors; valid: boolean } {
  const values = {} as Record<K, string>;
  const fieldErrors: FieldErrors = {};
  for (const key of Object.keys(schema) as K[]) {
    const value = getString(formData, key);
    values[key] = value;
    const error = validateField(value, schema[key]);
    if (error) fieldErrors[key] = error;
  }
  return { values, fieldErrors, valid: Object.keys(fieldErrors).length === 0 };
}
