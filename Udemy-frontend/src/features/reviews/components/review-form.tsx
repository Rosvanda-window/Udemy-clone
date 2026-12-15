"use client";

import { useState } from "react";
import { Star } from "lucide-react";

import {
  ActionForm,
  FieldError,
  SubmitButton,
  TextAreaField,
} from "@/components/common/action-form";
import { cn } from "@/lib/utils";

import { saveReviewAction } from "../actions";

/** One review per learner per course; saving again edits it. */
export function ReviewForm({
  courseId,
  review,
  onSaved,
}: {
  courseId: string;
  review: { rating: number; text: string } | null;
  onSaved?: () => void;
}) {
  const [rating, setRating] = useState(review?.rating ?? 0);

  return (
    <ActionForm
      action={saveReviewAction.bind(null, courseId)}
      onSuccess={onSaved}
      className="mt-6 space-y-3 rounded-lg bg-secondary p-5"
    >
      <fieldset>
        <legend className="font-bold">{review ? "Edit your review" : "Leave a rating"}</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className="cursor-pointer rounded has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
            >
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                className="sr-only"
              />
              <Star
                className={cn("size-8 text-rating", value <= rating && "fill-current")}
                aria-hidden
              />
              <span className="sr-only">{value} stars</span>
            </label>
          ))}
        </div>
        <FieldError name="rating" />
      </fieldset>
      <TextAreaField
        name="text"
        label="Your review (optional)"
        defaultValue={review?.text ?? ""}
        className="bg-background"
      />
      <SubmitButton>{review ? "Save review" : "Submit review"}</SubmitButton>
    </ActionForm>
  );
}
