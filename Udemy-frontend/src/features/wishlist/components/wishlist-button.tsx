"use client";

import { useOptimistic, useTransition } from "react";
import { Heart } from "lucide-react";
import { motion } from "motion/react";

import { reportResult } from "@/components/common/action-form";
import { Button } from "@/components/ui/button";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { setWishlistAction } from "../actions";

/** The heart fills at once; if the server says no, it flips back and a toast explains. */
export function WishlistButton({
  courseId,
  wished,
  className,
}: {
  courseId: string;
  wished: boolean;
  className?: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(wished);
  const [pending, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      const next = !optimistic;
      setOptimistic(next);
      reportResult(await setWishlistAction(courseId, next));
    });

  return (
    <Button
      type="button"
      variant="outline"
      className={cn("size-12", className)}
      aria-pressed={optimistic}
      aria-label={optimistic ? "Remove from wishlist" : "Add to wishlist"}
      disabled={pending}
      onClick={toggle}
    >
      <motion.span
        key={String(optimistic)}
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={springs.snappy}
      >
        <Heart className={cn("size-5", optimistic && "fill-primary text-primary")} aria-hidden />
      </motion.span>
    </Button>
  );
}
