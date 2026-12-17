"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

import { markNotificationsReadAction } from "../actions";

export interface Note {
  id: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  read: boolean;
}

/** The bell. `onMarkRead` is called when it closes with unread notes; the default marks the mock ones. */
export function NotificationBell({
  notes,
  onMarkRead,
}: {
  notes: Note[];
  onMarkRead?: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const unread = notes.filter((n) => !n.read).length;

  const change = (value: boolean) => {
    setOpen(value);
    if (!value && unread > 0)
      startTransition(async () => {
        if (onMarkRead) await onMarkRead();
        else await markNotificationsReadAction();
      });
  };

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger
        aria-label={`Notifications, ${unread} unread`}
        className="relative flex size-10 items-center justify-center rounded-full text-foreground outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">
            {unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-96 w-80 overflow-y-auto p-0">
        <p className="border-b px-4 py-3 font-bold">Notifications</p>
        {notes.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No notifications yet.
          </p>
        ) : (
          <ul>
            {notes.map((note) => (
              <li key={note.id} className="border-b last:border-b-0">
                <Link
                  href={note.href}
                  onClick={() => change(false)}
                  className={cn(
                    "block px-4 py-3 text-sm hover:bg-secondary",
                    !note.read && "bg-accent",
                  )}
                >
                  {note.title && <span className="block font-bold">{note.title}</span>}
                  <span className="block">{note.body}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(note.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
