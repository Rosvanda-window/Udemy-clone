import "server-only";

import type { CourseStatus } from "@/features/catalog/types";
import { hasEnrolled } from "@/features/learning/api";
import { getWishlist } from "@/features/wishlist/api";
import type { ActionResult } from "@/lib/action-result";
import { roundMoney } from "@/lib/format";
import { hasRole, type Role } from "@/lib/roles";
import { attempt } from "@/lib/run-action";

import { addCartItem, getCart, removeCartItem } from "./api";
import type { PurchaseState } from "./components/purchase-actions";

export async function getCartView(userId: string) {
  const items = await getCart(userId);
  return { items, total: roundMoney(items.reduce((sum, c) => sum + c.price, 0)) };
}

export const addToCart = (userId: string, courseId: string): Promise<ActionResult> =>
  attempt(() => addCartItem(userId, courseId), "Added to cart");

export const removeFromCart = (userId: string, courseId: string): Promise<ActionResult> =>
  attempt(() => removeCartItem(userId, courseId), "Removed from cart");

/** Which buy buttons this visitor gets on a course page. */
export async function getPurchaseView(
  user: { id: string; roles: readonly Role[] } | null,
  course: { id: string; instructorId: string; status: CourseStatus },
) {
  if (user && hasRole(user.roles, "ADMIN")) {
    const state: PurchaseState = "admin";
    return { state, enrolled: false, own: false, wished: false };
  }
  const enrolled = user ? await hasEnrolled(user.id, course.id) : false;
  const own = user?.id === course.instructorId;
  const wished = user ? (await getWishlist(user.id)).some((c) => c.id === course.id) : false;

  let state: PurchaseState = "guest";
  if (enrolled) state = "enrolled";
  else if (own) state = "own";
  else if (course.status !== "PUBLISHED") state = "unavailable";
  else if (user)
    state = (await getCart(user.id)).some((c) => c.id === course.id) ? "inCart" : "buy";

  return { state, enrolled, own, wished };
}
