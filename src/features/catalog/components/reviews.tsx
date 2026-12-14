"use client";

import { useState } from "react";
import { Star } from "lucide-react";

import { RatingStars } from "@/components/common/rating-stars";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatDate, formatRating, formatNumber } from "@/lib/format";

import type { Review } from "../types";

const STEP = 4;

export function Reviews({
  rating,
  reviewCount,
  breakdown,
  reviews,
}: {
  rating: number;
  reviewCount: number;
  breakdown: number[];
  reviews: Review[];
}) {
  const [shown, setShown] = useState(STEP);

  if (reviewCount === 0) {
    return (
      <section aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="text-2xl font-bold">
          Learner reviews
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">No reviews yet.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="text-2xl font-bold">
        Learner reviews
      </h2>
      <div className="mt-4 flex gap-8">
        <div className="text-center">
          <p className="font-display text-6xl font-extrabold text-rating">{formatRating(rating)}</p>
          <p className="text-sm text-muted-foreground">{formatNumber(reviewCount)} ratings</p>
        </div>
        <ul className="flex-1 space-y-1.5">
          {breakdown.map((percent, i) => (
            <li key={i} className="flex items-center gap-3 text-sm">
              <span className="flex w-10 items-center gap-1">
                {5 - i} <Star className="size-3.5 fill-current text-rating" aria-label="stars" />
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full bg-rating" style={{ width: `${percent}%` }} />
              </span>
              <span className="w-10 text-right text-muted-foreground">{percent}%</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-x-8">
        {reviews.slice(0, shown).map((review) => (
          <li key={review.id} className="border-t py-4">
            <div className="flex items-center gap-3">
              <Avatar className="size-10">
                <AvatarFallback className="bg-wine text-sm font-bold text-white">
                  {review.authorName
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-bold">{review.authorName}</p>
                <p className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</p>
              </div>
            </div>
            <RatingStars rating={review.rating} className="mt-2" />
            <p className="mt-1 text-sm">{review.text}</p>
          </li>
        ))}
      </ul>
      {shown < reviews.length && (
        <Button variant="outline" className="mt-2 font-bold" onClick={() => setShown(shown + STEP)}>
          Show more reviews
        </Button>
      )}
    </section>
  );
}
