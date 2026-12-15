"use client";

import {
  createContext,
  useContext,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

type FormAction = (formData: FormData) => Promise<ActionResult | void>;

const FormState = createContext<{ errors: Record<string, string>; pending: boolean }>({
  errors: {},
  pending: false,
});

export function useFormState() {
  return useContext(FormState);
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden className={cn("size-4 animate-spin", className)} />;
}

export function reportResult(
  result: ActionResult | void,
  success?: { label: string; onClick: () => void },
): boolean {
  if (!result) return true; // the action redirected
  if (result.ok) {
    if (result.message) {
      toast.success(
        result.message,
        success ? { action: { label: success.label, onClick: success.onClick } } : undefined,
      );
    }
  } else if (!result.fieldErrors || Object.keys(result.fieldErrors).length === 0) {
    // Field errors already show next to the fields; a toast would repeat them.
    toast.error(result.message ?? "Something went wrong.");
  }
  return result.ok;
}

/** Form posting to a server action. Field errors show next to fields; typed values stay on error. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  onSuccess,
}: {
  action: FormAction;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(async () => {
      const result = await action(data);
      const fieldErrors = result?.fieldErrors ?? {};
      setErrors(fieldErrors);
      const firstInvalid = Object.keys(fieldErrors)[0];
      if (firstInvalid) {
        // Wait for the errors to render, then send focus to the first bad field.
        setTimeout(() => {
          form.querySelector<HTMLElement>(`[name="${CSS.escape(firstInvalid)}"]`)?.focus();
        }, 0);
      }
      if (reportResult(result)) {
        if (resetOnSuccess) form.reset();
        onSuccess?.();
      }
    });
  };

  return (
    <FormState.Provider value={{ errors, pending }}>
      <form onSubmit={submit} noValidate className={className}>
        {children}
      </form>
    </FormState.Provider>
  );
}

export function SubmitButton({
  children,
  className,
  pendingLabel = "Saving…",
  ...props
}: React.ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const { pending } = useFormState();
  return (
    <Button
      type="submit"
      className={cn("font-bold", className)}
      {...props}
      disabled={pending || props.disabled}
      aria-busy={pending}
    >
      {pending ? (
        <>
          <Spinner />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = useFormState().errors[name];
  return error ? (
    <p id={`${name}-error`} role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}

export function TextField({
  name,
  label,
  hint,
  ...props
}: React.ComponentProps<"input"> & { name: string; label: string; hint?: string }) {
  const { errors } = useFormState();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        className="h-11"
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...props}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  ...props
}: React.ComponentProps<"textarea"> & { name: string; label: string; hint?: string }) {
  const { errors } = useFormState();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Textarea
        id={name}
        name={name}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...props}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

export function SelectField({
  name,
  label,
  children,
  ...props
}: React.ComponentProps<"select"> & { name: string; label: string }) {
  const { errors } = useFormState();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
        {...props}
      >
        {children}
      </select>
      <FieldError name={name} />
    </div>
  );
}

/** A button that opens a form in a dialog and closes it when the action succeeds. */
export function DialogForm({
  trigger,
  title,
  description,
  submitLabel,
  action,
  children,
  destructive,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  submitLabel: string;
  action: FormAction;
  children?: ReactNode;
  destructive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="w-[520px]" aria-describedby={undefined}>
        <DialogTitle className="pr-8 text-lg font-bold">{title}</DialogTitle>
        {description && (
          <DialogDescription className="text-sm text-muted-foreground">
            {description}
          </DialogDescription>
        )}
        <ActionForm action={action} onSuccess={() => setOpen(false)} className="space-y-4">
          {children}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              autoFocus={destructive && !children}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <SubmitButton variant={destructive ? "destructive" : "default"} pendingLabel="Working…">
              {submitLabel}
            </SubmitButton>
          </div>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

/** One-click server action with a toast, a spinner and an optional "Undo" on the success toast. */
export function ActionButton({
  action,
  children,
  pendingLabel,
  undo,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick" | "action"> & {
  action: () => Promise<ActionResult | void>;
  /** Shown while the action runs; the original label stays if omitted. */
  pendingLabel?: string;
  /** Adds an "Undo" button to the success toast. */
  undo?: () => Promise<ActionResult | void>;
}) {
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<ActionResult | void>, withUndo: boolean) =>
    startTransition(async () => {
      void reportResult(
        await fn(),
        withUndo && undo ? { label: "Undo", onClick: () => run(undo, false) } : undefined,
      );
    });
  return (
    <Button
      type="button"
      {...props}
      disabled={pending || props.disabled}
      aria-busy={pending}
      onClick={() => run(action, true)}
    >
      {pending ? (
        <>
          <Spinner />
          {pendingLabel ?? children}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
