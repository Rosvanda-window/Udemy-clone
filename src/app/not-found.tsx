import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo />
      <h1 className="text-3xl font-bold">This page isn&apos;t here yet</h1>
      <p className="max-w-md text-muted-foreground">
        The address may be wrong, or this part of the site is still being built.
      </p>
      <Button asChild className="font-bold">
        <Link href={routes.home}>Go to home</Link>
      </Button>
    </main>
  );
}
