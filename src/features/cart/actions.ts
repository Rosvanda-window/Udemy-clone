"use server";

import { routes } from "@/config/site";
import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireUser } from "@/lib/session";

import { addToCart, removeFromCart } from "./service";

export async function addToCartAction(courseId: string): Promise<ActionResult> {
  const user = await requireUser();
  return refresh(await addToCart(user.id, courseId));
}

export async function removeFromCartAction(courseId: string): Promise<ActionResult> {
  const user = await requireUser(routes.cart);
  return refresh(await removeFromCart(user.id, courseId));
}
