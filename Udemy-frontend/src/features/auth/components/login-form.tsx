"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { initialActionResult, type ActionResult } from "@/lib/action-result";

import { loginAction } from "../actions";
import { Field } from "./field";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(
    loginAction,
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
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.fieldErrors?.email}
        />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={state.fieldErrors?.password}
        />
        <Button type="submit" disabled={pending} className="h-12 w-full text-base font-bold">
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>

      <form action={action} className="mt-8 border-t pt-5">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <p className="mb-3 text-sm font-semibold">Test accounts</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            ["learner", "Learner"],
            ["instructor", "Instructor"],
            ["admin", "Admin"],
          ].map(([value, label]) => (
            <Button
              key={value}
              type="submit"
              name="demo"
              value={value}
              variant="outline"
              disabled={pending}
              className="h-11"
            >
              {label}
            </Button>
          ))}
        </div>
      </form>

      <p className="mt-6 text-center text-sm">
        New here?{" "}
        <Link
          href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-bold text-primary underline"
        >
          Sign up
        </Link>
      </p>
    </>
  );
}
