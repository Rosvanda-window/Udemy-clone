import "server-only";

import { getCoursesByIds } from "@/features/catalog/api";
import { env } from "@/config/env";
import { addToCart, cartIds, removeFromCart } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";

import * as live from "./live";

export async function getCart(userId: string) {
  if (!env.useMocks) return live.getCart();
  assertMocks();
  return getCoursesByIds(cartIds(userId));
}

export async function addCartItem(userId: string, courseId: string) {
  if (!env.useMocks) return live.addCartItem(courseId);
  assertMocks();
  addToCart(userId, courseId);
}

export async function removeCartItem(userId: string, courseId: string) {
  if (!env.useMocks) return live.removeCartItem(courseId);
  assertMocks();
  removeFromCart(userId, courseId);
}
