import type { Metadata } from "next";
import Link from "next/link";

import {
  ActionForm,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/common/action-form";
import { ImageUpload } from "@/components/common/image-upload";
import { PageHeader } from "@/components/common/page-parts";
import { routes } from "@/config/site";
import { saveProfileAction, uploadAvatarAction } from "@/features/account/actions";
import { getProfile } from "@/features/account/api";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

export default async function AccountPage() {
  const user = await requireUser(routes.account);
  const profile = await getProfile(user.id);

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <PageHeader title="Profile">
        {!user.roles.includes("ADMIN") && (
          <Link href={routes.becomeInstructor} className="text-sm font-bold text-primary underline">
            Teach on Rean
          </Link>
        )}
      </PageHeader>
      <ActionForm action={saveProfileAction} className="space-y-5">
        <ImageUpload
          name="avatarUrl"
          label="Photo"
          current={profile.avatarUrl}
          shape="round"
          upload={uploadAvatarAction}
        />
        <TextField name="name" label="Name" defaultValue={profile.name} autoComplete="name" />
        <TextField
          name="email"
          label="Email"
          defaultValue={profile.email}
          disabled
          hint="Your email is managed by your login."
        />
        <TextField name="headline" label="Headline" defaultValue={profile.headline} />
        <TextAreaField name="bio" label="Bio" defaultValue={profile.bio} rows={5} />
        <SubmitButton>Save profile</SubmitButton>
      </ActionForm>
    </div>
  );
}
