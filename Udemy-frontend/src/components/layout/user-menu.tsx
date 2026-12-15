"use client";

import { useTransition } from "react";
import Link from "next/link";
import { BookOpen, GraduationCap, LogOut, Receipt, ShieldCheck, User } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { routes } from "@/config/site";
import { signOutAction } from "@/features/auth/actions";
import { useHoverMenu } from "@/hooks/use-hover-menu";
import { hasRole, type Role } from "@/lib/roles";

export interface UserMenuProps {
  name: string;
  email?: string | null;
  image?: string | null;
  roles: Role[];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? [parts[0]?.[0], parts[parts.length - 1]?.[0]] : [parts[0]?.[0]];
  return letters.filter(Boolean).join("").toUpperCase() || "?";
}

export function UserMenu({ name, email, image, roles }: UserMenuProps) {
  const [isSigningOut, startTransition] = useTransition();
  const menu = useHoverMenu();
  const admin = hasRole(roles, "ADMIN");

  const handleSignOut = () => {
    startTransition(async () => {
      await signOutAction();
    });
  };

  return (
    <DropdownMenu {...menu.root}>
      <DropdownMenuTrigger
        {...menu.trigger}
        aria-label={`Account menu for ${name}`}
        className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Avatar className="size-9">
          {image && <AvatarImage src={image} alt="" />}
          <AvatarFallback className="bg-foreground text-sm font-bold text-background">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64" {...menu.content}>
        <DropdownMenuLabel className="flex items-center gap-3 py-3">
          <Avatar className="size-12">
            {image && <AvatarImage src={image} alt="" />}
            <AvatarFallback className="bg-foreground font-bold text-background">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-bold">{name}</p>
            {email && <p className="truncate text-xs font-normal text-muted-foreground">{email}</p>}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {!admin && (
            <DropdownMenuItem asChild>
              <Link href={routes.myLearning}>
                <BookOpen aria-hidden />
                My learning
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href={routes.account}>
              <User aria-hidden />
              Profile
            </Link>
          </DropdownMenuItem>
          {!admin && (
            <DropdownMenuItem asChild>
              <Link href={routes.orders}>
                <Receipt aria-hidden />
                Purchase history
              </Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        {(hasRole(roles, "INSTRUCTOR") || admin) && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {hasRole(roles, "INSTRUCTOR") && !admin && (
                <DropdownMenuItem asChild>
                  <Link href={routes.instructor}>
                    <GraduationCap aria-hidden />
                    Instructor dashboard
                  </Link>
                </DropdownMenuItem>
              )}
              {admin && (
                <DropdownMenuItem asChild>
                  <Link href={routes.admin}>
                    <ShieldCheck aria-hidden />
                    Admin
                  </Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={isSigningOut}
          onSelect={(event) => {
            event.preventDefault();
            handleSignOut();
          }}
        >
          <LogOut aria-hidden />
          {isSigningOut ? "Logging out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
