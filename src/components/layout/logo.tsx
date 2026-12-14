import Image from "next/image";
import Link from "next/link";

import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("flex shrink-0 items-center gap-2", className)}
      aria-label={`${brand.name} home`}
    >
      <Image
        src={brand.logo.src}
        alt=""
        width={brand.logo.size}
        height={brand.logo.size}
        unoptimized
      />
      <span className="font-display text-2xl font-extrabold tracking-tight">{brand.name}</span>
    </Link>
  );
}
