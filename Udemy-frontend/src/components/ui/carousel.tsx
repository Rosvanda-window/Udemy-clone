"use client";

import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/** Sideways row built on Embla. Children are the slides (`CarouselItem`). */
function Carousel({
  children,
  label,
  arrowClassName,
}: {
  children: React.ReactNode;
  label: string;
  /** Moves the arrows when the slides aren't course cards. */
  arrowClassName?: string;
}) {
  const [viewportRef, api] = useEmblaCarousel({ align: "start", slidesToScroll: "auto" });
  const [canPrev, setCanPrev] = React.useState(false);
  const [canNext, setCanNext] = React.useState(false);

  React.useEffect(() => {
    if (!api) return;
    const update = () => {
      setCanPrev(api.canScrollPrev());
      setCanNext(api.canScrollNext());
    };
    update();
    api.on("select", update).on("reInit", update);
    return () => {
      api.off("select", update).off("reInit", update);
    };
  }, [api]);

  const arrow =
    "bg-background border-foreground focus-visible:ring-ring/50 absolute top-[72px] z-10 flex size-11 items-center justify-center rounded-full border shadow-md outline-none focus-visible:ring-[3px] hover:bg-accent";

  return (
    <div className="relative" role="region" aria-roledescription="carousel" aria-label={label}>
      <div ref={viewportRef} className="overflow-hidden">
        <div className="-ml-4 flex py-1">{children}</div>
      </div>
      {canPrev && (
        <button
          type="button"
          aria-label="Previous"
          className={cn(arrow, "-left-5", arrowClassName)}
          onClick={() => api?.scrollPrev()}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
      )}
      {canNext && (
        <button
          type="button"
          aria-label="Next"
          className={cn(arrow, "-right-5", arrowClassName)}
          onClick={() => api?.scrollNext()}
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      )}
    </div>
  );
}

function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("min-w-0 shrink-0 grow-0 basis-1/5 pl-4", className)} {...props} />;
}

export { Carousel, CarouselItem };
