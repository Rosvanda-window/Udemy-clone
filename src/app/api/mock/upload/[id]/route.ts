/** Mock mode only: stands in for the S3 / Mux upload URL. Accepts one PUT or several chunks. */
import { env } from "@/config/env";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/mocks/db";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!env.useMocks) return new Response(null, { status: 404 });
  const user = await getCurrentUser();
  const file = db().files.get((await params).id);
  if (!user || !file || file.ownerId !== user.id || file.bytes)
    return new Response(null, { status: 403 });

  const chunk = new Uint8Array(await request.arrayBuffer());
  const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(request.headers.get("content-range") ?? "");
  const start = range ? Number(range[1]) : 0;
  const total = range ? Number(range[3]) : chunk.length;
  if (total > file.maxBytes || start + chunk.length > total)
    return new Response(null, { status: 413 });

  file.chunks.set(start, chunk);
  const received = [...file.chunks.values()].reduce((sum, c) => sum + c.length, 0);
  if (received < total) return new Response(null, { status: 308 });

  const bytes = new Uint8Array(total);
  for (const [offset, part] of file.chunks) bytes.set(part, offset);
  file.bytes = bytes;
  file.chunks.clear();
  return new Response(null, { status: 200 });
}
