import Link from "next/link";

import { routes } from "@/config/site";
import { getNotifications } from "@/features/notifications/api";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import type { CurrentUser } from "@/lib/session";

import { UserMenu } from "./user-menu";

export async function DashboardTopBar({ user }: { user: CurrentUser }) {
  return (
    <>
      <Link href={routes.home} className="px-2 text-sm font-bold hover:text-primary">
        Student view
      </Link>
      <NotificationBell notes={await getNotifications(user.id)} />
      <UserMenu name={user.name} email={user.email} image={user.image} roles={user.roles} />
    </>
  );
}
