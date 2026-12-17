"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { NotificationBell, type Note } from "./notification-bell";

const KNOCK_API = "https://api.knock.app/v1";
const POLL_MS = 30_000;

interface KnockBlock {
  name?: string;
  rendered?: string;
}

interface KnockEntry {
  id: string;
  inserted_at: string;
  read_at: string | null;
  blocks?: KnockBlock[];
}

/** Knock renders the message body as HTML. The bell shows plain text only. */
function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** A link to this site becomes a relative link, so the click stays in the same tab. */
function localHref(url: string | undefined): string {
  if (!url) return "/";
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin ? parsed.pathname + parsed.search : url;
  } catch {
    return "/";
  }
}

function toNote(entry: KnockEntry): Note {
  const block = (name: string) => entry.blocks?.find((b) => b.name === name)?.rendered;
  return {
    id: entry.id,
    title: "",
    body: plainText(block("body") ?? ""),
    href: localHref(block("action_url")),
    createdAt: entry.inserted_at,
    read: entry.read_at !== null,
  };
}

/**
 * The bell with real messages from the Knock in-app feed.
 * Only the public key is used here, so it is safe in the browser.
 * The user id is the same id that notification-service sends to Knock (the Keycloak user id).
 */
export function KnockNotificationBell({
  userId,
  publicKey,
  channelId,
}: {
  userId: string;
  publicKey: string;
  channelId: string;
}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const notesRef = useRef<Note[]>([]);
  notesRef.current = notes;

  const call = useCallback(
    (path: string, init?: RequestInit) =>
      fetch(`${KNOCK_API}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${publicKey}`,
          "Content-Type": "application/json",
        },
      }),
    [publicKey],
  );

  const load = useCallback(async () => {
    try {
      const response = await call(
        `/users/${encodeURIComponent(userId)}/feeds/${encodeURIComponent(channelId)}?page_size=10`,
      );
      // 404 = Knock does not know this user yet (no message was sent to them). That is an empty feed.
      if (!response.ok) return;
      const body = (await response.json()) as { entries?: KnockEntry[] };
      setNotes((body.entries ?? []).map(toNote));
    } catch {
      // Offline or blocked: keep the old list, try again at the next poll.
    }
  }, [call, userId, channelId]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const markRead = useCallback(async () => {
    const ids = notesRef.current.filter((n) => !n.read).map((n) => n.id);
    if (ids.length === 0) return;
    setNotes((list) => list.map((n) => ({ ...n, read: true })));
    try {
      const init = { method: "POST", body: JSON.stringify({ message_ids: ids }) };
      await Promise.all([call("/messages/batch/seen", init), call("/messages/batch/read", init)]);
    } catch {
      // The next poll shows the real state.
    }
  }, [call]);

  return <NotificationBell notes={notes} onMarkRead={markRead} />;
}
