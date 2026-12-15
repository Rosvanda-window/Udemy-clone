"use client";

import {
  createContext,
  useContext,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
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

function report(result: ActionResult | void): boolean {
  if (!result) return true; // the action redirected
  if (result.ok) {
    if (result.message) toast.success(result.message);
  } else {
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
      setErrors(result?.fieldErrors ?? {});
      if (report(result)) {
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
  ...props
}: React.ComponentProps<typeof Button>) {
  const { pending } = useFormState();
  return (
    <Button
      type="submit"
      className={cn("font-bold", className)}
      {...props}
      disabled={pending || props.disabled}
    >
      {pending ? "Saving…" : children}
    </Button>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = useFormState().errors[name];
  return error ? (
    <p id={`${name}-error`} className="text-sm text-destructive">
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
      <Textarea id={name} name={name} aria-invalid={Boolean(errors[name])} {...props} />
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
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton variant={destructive ? "destructive" : "default"}>
              {submitLabel}
            </SubmitButton>
          </div>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

/** One-click server action with a toast. */
export function ActionButton({
  action,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick" | "action"> & {
  action: () => Promise<ActionResult | void>;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      {...props}
      disabled={pending || props.disabled}
      onClick={() => startTransition(async () => void report(await action()))}
    >
      {children}
    </Button>
  );
}
