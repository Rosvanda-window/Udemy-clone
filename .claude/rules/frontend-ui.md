---
paths: Udemy-frontend/src/{app,components}/**
---
# Pages and components
- Follow the page layout in `docs/ui-spec.md`; reuse `components/common` and shadcn `components/ui` before creating new components.
- Brand (name, logo, colours) only from `config/brand.ts`, `public/brand/`, and theme variables — never hardcoded.
- Server Components by default; add "use client" only for interaction (player, upload, drag-reorder, countdown, filters).
- Each route segment has `loading.tsx` and `error.tsx`; each list has an empty state; error messages say what happened and what to do next.
- Desktop only (min width 1280px, no mobile breakpoints) and accessible: labels on inputs, alt text on images, keyboard-usable dialogs and menus.
- Motion: use the `components/common/motion/` helpers and the `lib/motion.ts` presets; rules in `docs/ui-spec.md` → Motion. No Tailwind `transition-*` on animated elements; respect reduced motion.
