import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { hasRole } from "@/lib/roles";
import { getCurrentUser } from "@/lib/session";
import { getCart } from "@/features/cart/api";
import { listCategories } from "@/features/catalog/api";
import { getNotifications } from "@/features/notifications/api";
import { NotificationBell } from "@/features/notifications/components/notification-bell";

import { CategoriesMenu } from "./categories-menu";
import { Logo } from "./logo";
import { SearchBar } from "./search-bar";
import { UserMenu } from "./user-menu";

const iconLinkClass =
  "text-foreground hover:text-primary focus-visible:ring-ring/50 relative flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-[3px]";

/** Store/learner header (docs/ui-spec.md → Header). */
export async function SiteHeader() {
  const user = await getCurrentUser();
  const roles = user?.roles ?? [];
  const categories = (await listCategories()).map(({ slug, name }) => ({ slug, name }));
  const cartCount = user ? (await getCart(user.id)).length : 0;
  const notes = user ? await getNotifications(user.id) : [];

  return (
    <header className="sticky top-0 z-40 border-b bg-background shadow-xs">
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center gap-4 px-6">
        <Logo />
        <CategoriesMenu categories={categories} />
        <SearchBar />

        {user ? (
          <nav aria-label="Account" className="flex items-center gap-1">
            <Link
              href={hasRole(roles, "INSTRUCTOR") ? routes.instructor : routes.becomeInstructor}
              className="px-3 py-2 text-sm hover:text-primary"
            >
              Teach
            </Link>
            <Link href={routes.myLearning} className="px-3 py-2 text-sm hover:text-primary">
              My learning
            </Link>
            <Link href={routes.wishlist} aria-label="Wishlist" className={iconLinkClass}>
              <Heart className="size-5" aria-hidden />
            </Link>
            <Link
              href={routes.cart}
              aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
              className={iconLinkClass}
            >
              <ShoppingCart className="size-5" aria-hidden />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Link>
            <NotificationBell notes={notes} />
            <div className="ml-2">
              <UserMenu name={user.name} email={user.email} image={user.image} roles={roles} />
            </div>
          </nav>
        ) : (
          <nav aria-label="Account" className="flex items-center gap-2">
            <Link href={routes.cart} aria-label="Cart" className={iconLinkClass}>
              <ShoppingCart className="size-5" aria-hidden />
            </Link>
            {/* Plain anchors: /sign-in is a route handler that opens the mock or Keycloak login. */}
            <Button asChild variant="outline" className="h-10 font-bold">
              <a href={routes.signIn}>Log in</a>
            </Button>
            <Button asChild className="h-10 font-bold">
              <a href={`${routes.signIn}?register=1`}>Sign up</a>
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
}
