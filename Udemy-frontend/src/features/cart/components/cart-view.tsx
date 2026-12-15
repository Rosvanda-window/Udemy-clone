import { PageHeader } from "@/components/common/page-parts";
import type { CourseSummary } from "@/features/catalog/types";
import type { ActionResult } from "@/lib/action-result";

import { addToCartAction, removeFromCartAction } from "../actions";
import { CartItems } from "./cart-items";

export function CartView({
  items,
  moveToWishlist,
  moveToCart,
}: {
  items: CourseSummary[];
  total: number;
  moveToWishlist: (courseId: string) => Promise<ActionResult>;
  /** Undo for "Move to wishlist". */
  moveToCart: (courseId: string) => Promise<ActionResult>;
}) {
  return (
    <div className="mx-auto max-w-[1340px] px-6 py-8">
      <PageHeader title="Shopping cart" />
      <CartItems
        items={items}
        remove={removeFromCartAction}
        add={addToCartAction}
        moveToWishlist={moveToWishlist}
        moveToCart={moveToCart}
      />
    </div>
  );
}
