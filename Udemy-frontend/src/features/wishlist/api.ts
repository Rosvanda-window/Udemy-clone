import "server-only";

import { getCoursesByIds } from "@/features/catalog/api";
import { moveToCart, moveToWishlist, setWishlisted, wishlistIds } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";

export async function getWishlist(userId: string) {
  assertMocks();
  return getCoursesByIds(wishlistIds(userId));
}

export async function putWishlist(userId: string, courseId: string, on: boolean) {
  assertMocks();
  setWishlisted(userId, courseId, on);
}

export async function fromCartToWishlist(userId: string, courseId: string) {
  assertMocks();
  moveToWishlist(userId, courseId);
}

export async function fromWishlistToCart(userId: string, courseId: string) {
  assertMocks();
  moveToCart(userId, courseId);
}
