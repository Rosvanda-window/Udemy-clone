"use client";

import { Heart } from "lucide-react";
import { motion } from "motion/react";

import { ActionButton } from "@/components/common/action-form";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { setWishlistAction } from "../actions";

export function WishlistButton({
  courseId,
  wished,
  className,
}: {
  courseId: string;
  wished: boolean;
  className?: string;
}) {
  return (
    <ActionButton
      variant="outline"
      className={cn("size-12", className)}
      aria-pressed={wished}
      aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
      action={() => setWishlistAction(courseId, !wished)}
    >
      <motion.span
        key={String(wished)}
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={springs.snappy}
      >
        <Heart className={cn("size-5", wished && "fill-primary text-primary")} aria-hidden />
      </motion.span>
    </ActionButton>
  );
}
