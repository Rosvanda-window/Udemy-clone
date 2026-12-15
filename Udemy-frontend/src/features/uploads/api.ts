import "server-only";

import { assertMocks } from "@/mocks/backend/common";
import { db, nextId } from "@/mocks/db";

/** Stands in for asking a service for a presigned upload URL. */
export async function createUploadTicket(ownerId: string, type: string, maxBytes: number) {
  assertMocks();
  const id = `${nextId("file")}-${crypto.randomUUID()}`;
  db().files.set(id, { ownerId, type, maxBytes, chunks: new Map() });
  return { id, url: `/api/mock/upload/${id}` };
}
