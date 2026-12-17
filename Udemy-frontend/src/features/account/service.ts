import "server-only";

import { env } from "@/config/env";
import { uploadRules } from "@/features/uploads/rules";
import { actionError, actionFromError, actionOk, type ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";
import { getString, validateForm } from "@/lib/validation";

import {
  createApplication,
  getLatestApplication,
  getProfile,
  updateProfile,
  uploadAvatar as saveAvatar,
} from "./api";

export async function getInstructorApplicationView(userId: string) {
  const [profile, application] = await Promise.all([
    getProfile(userId),
    getLatestApplication(userId),
  ]);
  return { profile, application };
}

export async function saveProfile(userId: string, formData: FormData): Promise<ActionResult> {
  const { values, fieldErrors, valid } = validateForm(formData, {
    name: { label: "Name", required: true, minLength: 2, maxLength: 80 },
    headline: { label: "Headline", maxLength: 100 },
    bio: { label: "Bio", maxLength: 1000 },
  });
  if (!valid) return actionError("Check the highlighted fields.", fieldErrors);
  const avatar = getString(formData, "avatarUrl");
  return attempt(
    () =>
      updateProfile(userId, {
        name: values.name,
        headline: values.headline,
        bio: values.bio,
        // Only files uploaded through this app are accepted.
        avatarUrl: avatar.startsWith("/api/mock/files/") ? avatar : null,
      }),
    "Profile saved",
  );
}

/**
 * Live mode: saves the profile photo on the server and answers `live: true`.
 * In mock mode it answers `live: false`, and the page uses the old mock ticket flow instead.
 */
export async function uploadAvatar(formData: FormData): Promise<ActionResult<{ live: boolean }>> {
  if (env.useMocks) return actionOk({ live: false });
  const file = formData.get("file");
  const rules = uploadRules.image;
  if (
    !(file instanceof File) ||
    !(rules.types as readonly string[]).includes(file.type) ||
    file.size <= 0 ||
    file.size > rules.maxBytes
  ) {
    return actionError(`Choose a file in this format: ${rules.label}.`);
  }
  try {
    await saveAvatar(file);
    return actionOk({ live: true }, "Photo saved");
  } catch (error) {
    return actionFromError(error);
  }
}

export async function applyAsInstructor(userId: string, formData: FormData): Promise<ActionResult> {
  const { values, fieldErrors, valid } = validateForm(formData, {
    headline: { label: "Headline", required: true, maxLength: 100 },
    expertise: { label: "Teaching topic", required: true, maxLength: 100 },
    bio: { label: "About you", required: true, minLength: 30, maxLength: 1000 },
  });
  if (!valid) return actionError("Check the highlighted fields.", fieldErrors);
  return attempt(() => createApplication(userId, values), "Application sent");
}
