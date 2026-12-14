"use server";

import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireLearner } from "@/lib/session";

import { moveFromCart, moveFromWishlist, setWishlisted } from "./service";

export async function setWishlistAction(courseId: string, on: boolean): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await setWishlisted(user.id, courseId, on));
}

export async function moveToWishlistAction(courseId: string): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await moveFromCart(user.id, courseId));
}

export async function moveToCartAction(courseId: string): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await moveFromWishlist(user.id, courseId));
}
