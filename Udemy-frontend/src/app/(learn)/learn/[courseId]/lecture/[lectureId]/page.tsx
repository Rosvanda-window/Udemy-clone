import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RatingStars } from "@/components/common/rating-stars";
import { routes } from "@/config/site";
import { PlayerView } from "@/features/learning/components/player-view";
import { getLectureView } from "@/features/learning/service";
import { ReviewForm } from "@/features/reviews/components/review-form";
import { formatDate } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Course player" };

export default async function LecturePage({
  params,
}: {
  params: Promise<{ courseId: string; lectureId: string }>;
}) {
  const { courseId, lectureId } = await params;
  const user = await requireUser(routes.lecture(courseId, lectureId));
  const room = await getLectureView(user.id, courseId, lectureId);
  if (!room) notFound();
  const { lecture } = room;

  const form = (
    <ReviewForm key={room.review?.createdAt ?? "new"} courseId={courseId} review={room.review} />
  );

  return (
    <PlayerView
      courseId={courseId}
      courseSlug={room.course.slug}
      title={room.course.title}
      sections={room.sections}
      lecture={lecture}
      completed={room.completed}
      percent={room.percent}
      finished={room.finished}
      ratingForm={form}
      reviewStamp={room.review?.createdAt ?? ""}
      overview={
        <div className="space-y-4 text-sm leading-relaxed">
          <h2 className="text-xl font-bold">{lecture.title}</h2>
          <p>{room.course.subtitle}</p>
          {room.course.description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <p className="font-bold">Instructor: {room.course.instructorName}</p>
        </div>
      }
      reviews={
        <div>
          {form}
          <ul>
            {room.reviews.map((review) => (
              <li key={review.id} className="border-b py-4 last:border-b-0">
                <p className="text-sm font-bold">{review.authorName}</p>
                <p className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</p>
                <RatingStars rating={review.rating} className="mt-1" />
                <p className="mt-1 text-sm">{review.text}</p>
              </li>
            ))}
          </ul>
        </div>
      }
    />
  );
}
