"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Popover from "@radix-ui/react-popover";

import { PopoverContent } from "@/components/ui/popover";

/**
 * Shows `preview` beside its children while the mouse rests on them. Mouse only, and
 * only an extra: everything in the preview must also be reachable from the card.
 */
export function HoverPreview({ children, preview }: { children: ReactNode; preview: ReactNode }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The delay avoids flashes on the way past, and lets the mouse cross to the preview.
  const schedule = (next: boolean) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), next ? 250 : 150);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const hover = {
    onPointerEnter: () => schedule(true),
    onPointerLeave: () => schedule(false),
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <div className="h-full" {...hover}>
          {children}
        </div>
      </Popover.Anchor>
      <PopoverContent
        {...hover}
        side="right"
        collisionPadding={16}
        className="w-[340px] p-5"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {preview}
        <Popover.Arrow className="fill-popover drop-shadow-sm" width={16} height={8} />
      </PopoverContent>
    </Popover.Root>
  );
}
