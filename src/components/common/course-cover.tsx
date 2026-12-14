import Image from "next/image";
import { BarChart3, Briefcase, Code2, Megaphone, PenTool, Server, Sprout } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Cover art for a course with no thumbnail: a colour and icon per category, and a
 * "rising lessons" shape that changes from course to course. Decorative only.
 */
const styles = {
  development: { color: "#6d28d2", Icon: Code2 },
  business: { color: "#3b2a82", Icon: Briefcase },
  "it-and-software": { color: "#1f2456", Icon: Server },
  design: { color: "#8b2fc9", Icon: PenTool },
  marketing: { color: "#a21caf", Icon: Megaphone },
  "data-science": { color: "#1e5a8a", Icon: BarChart3 },
  "personal-development": { color: "#0f6b70", Icon: Sprout },
} as const;

function hash(value: string): number {
  return [...value].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
}

export function CourseCover({
  slug,
  categorySlug,
  className,
}: {
  slug: string;
  categorySlug?: string;
  className?: string;
}) {
  const style = styles[categorySlug as keyof typeof styles] ?? styles.development;
  const seed = hash(slug);
  const bars = Array.from({ length: 5 }, (_, i) => 18 + i * 9 + ((seed >> (i * 3)) % 14));

  return (
    <div
      aria-hidden
      className={cn("relative size-full overflow-hidden", className)}
      style={{ background: style.color }}
    >
      <svg
        viewBox="0 0 160 90"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <circle cx={20 + (seed % 60)} cy={-6} r={34 + (seed % 16)} fill="#fff" opacity="0.08" />
        {bars.map((height, i) => (
          <rect
            key={i}
            x={78 + i * 16}
            y={90 - height}
            width="12"
            height={height + 4}
            rx="3"
            fill="#fff"
            opacity={0.12 + i * 0.07}
          />
        ))}
      </svg>
      <style.Icon
        className="absolute bottom-[14%] left-[9%] size-[24%] text-white"
        strokeWidth={1.6}
      />
    </div>
  );
}

/** The uploaded thumbnail, or the drawn cover when there is none. Fills its parent. */
export function CourseThumbnail({
  course,
}: {
  course: { slug: string; categorySlug?: string; thumbnailUrl: string | null };
}) {
  if (!course.thumbnailUrl)
    return <CourseCover slug={course.slug} categorySlug={course.categorySlug} />;
  return (
    <div className="relative size-full">
      <Image
        src={course.thumbnailUrl}
        alt=""
        fill
        sizes="360px"
        unoptimized
        className="object-cover"
      />
    </div>
  );
}
