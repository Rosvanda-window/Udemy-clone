import { env } from "@/config/env";

import { getNotifications } from "../api";
import { KnockNotificationBell } from "./knock-notification-bell";
import { NotificationBell } from "./notification-bell";

/**
 * The bell in the headers.
 * Mock mode: local fake notifications. Live mode with Knock keys: the Knock in-app feed.
 * Live mode without keys: an empty bell, so the header still works.
 */
export async function NotificationCenter({ userId }: { userId: string }) {
  if (!env.useMocks && env.knockPublicKey && env.knockFeedChannelId) {
    return (
      <KnockNotificationBell
        userId={userId}
        publicKey={env.knockPublicKey}
        channelId={env.knockFeedChannelId}
      />
    );
  }
  return <NotificationBell notes={await getNotifications(userId)} />;
}
