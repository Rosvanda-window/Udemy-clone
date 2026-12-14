import Image from "next/image";
import Link from "next/link";

import { routes } from "@/config/site";

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word?.charAt(0).toUpperCase()).join("");
}

export function WelcomeBanner({ name, image }: { name: string; image: string | null }) {
  return (
    <div className="flex items-center gap-6">
      <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-foreground text-xl font-bold text-background">
        {image ? (
          <Image src={image} alt="" fill sizes="64px" unoptimized className="object-cover" />
        ) : (
          <span aria-hidden>{initials(name)}</span>
        )}
      </div>
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {name.trim().split(/\s+/)[0]}</h1>
        <Link href={routes.account} className="text-sm font-bold text-primary underline">
          Edit your profile
        </Link>
      </div>
    </div>
  );
}
