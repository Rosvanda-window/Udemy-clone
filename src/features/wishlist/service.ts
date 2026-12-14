import "server-only";

import type { ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";

import { fromCartToWishlist, fromWishlistToCart, putWishlist } from "./api";

export const setWishlisted = (
  userId: string,
  courseId: string,
  on: boolean,
): Promise<ActionResult> =>
  attempt(
    () => putWishlist(userId, courseId, on),
    on ? "Added to wishlist" : "Removed from wishlist",
  );

export const moveFromCart = (userId: string, courseId: string): Promise<ActionResult> =>
  attempt(() => fromCartToWishlist(userId, courseId), "Moved to wishlist");

export const moveFromWishlist = (userId: string, courseId: string): Promise<ActionResult> =>
  attempt(() => fromWishlistToCart(userId, courseId), "Moved to cart");
