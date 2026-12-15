import "server-only";

import * as live from "@/features/cart/live";
import { getCoursesByIds } from "@/features/catalog/api";
import { env } from "@/config/env";
import { moveToCart, moveToWishlist, setWishlisted, wishlistIds } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";

export async function getWishlist(userId: string) {
  if (!env.useMocks) return live.getWishlist();
  assertMocks();
  return getCoursesByIds(wishlistIds(userId));
}

export async function putWishlist(userId: string, courseId: string, on: boolean) {
  if (!env.useMocks) return live.putWishlist(courseId, on);
  assertMocks();
  setWishlisted(userId, courseId, on);
}

export async function fromCartToWishlist(userId: string, courseId: string) {
  if (!env.useMocks) return live.fromCartToWishlist(courseId);
  assertMocks();
  moveToWishlist(userId, courseId);
}

export async function fromWishlistToCart(userId: string, courseId: string) {
  if (!env.useMocks) return live.fromWishlistToCart(courseId);
  assertMocks();
  moveToCart(userId, courseId);
}
