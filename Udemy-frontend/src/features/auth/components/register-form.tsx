"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { initialActionResult, type ActionResult } from "@/lib/action-result";

import { registerAction } from "../actions";
import { Field } from "./field";

export function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(
    registerAction,
    initialActionResult,
  );

  useEffect(() => {
    if (!state.ok && state.message) toast.error(state.message);
  }, [state]);

  return (
    <>
      <form action={action} noValidate className="space-y-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Field
          name="name"
          label="Full name"
          autoComplete="name"
          defaultValue={state.values?.name}
          error={state.fieldErrors?.name}
        />
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.fieldErrors?.email}
        />
        <Field
          name="password"
          label="Password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
          error={state.fieldErrors?.password}
        />
        <Button type="submit" disabled={pending} className="h-12 w-full text-base font-bold">
          {pending ? "Signing up…" : "Sign up"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        Already have an account?{" "}
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-bold text-primary underline"
        >
          Log in
        </Link>
      </p>
    </>
  );
}
