/** Mock mode only: serves uploaded files, with Range support so video can seek. */
import { env } from "@/config/env";
import { db } from "@/mocks/db";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!env.useMocks) return new Response(null, { status: 404 });
  // A video address ends in its extension (".mp4"); the id itself has no dot.
  const file = db().files.get((await params).id.split(".")[0]!);
  if (!file?.bytes) return new Response(null, { status: 404 });

  const size = file.bytes.length;
  const headers: Record<string, string> = {
    "Content-Type": file.type,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  };
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) return new Response(Buffer.from(file.bytes), { headers });

  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : size - 1, size - 1);
  if (start >= size || start > end)
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  return new Response(Buffer.from(file.bytes.subarray(start, end + 1)), { status: 206, headers });
}
