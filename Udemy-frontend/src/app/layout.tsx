import type { ReactNode } from "react";
import type { Metadata } from "next";

import { Providers } from "@/components/common/providers";
import { brand } from "@/config/brand";

import "./globals.css";

// Every page reads live data from the backend (or the mock data) for the signed-in person.
// Without this, "next build" tries to build some pages in advance, when no backend is running
// (for example inside the Docker build), and fails.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: `${brand.name} — ${brand.tagline}`,
    template: `%s | ${brand.name}`,
  },
  description: "Online courses taught by independent instructors.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
