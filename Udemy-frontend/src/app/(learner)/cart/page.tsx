import type { Metadata } from "next";

import { routes } from "@/config/site";
import { CartView } from "@/features/cart/components/cart-view";
import { getCartView } from "@/features/cart/service";
import { moveToCartAction, moveToWishlistAction } from "@/features/wishlist/actions";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Shopping cart" };

export default async function CartPage() {
  const user = await requireUser(routes.cart);
  return (
    <CartView
      {...await getCartView(user.id)}
      moveToWishlist={moveToWishlistAction}
      moveToCart={moveToCartAction}
    />
  );
}
