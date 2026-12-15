import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Load only the modules we use from these big packages.
    optimizePackageImports: ["motion", "recharts", "@radix-ui/react-slot"],
  },
};

export default nextConfig;
