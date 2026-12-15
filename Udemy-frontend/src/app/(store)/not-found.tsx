import Link from "next/link";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";

/** Not-found inside the store layout, which already has the header and logo. */
export default function StoreNotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">We couldn&apos;t find that page</h1>
      <p className="text-muted-foreground">
        The address may be wrong, or the course isn&apos;t published any more.
      </p>
      <Button asChild className="font-bold">
        <Link href={routes.search}>Browse courses</Link>
      </Button>
    </div>
  );
}
