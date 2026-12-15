import "server-only";

import { actionError, type ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";
import { getString, validateForm } from "@/lib/validation";

import { createApplication, getLatestApplication, getProfile, updateProfile } from "./api";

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

export async function applyAsInstructor(userId: string, formData: FormData): Promise<ActionResult> {
  const { values, fieldErrors, valid } = validateForm(formData, {
    headline: { label: "Headline", required: true, maxLength: 100 },
    expertise: { label: "Teaching topic", required: true, maxLength: 100 },
    bio: { label: "About you", required: true, minLength: 30, maxLength: 1000 },
  });
  if (!valid) return actionError("Check the highlighted fields.", fieldErrors);
  return attempt(() => createApplication(userId, values), "Application sent");
}
