import { getCompletion } from "@/features/learning/api";
import { certificatePdf } from "@/features/learning/certificate-pdf";
import { getCurrentUser } from "@/lib/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return new Response("Log in to get your certificate.", { status: 401 });

  const completion = await getCompletion(user.id, (await params).courseId);
  if (!completion) return new Response("Finish the course first.", { status: 403 });

  const bytes = await certificatePdf({
    learner: user.name,
    course: completion.courseTitle,
    instructor: completion.instructor,
    completedAt: completion.completedAt,
  });
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="certificate-${completion.courseSlug}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
