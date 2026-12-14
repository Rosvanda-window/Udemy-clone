/** Site-wide settings that are not brand-specific. */
export const site = {
  currency: "USD",
  locale: "en-US",
  defaultPageSize: 12,
  maxPageSize: 100,
} as const;

/** Routes that need a signed-in user (see src/proxy.ts). */
export const protectedPrefixes = [
  "/my-learning",
  "/cart",
  "/checkout",
  "/payment",
  "/orders",
  "/account",
  "/learn",
] as const;

/**
 * Buying, learning and teaching pages. Admin accounts are kept out of them (see
 * docs/phase1-scope.md): an admin who wants to learn or teach uses a separate account.
 */
export const adminBlockedPrefixes = [
  "/my-learning",
  "/cart",
  "/checkout",
  "/payment",
  "/orders",
  "/learn",
  "/account/become-instructor",
  "/instructor",
] as const;

/** Routes that need a specific realm role (see src/proxy.ts). */
export const roleProtectedPrefixes = [
  { prefix: "/instructor", role: "INSTRUCTOR" },
  { prefix: "/admin", role: "ADMIN" },
] as const;

export const routes = {
  home: "/",
  search: "/search",
  signIn: "/sign-in",
  signedOut: "/signed-out",
  myLearning: "/my-learning",
  checkout: "/checkout",
  payment: (id: string) => `/payment/${id}`,
  learn: (courseId: string) => `/learn/${courseId}`,
  lecture: (courseId: string, lectureId: string) => `/learn/${courseId}/lecture/${lectureId}`,
  studioCourse: (courseId: string) => `/instructor/courses/${courseId}`,
  studioNewCourse: "/instructor/courses/new",
  performance: "/instructor/performance",
  wishlist: "/my-learning?tab=wishlist",
  cart: "/cart",
  orders: "/orders",
  account: "/account",
  becomeInstructor: "/account/become-instructor",
  instructor: "/instructor",
  admin: "/admin",
  category: (slug: string) => `/category/${slug}`,
  course: (slug: string) => `/course/${slug}`,
} as const;
