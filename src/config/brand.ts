/**
 * Brand settings. The brand name and logo live only here, in public/brand/,
 * and in the theme variables in src/app/globals.css.
 */
export const brand = {
  name: "Rean",
  tagline: "Learn one lesson at a time",
  logo: {
    /** Mark only; the wordmark is rendered from `name` so it uses the brand font. */
    src: "/brand/logo.svg",
    size: 34,
  },
} as const;

export type Brand = typeof brand;
