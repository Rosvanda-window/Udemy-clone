import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // A small server for the Docker image (Dockerfile). It does not change `npm run dev`.
  output: "standalone",
  experimental: {
    // A picture goes through a server action (the limit is 1 MB by default; pictures may be 2 MB).
    serverActions: { bodySizeLimit: "3mb" },
    // Load only the modules we use from these big packages.
    optimizePackageImports: ["motion", "recharts", "@radix-ui/react-slot"],
  },
};

export default nextConfig;
