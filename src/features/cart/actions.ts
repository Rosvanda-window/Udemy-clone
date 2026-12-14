"use server";

import { routes } from "@/config/site";
import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireLearner } from "@/lib/session";

import { addToCart, removeFromCart } from "./service";

export async function addToCartAction(courseId: string): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await addToCart(user.id, courseId));
}

export async function removeFromCartAction(courseId: string): Promise<ActionResult> {
  const user = await requireLearner(routes.cart);
  return refresh(await removeFromCart(user.id, courseId));
}
