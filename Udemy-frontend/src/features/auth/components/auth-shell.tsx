import type { ReactNode } from "react";

import { Logo } from "@/components/layout/logo";
import { brand } from "@/config/brand";

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-2">
      <div className="flex flex-col justify-end bg-wine p-16 text-white">
        <p className="max-w-md font-display text-5xl leading-[1.05] font-extrabold">
          {brand.tagline}
        </p>
        <p className="mt-4 max-w-sm text-lg text-white/75">
          Your courses and progress, kept in one place.
        </p>
      </div>
      <main className="flex flex-col items-center justify-center px-12 py-10">
        <div className="w-full max-w-sm">
          <Logo className="mb-10" />
          <h1 className="mb-6 text-3xl font-bold">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
