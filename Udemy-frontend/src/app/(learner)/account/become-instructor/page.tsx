import type { Metadata } from "next";
import Link from "next/link";

import {
  ActionForm,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/common/action-form";
import { PageHeader, StatusBadge } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { applyInstructorAction } from "@/features/account/actions";
import { getInstructorApplicationView } from "@/features/account/service";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Become an instructor" };

export default async function BecomeInstructorPage() {
  const user = await requireUser(routes.becomeInstructor);
  const { profile, application } = await getInstructorApplicationView(user.id);
  const hasRole = user.roles.includes("INSTRUCTOR");
  const approved = hasRole || profile.roles.includes("INSTRUCTOR");
  const pending = !approved && application?.status === "PENDING";
  const canApply = !approved && !pending;

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <PageHeader title="Become an instructor" />

      {approved && (
        <div className="space-y-3 rounded-lg border p-6">
          <StatusBadge status="APPROVED" />
          <p className="font-bold">You&apos;re an instructor.</p>
          {hasRole ? (
            <Button asChild className="font-bold">
              <Link href={routes.instructor}>Open the instructor area</Link>
            </Button>
          ) : (
            <p className="text-sm">Log out and log in again to open the instructor area.</p>
          )}
        </div>
      )}

      {pending && (
        <div className="space-y-2 rounded-lg border p-6">
          <StatusBadge status="PENDING" />
          <p className="font-bold">Your application is waiting for an admin.</p>
          <p className="text-sm text-muted-foreground">
            You&apos;ll get a notification when it&apos;s decided.
          </p>
        </div>
      )}

      {canApply && (
        <>
          {application?.status === "REJECTED" && (
            <div className="mb-6 space-y-2 rounded-lg bg-accent p-4 text-sm">
              <StatusBadge status="REJECTED" />
              <p>Reason: {application.reason}</p>
              <p>You can change your answers and apply again.</p>
            </div>
          )}
          <p className="mb-6 text-muted-foreground">
            Tell us what you want to teach. An admin reviews each application.
          </p>
          <ActionForm action={applyInstructorAction} className="space-y-5">
            <TextField
              name="headline"
              label="Headline"
              placeholder="For example: Backend developer"
              defaultValue={application?.headline ?? profile.headline}
            />
            <TextField
              name="expertise"
              label="Teaching topic"
              defaultValue={application?.expertise}
            />
            <TextAreaField
              name="bio"
              label="About you"
              rows={5}
              hint="At least 30 characters."
              defaultValue={application?.bio ?? profile.bio}
            />
            <SubmitButton pendingLabel="Sending…">Send application</SubmitButton>
          </ActionForm>
        </>
      )}
    </div>
  );
}
