import { Star, StarHalf } from "lucide-react";

import { formatRating, formatReviewCount } from "@/lib/format";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  className?: string;
}

/** `4.6 ★★★★½ (1,203)` */
export function RatingStars({ rating, reviewCount, className }: RatingStarsProps) {
  if (reviewCount === 0)
    return <p className={cn("text-xs text-muted-foreground", className)}>No ratings yet</p>;

  const rounded = Math.round(rating * 2) / 2;
  const label = `Rating: ${formatRating(rating)} out of 5`;

  return (
    <div className={cn("flex items-center gap-1 text-sm", className)}>
      <span className="font-bold text-rating">{formatRating(rating)}</span>
      <span className="flex items-center text-rating" role="img" aria-label={label}>
        {Array.from({ length: 5 }, (_, i) => {
          const position = i + 1;
          if (rounded >= position) {
            return <Star key={i} className="size-3.5 fill-current" aria-hidden />;
          }
          if (rounded >= position - 0.5) {
            return (
              <span key={i} className="relative size-3.5" aria-hidden>
                <Star className="absolute size-3.5" />
                <StarHalf className="absolute size-3.5 fill-current" />
              </span>
            );
          }
          return <Star key={i} className="size-3.5" aria-hidden />;
        })}
      </span>
      {reviewCount !== undefined && (
        <span className="text-xs text-muted-foreground">{formatReviewCount(reviewCount)}</span>
      )}
    </div>
  );
}
