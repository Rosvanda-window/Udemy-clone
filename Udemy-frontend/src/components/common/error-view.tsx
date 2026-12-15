"use client";

import { useEffect } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

/** Shared body of every `error.tsx`: says what happened, what to do next, and a reference for support. */
export function ErrorView({
  error,
  reset,
  title = "Something went wrong",
  text = "We couldn't load this page. This is usually temporary: try again in a moment.",
  homeHref = "/",
  homeLabel = "Go to home",
  minHeight = "min-h-[60vh]",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  text?: string;
  homeHref?: string;
  homeLabel?: string;
  minHeight?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className={`mx-auto flex ${minHeight} max-w-lg flex-col items-center justify-center gap-4 px-6 text-center`}
    >
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
      <div className="flex gap-2">
        <Button onClick={() => reset()}>Try again</Button>
        <Button asChild variant="outline">
          <Link href={homeHref}>{homeLabel}</Link>
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Still not working? Contact support
        {error.digest ? (
          <>
            {" "}
            and quote reference <code className="font-mono">{error.digest}</code>
          </>
        ) : null}
        .
      </p>
    </div>
  );
}
