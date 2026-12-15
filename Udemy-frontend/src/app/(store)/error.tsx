"use client";

import { ErrorView } from "@/components/common/error-view";

export default function StoreError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorView
      {...props}
      title="We couldn't load this page"
      text="The course list is unavailable right now. Try again in a moment, or browse from the home page."
      minHeight="min-h-[50vh]"
    />
  );
}
