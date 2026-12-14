"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Buy buttons. Cart, enrolment and wishlist are not saved yet; those features come next. */
export function PurchaseActions({ free, enrolled }: { free: boolean; enrolled: boolean }) {
  const [wished, setWished] = useState(false);

  if (enrolled) {
    return (
      <Button asChild className="h-12 w-full text-base font-bold">
        <Link href={routes.myLearning}>Go to course</Link>
      </Button>
    );
  }

  return (
    <div className="flex gap-2">
      <Button
        className="h-12 flex-1 text-base font-bold"
        onClick={() =>
          toast.info(free ? "Enrolment isn't built yet." : "The cart isn't built yet.")
        }
      >
        {free ? "Enroll now" : "Add to cart"}
      </Button>
      <Button
        variant="outline"
        className="size-12"
        aria-pressed={wished}
        aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        onClick={() => {
          setWished(!wished);
          toast.success(wished ? "Removed from wishlist" : "Added to wishlist");
        }}
      >
        <motion.span
          key={String(wished)}
          initial={{ scale: 0.7 }}
          animate={{ scale: 1 }}
          transition={springs.snappy}
        >
          <Heart className={cn("size-5", wished && "fill-primary text-primary")} aria-hidden />
        </motion.span>
      </Button>
    </div>
  );
}
