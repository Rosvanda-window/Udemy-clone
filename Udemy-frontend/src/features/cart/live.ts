import "server-only";

import { getCoursesBySlugs } from "@/features/catalog/live";
import type { CourseSummary } from "@/features/catalog/types";
import { api } from "@/lib/api-client";

/** order-service `CartResponse`. */
interface ApiCart {
  items: Array<{
    courseId: string;
    slug: string;
    title: string;
    instructorName: string;
    price: number;
  }>;
  total: number;
}

/** order-service `WishlistItemResponse`. */
interface ApiWishlistItem {
  courseId: string;
  slug: string;
  title: string;
  instructorName: string;
  price: number;
  addedAt: string;
}

/**
 * The cart and wishlist rows hold only the basics, so each course is read from
 * the catalog to fill the card (picture, rating, length).
 */
async function fill(slugs: string[]): Promise<CourseSummary[]> {
  return getCoursesBySlugs(slugs);
}

export async function getCart(): Promise<CourseSummary[]> {
  const cart = await api.get<ApiCart>("/api/v1/cart");
  return fill(cart.items.map((item) => item.slug));
}

export async function addCartItem(courseId: string) {
  await api.put(`/api/v1/cart/items/${courseId}`);
}

export async function removeCartItem(courseId: string) {
  await api.delete(`/api/v1/cart/items/${courseId}`);
}

export async function getWishlist(): Promise<CourseSummary[]> {
  const items = await api.get<ApiWishlistItem[]>("/api/v1/wishlist");
  return fill(items.map((item) => item.slug));
}

export async function putWishlist(courseId: string, on: boolean) {
  if (on) await api.put(`/api/v1/wishlist/${courseId}`);
  else await api.delete(`/api/v1/wishlist/${courseId}`);
}

/** Moving a course is two calls: the backend has no "move" endpoint. */
export async function fromCartToWishlist(courseId: string) {
  await api.put(`/api/v1/wishlist/${courseId}`);
  await api.delete(`/api/v1/cart/items/${courseId}`);
}

/** Adding to the cart removes the course from the wishlist on the backend. */
export async function fromWishlistToCart(courseId: string) {
  await api.put(`/api/v1/cart/items/${courseId}`);
}
