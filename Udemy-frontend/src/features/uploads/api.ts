import "server-only";

import { env } from "@/config/env";
import { ApiError } from "@/lib/api-error";
import { db, nextId } from "@/mocks/db";

/**
 * Mock mode keeps uploaded files in this Next.js app. Real uploads need S3
 * (pictures) and Mux (video); until those are set up, live mode says so
 * instead of failing with a confusing 404.
 */
export async function createUploadTicket(ownerId: string, type: string, maxBytes: number) {
  if (!env.useMocks) {
    throw new ApiError({
      status: 503,
      code: "UPLOADS_NOT_CONFIGURED",
      message: "Picture and video uploads are not set up yet (S3 and Mux are still missing).",
    });
  }
  const id = `${nextId("file")}-${crypto.randomUUID()}`;
  db().files.set(id, { ownerId, type, maxBytes, chunks: new Map() });
  return { id, url: `/api/mock/upload/${id}` };
}
