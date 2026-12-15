import { useEffect, useRef, useState, type PointerEvent } from "react";

/**
 * Makes a dropdown menu open on mouse hover while click and keyboard keep working.
 * Spread `root` on the menu, `trigger` on its button and `content` on each panel.
 */
export function useHoverMenu() {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const byMouse = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  // The close delay lets the mouse cross the gap between the button and the panel.
  const schedule = (next: boolean) => (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => {
        if (next) byMouse.current = true;
        setOpen(next);
      },
      next ? 100 : 250,
    );
  };
  const hover = { onPointerEnter: schedule(true), onPointerLeave: schedule(false) };

  const change = (next: boolean) => {
    clearTimeout(timer.current);
    byMouse.current = false;
    setOpen(next);
  };

  return {
    close: () => change(false),
    root: { open, onOpenChange: change, modal: false },
    trigger: {
      ...hover,
      // A click on the button must not close the menu that hovering just opened.
      onPointerDown: (event: PointerEvent) => {
        if (open && event.pointerType === "mouse") event.preventDefault();
      },
    },
    content: {
      ...hover,
      // Leaving a hover-opened menu shouldn't put a focus ring on the button.
      onCloseAutoFocus: (event: Event) => {
        if (byMouse.current) event.preventDefault();
      },
    },
  };
}
