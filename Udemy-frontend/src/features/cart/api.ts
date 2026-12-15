import "server-only";

import { getCoursesByIds } from "@/features/catalog/api";
import { addToCart, cartIds, removeFromCart } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";

export async function getCart(userId: string) {
  assertMocks();
  return getCoursesByIds(cartIds(userId));
}

export async function addCartItem(userId: string, courseId: string) {
  assertMocks();
  addToCart(userId, courseId);
}

export async function removeCartItem(userId: string, courseId: string) {
  assertMocks();
  removeFromCart(userId, courseId);
}
