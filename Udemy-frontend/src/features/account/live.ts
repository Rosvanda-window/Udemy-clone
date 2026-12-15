import "server-only";

import { api } from "@/lib/api-client";
import { isRole, type Role } from "@/lib/roles";

/** user-service `UserProfileResponse`. */
export interface ApiUserProfile {
  id: string;
  email: string;
  name: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  roles: string[];
  createdAt: string;
}

/** user-service `ApplicationResponse`. */
export interface ApiApplication {
  id: string;
  userId: string;
  name: string | null;
  email: string | null;
  headline: string;
  bio: string;
  expertise: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason: string | null;
  createdAt: string;
}

export function toApplication(application: ApiApplication) {
  return {
    id: application.id,
    userId: application.userId,
    headline: application.headline,
    bio: application.bio,
    expertise: application.expertise,
    status: application.status,
    reason: application.reason ?? undefined,
    createdAt: application.createdAt,
  };
}

export async function getProfile() {
  const profile = await api.get<ApiUserProfile>("/api/v1/users/me");
  return {
    name: profile.name,
    email: profile.email,
    headline: profile.headline ?? "",
    bio: profile.bio ?? "",
    avatarUrl: profile.avatarUrl,
    roles: (profile.roles ?? []).filter(isRole) as Role[],
  };
}

export async function updateProfile(input: { name: string; headline: string; bio: string }) {
  await api.put("/api/v1/users/me", {
    name: input.name,
    headline: input.headline,
    bio: input.bio,
    // Avatars need the S3 upload, which is not set up yet: keep the saved one.
    avatarKey: null,
  });
}

export async function getLatestApplication() {
  // 204 No Content when the user never applied.
  const application = await api.get<ApiApplication | undefined>(
    "/api/v1/instructor-applications/me",
  );
  return application ? toApplication(application) : null;
}

export async function createApplication(input: {
  headline: string;
  bio: string;
  expertise: string;
}) {
  await api.post("/api/v1/instructor-applications", input);
}
