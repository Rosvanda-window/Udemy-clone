"use client";

import { ActionButton, DialogForm, TextAreaField } from "@/components/common/action-form";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

/** Approve straight away; rejecting asks for a reason. */
export function DecisionButtons({
  approve,
  reject,
}: {
  approve: () => Promise<ActionResult>;
  reject: (formData: FormData) => Promise<ActionResult>;
}) {
  return (
    <div className="flex justify-end gap-2 border-t pt-4">
      <DialogForm
        trigger={<Button variant="outline">Reject</Button>}
        title="Why are you rejecting this?"
        submitLabel="Reject"
        action={reject}
        destructive
      >
        <TextAreaField
          name="reason"
          label="Reason"
          required
          hint="5 to 500 characters. The applicant sees this."
        />
      </DialogForm>
      <ActionButton pendingLabel="Approving…" action={approve}>
        Approve
      </ActionButton>
    </div>
  );
}
