import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";

export const metadata: Metadata = { title: "Signed out" };

export default function SignedOutPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">You&apos;re signed out</h1>
        <p className="text-muted-foreground">
          Your session has ended. Log in again to continue learning.
        </p>
      </div>
      <div className="flex gap-2">
        <Button asChild className="font-bold">
          <a href={routes.signIn}>Log in</a>
        </Button>
        <Button asChild variant="outline">
          <Link href={routes.home}>Go to home</Link>
        </Button>
      </div>
    </main>
  );
}
